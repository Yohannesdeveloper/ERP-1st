package services

import (
	"context"
	"errors"
	"erp-backend/internal/database"
	"erp-backend/internal/models"

	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

type UserService struct{}

func NewUserService() *UserService {
	return &UserService{}
}

type CreateUserInput struct {
	Username  string    `json:"username" binding:"required"`
	Email     string    `json:"email" binding:"required,email"`
	Password  string    `json:"password" binding:"required,min=6"`
	FirstName *string   `json:"first_name"`
	LastName  *string   `json:"last_name"`
	Phone     *string   `json:"phone"`
	RoleID    uuid.UUID `json:"role_id" binding:"required"`
}

type UpdateUserInput struct {
	RoleID   *uuid.UUID `json:"role_id"`
	IsActive *bool      `json:"is_active"`
}

func (s *UserService) ListRoles(ctx context.Context) ([]*models.Role, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT id, name, description, created_at, updated_at
		FROM roles
		ORDER BY CASE name
			WHEN 'ADMIN' THEN 1
			WHEN 'MANAGER' THEN 2
			WHEN 'CASHIER' THEN 3
			WHEN 'STOREKEEPER' THEN 4
			ELSE 5
		END
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	roles := []*models.Role{}
	for rows.Next() {
		var role models.Role
		if err := rows.Scan(&role.ID, &role.Name, &role.Description, &role.CreatedAt, &role.UpdatedAt); err != nil {
			return nil, err
		}
		roles = append(roles, &role)
	}
	return roles, nil
}

func (s *UserService) ListUsers(ctx context.Context, companyID uuid.UUID) ([]*models.User, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT u.id, u.company_id, u.role_id, u.username, u.email,
			u.first_name, u.last_name, u.phone, u.is_active, u.created_at, u.updated_at,
			r.id, r.name, r.description, r.created_at, r.updated_at
		FROM users u
		JOIN roles r ON u.role_id = r.id
		WHERE u.company_id = $1
		ORDER BY u.created_at ASC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	users := []*models.User{}
	for rows.Next() {
		var user models.User
		var role models.Role
		if err := rows.Scan(
			&user.ID, &user.CompanyID, &user.RoleID, &user.Username, &user.Email,
			&user.FirstName, &user.LastName, &user.Phone, &user.IsActive, &user.CreatedAt, &user.UpdatedAt,
			&role.ID, &role.Name, &role.Description, &role.CreatedAt, &role.UpdatedAt,
		); err != nil {
			return nil, err
		}
		user.Role = &role
		users = append(users, &user)
	}
	return users, nil
}

func (s *UserService) CreateUser(ctx context.Context, companyID, createdBy uuid.UUID, req *CreateUserInput) (*models.User, error) {
	var exists bool
	if err := database.Pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM roles WHERE id = $1)`, req.RoleID).Scan(&exists); err != nil || !exists {
		return nil, errors.New("invalid role")
	}

	hashed, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	userID := uuid.New()
	_, err = database.Pool.Exec(ctx, `
		INSERT INTO users (id, company_id, role_id, username, email, password_hash, first_name, last_name, phone, is_active, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, $10)
	`, userID, companyID, req.RoleID, req.Username, req.Email, string(hashed), req.FirstName, req.LastName, req.Phone, createdBy)
	if err != nil {
		return nil, err
	}

	return s.GetUserInCompany(ctx, companyID, userID)
}

func (s *UserService) UpdateUser(ctx context.Context, companyID, userID, updatedBy uuid.UUID, req *UpdateUserInput) (*models.User, error) {
	if req.RoleID != nil {
		var exists bool
		if err := database.Pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM roles WHERE id = $1)`, *req.RoleID).Scan(&exists); err != nil || !exists {
			return nil, errors.New("invalid role")
		}
		_, err := database.Pool.Exec(ctx, `
			UPDATE users SET role_id = $1, updated_at = CURRENT_TIMESTAMP, updated_by = $2
			WHERE id = $3 AND company_id = $4
		`, *req.RoleID, updatedBy, userID, companyID)
		if err != nil {
			return nil, err
		}
	}

	if req.IsActive != nil {
		_, err := database.Pool.Exec(ctx, `
			UPDATE users SET is_active = $1, updated_at = CURRENT_TIMESTAMP, updated_by = $2
			WHERE id = $3 AND company_id = $4
		`, *req.IsActive, updatedBy, userID, companyID)
		if err != nil {
			return nil, err
		}
	}

	return s.GetUserInCompany(ctx, companyID, userID)
}

func (s *UserService) GetUserInCompany(ctx context.Context, companyID, userID uuid.UUID) (*models.User, error) {
	var user models.User
	var role models.Role
	err := database.Pool.QueryRow(ctx, `
		SELECT u.id, u.company_id, u.role_id, u.username, u.email,
			u.first_name, u.last_name, u.phone, u.is_active, u.created_at, u.updated_at,
			r.id, r.name, r.description, r.created_at, r.updated_at
		FROM users u
		JOIN roles r ON u.role_id = r.id
		WHERE u.id = $1 AND u.company_id = $2
	`, userID, companyID).Scan(
		&user.ID, &user.CompanyID, &user.RoleID, &user.Username, &user.Email,
		&user.FirstName, &user.LastName, &user.Phone, &user.IsActive, &user.CreatedAt, &user.UpdatedAt,
		&role.ID, &role.Name, &role.Description, &role.CreatedAt, &role.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	user.Role = &role
	return &user, nil
}

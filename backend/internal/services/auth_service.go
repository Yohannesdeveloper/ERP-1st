package services

import (
	"context"
	"errors"
	"erp-backend/internal/database"
	"erp-backend/internal/models"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

var jwtSecret = []byte("your-secret-key-change-in-production")

type AuthService struct{}

func NewAuthService() *AuthService {
	return &AuthService{}
}

func (s *AuthService) Register(ctx context.Context, req *models.RegisterRequest) (*models.User, string, error) {
	tx, err := database.Pool.Begin(ctx)
	if err != nil {
		return nil, "", err
	}
	defer tx.Rollback(ctx)

	// Check if username exists
	var exists bool
	err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM users WHERE username = $1)", req.Username).Scan(&exists)
	if err != nil {
		return nil, "", err
	}
	if exists {
		return nil, "", errors.New("username already exists")
	}

	// Check if email exists
	err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM users WHERE email = $1)", req.Email).Scan(&exists)
	if err != nil {
		return nil, "", err
	}
	if exists {
		return nil, "", errors.New("email already exists")
	}

	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, "", err
	}

	// Create company
	companyID := uuid.New()
	_, err = tx.Exec(ctx, `
		INSERT INTO companies (id, name, default_currency, default_tax_rate, invoice_prefix, date_format, timezone, language)
		VALUES ($1, $2, 'ETB', 0.00, 'INV', 'DD/MM/YYYY', 'Africa/Addis_Ababa', 'en')
	`, companyID, req.CompanyName)
	if err != nil {
		return nil, "", err
	}

	// Get admin role
	var roleID uuid.UUID
	err = tx.QueryRow(ctx, "SELECT id FROM roles WHERE name = 'ADMIN'").Scan(&roleID)
	if err != nil {
		return nil, "", err
	}

	// Create user
	userID := uuid.New()
	_, err = tx.Exec(ctx, `
		INSERT INTO users (id, company_id, role_id, username, email, password_hash, first_name, last_name, is_active)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
	`, userID, companyID, roleID, req.Username, req.Email, string(hashedPassword), req.FirstName, req.LastName)
	if err != nil {
		return nil, "", err
	}

	// Create default expense categories
	expenseCategories := []string{"Rent", "Salary", "Electricity", "Water", "Internet", "Transportation", "Maintenance", "Office supplies", "Other"}
	for _, cat := range expenseCategories {
		_, err = tx.Exec(ctx, `
			INSERT INTO expense_categories (id, company_id, name, is_active)
			VALUES ($1, $2, $3, true)
		`, uuid.New(), companyID, cat)
		if err != nil {
			return nil, "", err
		}
	}

	// Create default units
	units := []struct{name, abbr string}{
		{"Piece", "PCS"},
		{"Kilogram", "KG"},
		{"Liter", "L"},
		{"Meter", "M"},
		{"Box", "BOX"},
		{"Pack", "PK"},
	}
	for _, u := range units {
		_, err = tx.Exec(ctx, `
			INSERT INTO units (id, company_id, name, abbreviation, is_active)
			VALUES ($1, $2, $3, $4, true)
		`, uuid.New(), companyID, u.name, u.abbr)
		if err != nil {
			return nil, "", err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, "", err
	}

	// Fetch user
	var user models.User
	err = database.Pool.QueryRow(ctx, 
		`SELECT id, company_id, role_id, username, email, password_hash, 
		 first_name, last_name, phone, is_active, created_at, updated_at 
		 FROM users WHERE id = $1`, userID).
		Scan(&user.ID, &user.CompanyID, &user.RoleID, &user.Username, &user.Email,
			&user.PasswordHash, &user.FirstName, &user.LastName, &user.Phone,
			&user.IsActive, &user.CreatedAt, &user.UpdatedAt)
	if err != nil {
		return nil, "", err
	}

	if err := s.attachRole(ctx, &user); err != nil {
		return nil, "", err
	}

	token, err := s.generateToken(&user)
	if err != nil {
		return nil, "", err
	}

	return &user, token, nil
}

func (s *AuthService) Login(ctx context.Context, req *models.LoginRequest) (*models.User, string, error) {
	var user models.User
	err := database.Pool.QueryRow(ctx, 
		`SELECT id, company_id, role_id, username, email, password_hash, 
		 first_name, last_name, phone, is_active, created_at, updated_at 
		 FROM users WHERE username = $1 AND is_active = true`, req.Username).
		Scan(&user.ID, &user.CompanyID, &user.RoleID, &user.Username, &user.Email,
			&user.PasswordHash, &user.FirstName, &user.LastName, &user.Phone,
			&user.IsActive, &user.CreatedAt, &user.UpdatedAt)

	if err != nil {
		return nil, "", errors.New("invalid credentials")
	}

	err = bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password))
	if err != nil {
		return nil, "", errors.New("invalid credentials")
	}

	if err := s.attachRole(ctx, &user); err != nil {
		return nil, "", err
	}

	token, err := s.generateToken(&user)
	if err != nil {
		return nil, "", err
	}

	return &user, token, nil
}

func (s *AuthService) generateToken(user *models.User) (string, error) {
	claims := &Claims{
		UserID:    user.ID,
		CompanyID: user.CompanyID,
		RoleID:    user.RoleID,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtSecret)
}

type Claims struct {
	UserID    uuid.UUID `json:"user_id"`
	CompanyID uuid.UUID `json:"company_id"`
	RoleID    uuid.UUID `json:"role_id"`
	jwt.RegisteredClaims
}

func (s *AuthService) GetUserByID(ctx context.Context, userID uuid.UUID) (*models.User, error) {
	var user models.User
	err := database.Pool.QueryRow(ctx, 
		`SELECT id, company_id, role_id, username, email, password_hash, 
		 first_name, last_name, phone, is_active, created_at, updated_at 
		 FROM users WHERE id = $1`, userID).
		Scan(&user.ID, &user.CompanyID, &user.RoleID, &user.Username, &user.Email,
			&user.PasswordHash, &user.FirstName, &user.LastName, &user.Phone,
			&user.IsActive, &user.CreatedAt, &user.UpdatedAt)

	if err != nil {
		return nil, err
	}

	if err := s.attachRole(ctx, &user); err != nil {
		return nil, err
	}

	return &user, nil
}

func (s *AuthService) attachRole(ctx context.Context, user *models.User) error {
	var role models.Role
	err := database.Pool.QueryRow(ctx,
		`SELECT id, name, description, created_at, updated_at FROM roles WHERE id = $1`, user.RoleID).
		Scan(&role.ID, &role.Name, &role.Description, &role.CreatedAt, &role.UpdatedAt)
	if err != nil {
		return err
	}
	user.Role = &role
	return nil
}

func (s *AuthService) GetCompanySettings(ctx context.Context, companyID uuid.UUID) (*models.Company, error) {
	var company models.Company
	err := database.Pool.QueryRow(ctx, 
		`SELECT id, name, logo_url, phone, email, address, tin_number, default_currency, 
		 default_tax_rate, invoice_prefix, receipt_footer, date_format, timezone, language,
		 created_at, updated_at, created_by, updated_by 
		 FROM companies WHERE id = $1`, companyID).
		Scan(&company.ID, &company.Name, &company.LogoURL, &company.Phone, &company.Email,
			&company.Address, &company.TINNumber, &company.DefaultCurrency, &company.DefaultTaxRate,
			&company.InvoicePrefix, &company.ReceiptFooter, &company.DateFormat, &company.Timezone,
			&company.Language, &company.CreatedAt, &company.UpdatedAt, &company.CreatedBy, &company.UpdatedBy)

	if err != nil {
		return nil, err
	}

	return &company, nil
}

func (s *AuthService) UpdateCompanySettings(ctx context.Context, companyID uuid.UUID, updates *models.Company) (*models.Company, error) {
	_, err := database.Pool.Exec(ctx, `
		UPDATE companies 
		SET name = $1, phone = $2, email = $3, address = $4, tin_number = $5,
		    default_currency = $6, default_tax_rate = $7, invoice_prefix = $8,
		    receipt_footer = $9, date_format = $10, timezone = $11, language = $12,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $13
	`, updates.Name, updates.Phone, updates.Email, updates.Address, updates.TINNumber,
		updates.DefaultCurrency, updates.DefaultTaxRate, updates.InvoicePrefix,
		updates.ReceiptFooter, updates.DateFormat, updates.Timezone, updates.Language, companyID)

	if err != nil {
		return nil, err
	}

	return s.GetCompanySettings(ctx, companyID)
}

func (s *AuthService) ChangePassword(ctx context.Context, userID uuid.UUID, currentPassword, newPassword string) error {
	var currentHash string
	err := database.Pool.QueryRow(ctx, `SELECT password_hash FROM users WHERE id = $1 AND is_active = true`, userID).Scan(&currentHash)
	if err != nil {
		return errors.New("user not found")
	}

	if err := bcrypt.CompareHashAndPassword([]byte(currentHash), []byte(currentPassword)); err != nil {
		return errors.New("current password is incorrect")
	}

	newHash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return err
	}

	_, err = database.Pool.Exec(ctx, `UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`, string(newHash), userID)
	return err
}

func (s *AuthService) RequestPasswordReset(ctx context.Context, identifier string) error {
	var userID, companyID uuid.UUID
	var username string
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, username FROM users
		WHERE (username = $1 OR email = $1) AND is_active = true
		LIMIT 1
	`, identifier).Scan(&userID, &companyID, &username)
	if err != nil {
		// Do not leak whether account exists
		return nil
	}
	_, _ = database.Pool.Exec(ctx, `
		INSERT INTO org_flags (id, company_id, title, severity, module, description, status, created_by)
		VALUES ($1, $2, $3, 'high', 'users', $4, 'open', $5)
	`, uuid.New(), companyID, "Password reset requested: "+username, "User requested a password reset via /forgot-password.", userID)
	return nil
}

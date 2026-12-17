package services

import (
	"context"
	"erp-backend/internal/database"
	"erp-backend/internal/models"

	"github.com/google/uuid"
)

type CategoryService struct{}

func NewCategoryService() *CategoryService {
	return &CategoryService{}
}

func (s *CategoryService) CreateCategory(ctx context.Context, companyID, userID uuid.UUID, req *models.Category) (*models.Category, error) {
	categoryID := uuid.New()
	
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO categories (id, company_id, name, description, is_active, created_by)
		VALUES ($1, $2, $3, $4, true, $5)
	`, categoryID, companyID, req.Name, req.Description, userID)

	if err != nil {
		return nil, err
	}

	return s.GetCategoryByID(ctx, categoryID)
}

func (s *CategoryService) GetCategoryByID(ctx context.Context, categoryID uuid.UUID) (*models.Category, error) {
	var category models.Category
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, name, description, is_active, created_at, updated_at, created_by, updated_by
		FROM categories WHERE id = $1
	`, categoryID).Scan(
		&category.ID, &category.CompanyID, &category.Name, &category.Description,
		&category.IsActive, &category.CreatedAt, &category.UpdatedAt, &category.CreatedBy, &category.UpdatedBy)

	if err != nil {
		return nil, err
	}

	return &category, nil
}

func (s *CategoryService) ListCategories(ctx context.Context, companyID uuid.UUID) ([]*models.Category, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT id, company_id, name, description, is_active, created_at, updated_at, created_by, updated_by
		FROM categories WHERE company_id = $1 AND is_active = true
		ORDER BY name
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var categories []*models.Category
	for rows.Next() {
		var category models.Category
		err := rows.Scan(
			&category.ID, &category.CompanyID, &category.Name, &category.Description,
			&category.IsActive, &category.CreatedAt, &category.UpdatedAt, &category.CreatedBy, &category.UpdatedBy)
		if err != nil {
			return nil, err
		}
		categories = append(categories, &category)
	}

	return categories, nil
}

func (s *CategoryService) UpdateCategory(ctx context.Context, categoryID, userID uuid.UUID, req *models.Category) (*models.Category, error) {
	_, err := database.Pool.Exec(ctx, `
		UPDATE categories 
		SET name = $1, description = $2, updated_at = CURRENT_TIMESTAMP, updated_by = $3
		WHERE id = $4
	`, req.Name, req.Description, userID, categoryID)

	if err != nil {
		return nil, err
	}

	return s.GetCategoryByID(ctx, categoryID)
}

func (s *CategoryService) ArchiveCategory(ctx context.Context, categoryID uuid.UUID) error {
	_, err := database.Pool.Exec(ctx, `UPDATE categories SET is_active = false WHERE id = $1`, categoryID)
	return err
}

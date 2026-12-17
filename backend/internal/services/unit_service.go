package services

import (
	"context"
	"erp-backend/internal/database"
	"erp-backend/internal/models"

	"github.com/google/uuid"
)

type UnitService struct{}

func NewUnitService() *UnitService {
	return &UnitService{}
}

func (s *UnitService) CreateUnit(ctx context.Context, companyID uuid.UUID, req *models.Unit) (*models.Unit, error) {
	unitID := uuid.New()
	
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO units (id, company_id, name, abbreviation, is_active)
		VALUES ($1, $2, $3, $4, true)
	`, unitID, companyID, req.Name, req.Abbreviation)

	if err != nil {
		return nil, err
	}

	return s.GetUnitByID(ctx, unitID)
}

func (s *UnitService) GetUnitByID(ctx context.Context, unitID uuid.UUID) (*models.Unit, error) {
	var unit models.Unit
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, name, abbreviation, is_active, created_at
		FROM units WHERE id = $1
	`, unitID).Scan(
		&unit.ID, &unit.CompanyID, &unit.Name, &unit.Abbreviation,
		&unit.IsActive, &unit.CreatedAt)

	if err != nil {
		return nil, err
	}

	return &unit, nil
}

func (s *UnitService) ListUnits(ctx context.Context, companyID uuid.UUID) ([]*models.Unit, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT id, company_id, name, abbreviation, is_active, created_at
		FROM units WHERE company_id = $1 AND is_active = true
		ORDER BY name
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var units []*models.Unit
	for rows.Next() {
		var unit models.Unit
		err := rows.Scan(
			&unit.ID, &unit.CompanyID, &unit.Name, &unit.Abbreviation,
			&unit.IsActive, &unit.CreatedAt)
		if err != nil {
			return nil, err
		}
		units = append(units, &unit)
	}

	return units, nil
}

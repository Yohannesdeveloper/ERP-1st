package services

import (
	"context"
	"erp-backend/internal/database"
	"erp-backend/internal/models"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type SupplierService struct{}

func NewSupplierService() *SupplierService {
	return &SupplierService{}
}

func (s *SupplierService) CreateSupplier(ctx context.Context, companyID, userID uuid.UUID, req *models.Supplier) (*models.Supplier, error) {
	supplierID := uuid.New()
	
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO suppliers (id, company_id, name, contact_person, phone, email, address, tin_number,
			opening_balance, current_balance, notes, is_active, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9, $10, true, $11)
	`, supplierID, companyID, req.Name, req.ContactPerson, req.Phone, req.Email, req.Address,
		req.TINNumber, req.OpeningBalance, req.Notes, userID)

	if err != nil {
		return nil, err
	}

	return s.GetSupplierByID(ctx, supplierID)
}

func (s *SupplierService) GetSupplierByID(ctx context.Context, supplierID uuid.UUID) (*models.Supplier, error) {
	var supplier models.Supplier
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, name, contact_person, phone, email, address, tin_number, opening_balance,
			current_balance, notes, is_active, created_at, updated_at, created_by, updated_by
		FROM suppliers WHERE id = $1
	`, supplierID).Scan(
		&supplier.ID, &supplier.CompanyID, &supplier.Name, &supplier.ContactPerson, &supplier.Phone,
		&supplier.Email, &supplier.Address, &supplier.TINNumber, &supplier.OpeningBalance,
		&supplier.CurrentBalance, &supplier.Notes, &supplier.IsActive,
		&supplier.CreatedAt, &supplier.UpdatedAt, &supplier.CreatedBy, &supplier.UpdatedBy)

	if err != nil {
		return nil, err
	}

	return &supplier, nil
}

func (s *SupplierService) ListSuppliers(ctx context.Context, companyID uuid.UUID, search string, page, pageSize int) ([]*models.Supplier, int64, error) {
	offset := (page - 1) * pageSize
	
	var count int64
	countQuery := `SELECT COUNT(*) FROM suppliers WHERE company_id = $1 AND is_active = true`
	countArgs := []interface{}{companyID}
	
	if search != "" {
		countQuery += ` AND (name ILIKE $2 OR phone ILIKE $2 OR email ILIKE $2)`
		countArgs = append(countArgs, "%"+search+"%")
	}
	
	err := database.Pool.QueryRow(ctx, countQuery, countArgs...).Scan(&count)
	if err != nil {
		return nil, 0, err
	}

	query := `
		SELECT id, company_id, name, contact_person, phone, email, address, tin_number, opening_balance,
			current_balance, notes, is_active, created_at, updated_at, created_by, updated_by
		FROM suppliers WHERE company_id = $1 AND is_active = true
	`
	queryArgs := []interface{}{companyID}
	
	if search != "" {
		query += ` AND (name ILIKE $2 OR phone ILIKE $2 OR email ILIKE $2)`
		queryArgs = append(queryArgs, "%"+search+"%")
		query += ` ORDER BY created_at DESC LIMIT $3 OFFSET $4`
	} else {
		query += ` ORDER BY created_at DESC LIMIT $2 OFFSET $3`
	}
	queryArgs = append(queryArgs, pageSize, offset)

	rows, err := database.Pool.Query(ctx, query, queryArgs...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var suppliers []*models.Supplier
	for rows.Next() {
		var supplier models.Supplier
		err := rows.Scan(
			&supplier.ID, &supplier.CompanyID, &supplier.Name, &supplier.ContactPerson, &supplier.Phone,
			&supplier.Email, &supplier.Address, &supplier.TINNumber, &supplier.OpeningBalance,
			&supplier.CurrentBalance, &supplier.Notes, &supplier.IsActive,
			&supplier.CreatedAt, &supplier.UpdatedAt, &supplier.CreatedBy, &supplier.UpdatedBy)
		if err != nil {
			return nil, 0, err
		}
		suppliers = append(suppliers, &supplier)
	}

	return suppliers, count, nil
}

func (s *SupplierService) UpdateSupplier(ctx context.Context, supplierID, userID uuid.UUID, req *models.Supplier) (*models.Supplier, error) {
	_, err := database.Pool.Exec(ctx, `
		UPDATE suppliers 
		SET name = $1, contact_person = $2, phone = $3, email = $4, address = $5, tin_number = $6, notes = $7,
		    updated_at = CURRENT_TIMESTAMP, updated_by = $8
		WHERE id = $9
	`, req.Name, req.ContactPerson, req.Phone, req.Email, req.Address, req.TINNumber, req.Notes, userID, supplierID)

	if err != nil {
		return nil, err
	}

	return s.GetSupplierByID(ctx, supplierID)
}

func (s *SupplierService) ArchiveSupplier(ctx context.Context, supplierID uuid.UUID) error {
	_, err := database.Pool.Exec(ctx, `UPDATE suppliers SET is_active = false WHERE id = $1`, supplierID)
	return err
}

func (s *SupplierService) UpdateSupplierBalance(ctx context.Context, supplierID uuid.UUID, amount decimal.Decimal) error {
	_, err := database.Pool.Exec(ctx, 
		`UPDATE suppliers SET current_balance = current_balance + $1 WHERE id = $2`, amount, supplierID)
	return err
}

func (s *SupplierService) GetSupplierOutstanding(ctx context.Context, companyID uuid.UUID) (decimal.Decimal, error) {
	var total decimal.Decimal
	err := database.Pool.QueryRow(ctx, 
		`SELECT COALESCE(SUM(current_balance), 0) FROM suppliers WHERE company_id = $1 AND is_active = true`, 
		companyID).Scan(&total)
	return total, err
}

package services

import (
	"context"
	"erp-backend/internal/database"
	"erp-backend/internal/models"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type CustomerService struct{}

func NewCustomerService() *CustomerService {
	return &CustomerService{}
}

func (s *CustomerService) CreateCustomer(ctx context.Context, companyID, userID uuid.UUID, req *models.Customer) (*models.Customer, error) {
	customerID := uuid.New()
	
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO customers (id, company_id, name, phone, email, address, tin_number,
			opening_balance, current_balance, notes, is_active, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, $9, true, $10)
	`, customerID, companyID, req.Name, req.Phone, req.Email, req.Address, req.TINNumber,
		req.OpeningBalance, req.Notes, userID)

	if err != nil {
		return nil, err
	}

	return s.GetCustomerByID(ctx, customerID)
}

func (s *CustomerService) GetCustomerByID(ctx context.Context, customerID uuid.UUID) (*models.Customer, error) {
	var customer models.Customer
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, name, phone, email, address, tin_number, opening_balance,
			current_balance, notes, is_active, created_at, updated_at, created_by, updated_by
		FROM customers WHERE id = $1
	`, customerID).Scan(
		&customer.ID, &customer.CompanyID, &customer.Name, &customer.Phone, &customer.Email,
		&customer.Address, &customer.TINNumber, &customer.OpeningBalance,
		&customer.CurrentBalance, &customer.Notes, &customer.IsActive,
		&customer.CreatedAt, &customer.UpdatedAt, &customer.CreatedBy, &customer.UpdatedBy)

	if err != nil {
		return nil, err
	}

	return &customer, nil
}

func (s *CustomerService) ListCustomers(ctx context.Context, companyID uuid.UUID, search string, page, pageSize int) ([]*models.Customer, int64, error) {
	offset := (page - 1) * pageSize
	
	var count int64
	countQuery := `SELECT COUNT(*) FROM customers WHERE company_id = $1 AND is_active = true`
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
		SELECT id, company_id, name, phone, email, address, tin_number, opening_balance,
			current_balance, notes, is_active, created_at, updated_at, created_by, updated_by
		FROM customers WHERE company_id = $1 AND is_active = true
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

	var customers []*models.Customer
	for rows.Next() {
		var customer models.Customer
		err := rows.Scan(
			&customer.ID, &customer.CompanyID, &customer.Name, &customer.Phone, &customer.Email,
			&customer.Address, &customer.TINNumber, &customer.OpeningBalance,
			&customer.CurrentBalance, &customer.Notes, &customer.IsActive,
			&customer.CreatedAt, &customer.UpdatedAt, &customer.CreatedBy, &customer.UpdatedBy)
		if err != nil {
			return nil, 0, err
		}
		customers = append(customers, &customer)
	}

	return customers, count, nil
}

func (s *CustomerService) UpdateCustomer(ctx context.Context, customerID, userID uuid.UUID, req *models.Customer) (*models.Customer, error) {
	_, err := database.Pool.Exec(ctx, `
		UPDATE customers 
		SET name = $1, phone = $2, email = $3, address = $4, tin_number = $5, notes = $6,
		    updated_at = CURRENT_TIMESTAMP, updated_by = $7
		WHERE id = $8
	`, req.Name, req.Phone, req.Email, req.Address, req.TINNumber, req.Notes, userID, customerID)

	if err != nil {
		return nil, err
	}

	return s.GetCustomerByID(ctx, customerID)
}

func (s *CustomerService) ArchiveCustomer(ctx context.Context, customerID uuid.UUID) error {
	_, err := database.Pool.Exec(ctx, `UPDATE customers SET is_active = false WHERE id = $1`, customerID)
	return err
}

func (s *CustomerService) UpdateCustomerBalance(ctx context.Context, customerID uuid.UUID, amount decimal.Decimal) error {
	_, err := database.Pool.Exec(ctx, 
		`UPDATE customers SET current_balance = current_balance + $1 WHERE id = $2`, amount, customerID)
	return err
}

func (s *CustomerService) GetCustomerOutstanding(ctx context.Context, companyID uuid.UUID) (decimal.Decimal, error) {
	var total decimal.Decimal
	err := database.Pool.QueryRow(ctx, 
		`SELECT COALESCE(SUM(current_balance), 0) FROM customers WHERE company_id = $1 AND is_active = true`, 
		companyID).Scan(&total)
	return total, err
}

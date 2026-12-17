package services

import (
	"context"
	"erp-backend/internal/database"
	"erp-backend/internal/models"
	"time"

	"github.com/google/uuid"
)

type ExpenseService struct{}

func NewExpenseService() *ExpenseService {
	return &ExpenseService{}
}

func (s *ExpenseService) CreateExpense(ctx context.Context, companyID, userID uuid.UUID, req *models.Expense) (*models.Expense, error) {
	expenseID := uuid.New()
	expenseDate := time.Now()
	if !req.ExpenseDate.IsZero() {
		expenseDate = req.ExpenseDate
	}

	// Generate expense number
	expenseNumber := "EXP-" + expenseID.String()[:8]

	_, err := database.Pool.Exec(ctx, `
		INSERT INTO expenses (id, company_id, category_id, expense_number, expense_date, amount,
			payment_method, description, receipt_url, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
	`, expenseID, companyID, req.CategoryID, expenseNumber, expenseDate, req.Amount,
		req.PaymentMethod, req.Description, req.ReceiptURL, userID)

	if err != nil {
		return nil, err
	}

	return s.GetExpenseByID(ctx, expenseID)
}

func (s *ExpenseService) GetExpenseByID(ctx context.Context, expenseID uuid.UUID) (*models.Expense, error) {
	var expense models.Expense
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, category_id, expense_number, expense_date, amount,
			payment_method, description, receipt_url, created_at, updated_at, created_by, updated_by
		FROM expenses WHERE id = $1
	`, expenseID).Scan(
		&expense.ID, &expense.CompanyID, &expense.CategoryID, &expense.ExpenseNumber,
		&expense.ExpenseDate, &expense.Amount, &expense.PaymentMethod, &expense.Description,
		&expense.ReceiptURL, &expense.CreatedAt, &expense.UpdatedAt, &expense.CreatedBy, &expense.UpdatedBy)

	if err != nil {
		return nil, err
	}

	return &expense, nil
}

func (s *ExpenseService) ListExpenses(ctx context.Context, companyID uuid.UUID, search string, page, pageSize int) ([]*models.Expense, int64, error) {
	offset := (page - 1) * pageSize
	
	var count int64
	countQuery := `SELECT COUNT(*) FROM expenses WHERE company_id = $1`
	countArgs := []interface{}{companyID}
	
	if search != "" {
		countQuery += ` AND (expense_number ILIKE $2 OR description ILIKE $2)`
		countArgs = append(countArgs, "%"+search+"%")
	}
	
	err := database.Pool.QueryRow(ctx, countQuery, countArgs...).Scan(&count)
	if err != nil {
		return nil, 0, err
	}

	query := `
		SELECT id, company_id, category_id, expense_number, expense_date, amount,
			payment_method, description, receipt_url, created_at, updated_at, created_by, updated_by
		FROM expenses WHERE company_id = $1
	`
	queryArgs := []interface{}{companyID}
	
	if search != "" {
		query += ` AND (expense_number ILIKE $2 OR description ILIKE $2)`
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

	var expenses []*models.Expense
	for rows.Next() {
		var expense models.Expense
		err := rows.Scan(
			&expense.ID, &expense.CompanyID, &expense.CategoryID, &expense.ExpenseNumber,
			&expense.ExpenseDate, &expense.Amount, &expense.PaymentMethod, &expense.Description,
			&expense.ReceiptURL, &expense.CreatedAt, &expense.UpdatedAt, &expense.CreatedBy, &expense.UpdatedBy)
		if err != nil {
			return nil, 0, err
		}
		expenses = append(expenses, &expense)
	}

	return expenses, count, nil
}

func (s *ExpenseService) GetExpenseCategories(ctx context.Context, companyID uuid.UUID) ([]*models.ExpenseCategory, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT id, company_id, name, description, is_active, created_at
		FROM expense_categories WHERE company_id = $1 AND is_active = true
		ORDER BY name
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var categories []*models.ExpenseCategory
	for rows.Next() {
		var category models.ExpenseCategory
		err := rows.Scan(&category.ID, &category.CompanyID, &category.Name, &category.Description,
			&category.IsActive, &category.CreatedAt)
		if err != nil {
			return nil, err
		}
		categories = append(categories, &category)
	}

	return categories, nil
}

func (s *ExpenseService) CreateExpenseCategory(ctx context.Context, companyID uuid.UUID, req *models.ExpenseCategory) (*models.ExpenseCategory, error) {
	categoryID := uuid.New()
	
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO expense_categories (id, company_id, name, description, is_active)
		VALUES ($1, $2, $3, $4, true)
	`, categoryID, companyID, req.Name, req.Description)

	if err != nil {
		return nil, err
	}

	var category models.ExpenseCategory
	err = database.Pool.QueryRow(ctx, 
		`SELECT id, company_id, name, description, is_active, created_at FROM expense_categories WHERE id = $1`, 
		categoryID).Scan(&category.ID, &category.CompanyID, &category.Name, &category.Description,
		&category.IsActive, &category.CreatedAt)

	return &category, err
}

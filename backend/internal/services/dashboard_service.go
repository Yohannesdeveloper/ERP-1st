package services

import (
	"context"
	"erp-backend/internal/database"
	"erp-backend/internal/models"
	"time"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type DashboardService struct{}

func NewDashboardService() *DashboardService {
	return &DashboardService{}
}

func (s *DashboardService) GetDashboardStats(ctx context.Context, companyID uuid.UUID, startDate, endDate time.Time) (*models.DashboardStats, error) {
	stats := &models.DashboardStats{}

	// Today's sales
	var todaySales decimal.Decimal
	err := database.Pool.QueryRow(ctx, `
		SELECT COALESCE(SUM(grand_total), 0) 
		FROM sales_invoices 
		WHERE company_id = $1 AND status = 'confirmed' AND DATE(invoice_date) = CURRENT_DATE
	`, companyID).Scan(&todaySales)
	if err != nil {
		return nil, err
	}
	stats.TodaySales = todaySales

	// Total sales (in date range)
	var totalSales decimal.Decimal
	query := `SELECT COALESCE(SUM(grand_total), 0) FROM sales_invoices WHERE company_id = $1 AND status = 'confirmed'`
	args := []interface{}{companyID}
	if !startDate.IsZero() && !endDate.IsZero() {
		query += ` AND invoice_date >= $2 AND invoice_date <= $3`
		args = append(args, startDate, endDate)
	}
	err = database.Pool.QueryRow(ctx, query, args...).Scan(&totalSales)
	if err != nil {
		return nil, err
	}
	stats.TotalSales = totalSales

	// Total purchases
	var totalPurchases decimal.Decimal
	query = `SELECT COALESCE(SUM(grand_total), 0) FROM purchase_invoices WHERE company_id = $1 AND status = 'confirmed'`
	args = []interface{}{companyID}
	if !startDate.IsZero() && !endDate.IsZero() {
		query += ` AND invoice_date >= $2 AND invoice_date <= $3`
		args = append(args, startDate, endDate)
	}
	err = database.Pool.QueryRow(ctx, query, args...).Scan(&totalPurchases)
	if err != nil {
		return nil, err
	}
	stats.TotalPurchases = totalPurchases

	// Total expenses
	var totalExpenses decimal.Decimal
	query = `SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE company_id = $1`
	args = []interface{}{companyID}
	if !startDate.IsZero() && !endDate.IsZero() {
		query += ` AND expense_date >= $2 AND expense_date <= $3`
		args = append(args, startDate, endDate)
	}
	err = database.Pool.QueryRow(ctx, query, args...).Scan(&totalExpenses)
	if err != nil {
		return nil, err
	}
	stats.TotalExpenses = totalExpenses

	// Cost of goods sold
	var cogs decimal.Decimal
	query = `SELECT COALESCE(SUM(cost_of_goods_sold), 0) FROM sales_invoices WHERE company_id = $1 AND status = 'confirmed'`
	args = []interface{}{companyID}
	if !startDate.IsZero() && !endDate.IsZero() {
		query += ` AND invoice_date >= $2 AND invoice_date <= $3`
		args = append(args, startDate, endDate)
	}
	err = database.Pool.QueryRow(ctx, query, args...).Scan(&cogs)
	if err != nil {
		return nil, err
	}

	// Gross profit = Total sales - COGS
	netSales := totalSales
	stats.GrossProfit = netSales.Sub(cogs)

	// Operating profit = Gross profit - Expenses
	stats.OperatingProfit = stats.GrossProfit.Sub(totalExpenses)

	// Customer outstanding
	customerService := NewCustomerService()
	customerOutstanding, err := customerService.GetCustomerOutstanding(ctx, companyID)
	if err != nil {
		return nil, err
	}
	stats.CustomerOutstanding = customerOutstanding

	// Supplier outstanding
	supplierService := NewSupplierService()
	supplierOutstanding, err := supplierService.GetSupplierOutstanding(ctx, companyID)
	if err != nil {
		return nil, err
	}
	stats.SupplierOutstanding = supplierOutstanding

	// Total products
	var totalProducts int64
	err = database.Pool.QueryRow(ctx, 
		`SELECT COUNT(*) FROM products WHERE company_id = $1 AND is_active = true`, companyID).Scan(&totalProducts)
	if err != nil {
		return nil, err
	}
	stats.TotalProducts = totalProducts

	// Inventory value
	var inventoryValue decimal.Decimal
	err = database.Pool.QueryRow(ctx, `
		SELECT COALESCE(SUM(current_quantity * average_cost), 0) 
		FROM products WHERE company_id = $1 AND is_active = true
	`, companyID).Scan(&inventoryValue)
	if err != nil {
		return nil, err
	}
	stats.InventoryValue = inventoryValue

	// Low stock count
	var lowStockCount int64
	err = database.Pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM products 
		WHERE company_id = $1 AND is_active = true AND current_quantity <= minimum_stock_level
	`, companyID).Scan(&lowStockCount)
	if err != nil {
		return nil, err
	}
	stats.LowStockCount = lowStockCount

	return stats, nil
}

func (s *DashboardService) GetRecentTransactions(ctx context.Context, companyID uuid.UUID, limit int) ([]*models.RecentTransaction, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT 'sale' as type, invoice_number as number, invoice_date as date, grand_total as amount, status, 
		       COALESCE((SELECT name FROM customers WHERE id = customer_id), 'Walk-in') as entity,
		       id FROM sales_invoices WHERE company_id = $1
		UNION ALL
		SELECT 'purchase' as type, invoice_number as number, invoice_date as date, grand_total as amount, status,
		       (SELECT name FROM suppliers WHERE id = supplier_id) as entity,
		       id FROM purchase_invoices WHERE company_id = $1
		UNION ALL
		SELECT 'expense' as type, expense_number as number, expense_date as date, amount as amount, 'confirmed' as status,
		       (SELECT name FROM expense_categories WHERE id = category_id) as entity,
		       id FROM expenses WHERE company_id = $1
		ORDER BY date DESC
		LIMIT $2
	`, companyID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var transactions []*models.RecentTransaction
	for rows.Next() {
		var tx models.RecentTransaction
		err := rows.Scan(&tx.Type, &tx.Number, &tx.Date, &tx.Amount, &tx.Status, &tx.Entity, &tx.ID)
		if err != nil {
			return nil, err
		}
		transactions = append(transactions, &tx)
	}

	return transactions, nil
}

func (s *DashboardService) GetBestSellingProducts(ctx context.Context, companyID uuid.UUID, startDate, endDate time.Time, limit int) ([]*models.BestSellingProduct, error) {
	query := `
		SELECT p.id, p.name, SUM(sii.quantity) as quantity, SUM(sii.line_total) as revenue
		FROM sales_invoice_items sii
		JOIN sales_invoices si ON sii.sales_invoice_id = si.id
		JOIN products p ON sii.product_id = p.id
		WHERE si.company_id = $1 AND si.status = 'confirmed'
	`
	args := []interface{}{companyID}
	
	if !startDate.IsZero() && !endDate.IsZero() {
		query += ` AND si.invoice_date >= $2 AND si.invoice_date <= $3`
		args = append(args, startDate, endDate)
		query += ` GROUP BY p.id, p.name ORDER BY quantity DESC LIMIT $4`
	} else {
		query += ` GROUP BY p.id, p.name ORDER BY quantity DESC LIMIT $2`
	}
	args = append(args, limit)

	rows, err := database.Pool.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var products []*models.BestSellingProduct
	for rows.Next() {
		var p models.BestSellingProduct
		err := rows.Scan(&p.ProductID, &p.ProductName, &p.Quantity, &p.Revenue)
		if err != nil {
			return nil, err
		}
		products = append(products, &p)
	}

	return products, nil
}

func (s *DashboardService) GetMonthlyData(ctx context.Context, companyID uuid.UUID, year int) ([]*models.MonthlyData, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT 
			TO_CHAR(invoice_date, 'Mon') as month,
			EXTRACT(MONTH FROM invoice_date) as month_num,
			COALESCE(SUM(grand_total), 0) as sales,
			0 as expenses
		FROM sales_invoices 
		WHERE company_id = $1 AND status = 'confirmed' AND EXTRACT(YEAR FROM invoice_date) = $2
		GROUP BY TO_CHAR(invoice_date, 'Mon'), EXTRACT(MONTH FROM invoice_date)
		UNION ALL
		SELECT 
			TO_CHAR(expense_date, 'Mon') as month,
			EXTRACT(MONTH FROM expense_date) as month_num,
			0 as sales,
			COALESCE(SUM(amount), 0) as expenses
		FROM expenses 
		WHERE company_id = $1 AND EXTRACT(YEAR FROM expense_date) = $2
		GROUP BY TO_CHAR(expense_date, 'Mon'), EXTRACT(MONTH FROM expense_date)
		ORDER BY month_num
	`, companyID, year)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	// Aggregate by month
	monthlyMap := make(map[string]*models.MonthlyData)
	months := []string{"Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"}
	for _, m := range months {
		monthlyMap[m] = &models.MonthlyData{Month: m, Sales: decimal.Zero, Expenses: decimal.Zero}
	}

	for rows.Next() {
		var month string
		var monthNum int
		var sales, expenses decimal.Decimal
		err := rows.Scan(&month, &monthNum, &sales, &expenses)
		if err != nil {
			return nil, err
		}
		if existing, ok := monthlyMap[month]; ok {
			existing.Sales = existing.Sales.Add(sales)
			existing.Expenses = existing.Expenses.Add(expenses)
		}
	}

	var result []*models.MonthlyData
	for _, m := range months {
		result = append(result, monthlyMap[m])
	}

	return result, nil
}

package services

import (
	"context"
	"erp-backend/internal/database"
	"erp-backend/internal/models"
	"sync"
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

	var (
		todaySales          decimal.Decimal
		totalSales          decimal.Decimal
		cogs                decimal.Decimal
		totalPurchases      decimal.Decimal
		totalExpenses       decimal.Decimal
		customerOutstanding decimal.Decimal
		supplierOutstanding decimal.Decimal
		totalProducts       int64
		inventoryValue      decimal.Decimal
		lowStockCount       int64
	)

	var (
		wg       sync.WaitGroup
		errMu    sync.Mutex
		firstErr error
	)
	setErr := func(err error) {
		if err == nil {
			return
		}
		errMu.Lock()
		if firstErr == nil {
			firstErr = err
		}
		errMu.Unlock()
	}

	hasRange := !startDate.IsZero() && !endDate.IsZero()

	wg.Add(6)

	go func() {
		defer wg.Done()
		err := database.Pool.QueryRow(ctx, `
			SELECT COALESCE(SUM(grand_total), 0)
			FROM sales_invoices
			WHERE company_id = $1 AND status = 'confirmed' AND DATE(invoice_date) = CURRENT_DATE
		`, companyID).Scan(&todaySales)
		setErr(err)
	}()

	go func() {
		defer wg.Done()
		query := `SELECT COALESCE(SUM(grand_total), 0), COALESCE(SUM(cost_of_goods_sold), 0) FROM sales_invoices WHERE company_id = $1 AND status = 'confirmed'`
		args := []interface{}{companyID}
		if hasRange {
			query += ` AND invoice_date >= $2 AND invoice_date <= $3`
			args = append(args, startDate, endDate)
		}
		setErr(database.Pool.QueryRow(ctx, query, args...).Scan(&totalSales, &cogs))
	}()

	go func() {
		defer wg.Done()
		query := `SELECT COALESCE(SUM(grand_total), 0) FROM purchase_invoices WHERE company_id = $1 AND status = 'confirmed'`
		args := []interface{}{companyID}
		if hasRange {
			query += ` AND invoice_date >= $2 AND invoice_date <= $3`
			args = append(args, startDate, endDate)
		}
		setErr(database.Pool.QueryRow(ctx, query, args...).Scan(&totalPurchases))
	}()

	go func() {
		defer wg.Done()
		query := `SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE company_id = $1`
		args := []interface{}{companyID}
		if hasRange {
			query += ` AND expense_date >= $2 AND expense_date <= $3`
			args = append(args, startDate, endDate)
		}
		setErr(database.Pool.QueryRow(ctx, query, args...).Scan(&totalExpenses))
	}()

	go func() {
		defer wg.Done()
		customerService := NewCustomerService()
		val, err := customerService.GetCustomerOutstanding(ctx, companyID)
		if err != nil {
			setErr(err)
			return
		}
		customerOutstanding = val
	}()

	go func() {
		defer wg.Done()
		supplierService := NewSupplierService()
		val, err := supplierService.GetSupplierOutstanding(ctx, companyID)
		if err != nil {
			setErr(err)
			return
		}
		supplierOutstanding = val
	}()

	// Products summary (1 query instead of 3)
	wg.Add(1)
	go func() {
		defer wg.Done()
		err := database.Pool.QueryRow(ctx, `
			SELECT
				COUNT(*),
				COALESCE(SUM(current_quantity * average_cost), 0),
				COUNT(*) FILTER (WHERE current_quantity <= minimum_stock_level)
			FROM products
			WHERE company_id = $1 AND is_active = true
		`, companyID).Scan(&totalProducts, &inventoryValue, &lowStockCount)
		setErr(err)
	}()

	wg.Wait()
	if firstErr != nil {
		return nil, firstErr
	}

	stats.TodaySales = todaySales
	stats.TotalSales = totalSales
	stats.TotalPurchases = totalPurchases
	stats.TotalExpenses = totalExpenses
	stats.GrossProfit = totalSales.Sub(cogs)
	stats.OperatingProfit = stats.GrossProfit.Sub(totalExpenses)
	stats.CustomerOutstanding = customerOutstanding
	stats.SupplierOutstanding = supplierOutstanding
	stats.TotalProducts = totalProducts
	stats.InventoryValue = inventoryValue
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

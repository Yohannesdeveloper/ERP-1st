package services

import (
	"context"
	"errors"
	"erp-backend/internal/database"
	"erp-backend/internal/models"
	"time"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type SalesService struct {
	productService *ProductService
	customerService *CustomerService
}

func NewSalesService() *SalesService {
	return &SalesService{
		productService: NewProductService(),
		customerService: NewCustomerService(),
	}
}

func (s *SalesService) CreateSalesInvoice(ctx context.Context, companyID, userID uuid.UUID, req *models.SalesInvoice) (*models.SalesInvoice, error) {
	tx, err := database.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	// Generate invoice number
	invoiceID := uuid.New()
	var invoiceNumber string
	prefix := "INV"
	err = tx.QueryRow(ctx, `SELECT invoice_prefix FROM companies WHERE id = $1`, companyID).Scan(&prefix)
	if err != nil {
		return nil, err
	}
	
	invoiceNumber = prefix + "-" + invoiceID.String()[:8]
	invoiceDate := time.Now()
	if !req.InvoiceDate.IsZero() {
		invoiceDate = req.InvoiceDate
	}

	// Calculate totals
	var subtotal, taxAmount, grandTotal, costOfGoodsSold decimal.Decimal
	for _, item := range req.Items {
		lineTotal := item.Quantity.Mul(item.UnitPrice).Sub(item.DiscountAmount)
		subtotal = subtotal.Add(lineTotal)
		taxAmount = taxAmount.Add(item.TaxAmount)
		costOfGoodsSold = costOfGoodsSold.Add(item.Quantity.Mul(item.UnitCost))
	}
	grandTotal = subtotal.Add(taxAmount)

	// Insert invoice
	_, err = tx.Exec(ctx, `
		INSERT INTO sales_invoices (id, company_id, customer_id, invoice_number, invoice_date, status,
			subtotal, discount_amount, tax_amount, grand_total, paid_amount, outstanding_balance,
			cost_of_goods_sold, notes, is_walk_in, created_by)
		VALUES ($1, $2, $3, $4, $5, 'draft', $6, $7, $8, $9, 0, $9, $10, $11, $12, $13)
	`, invoiceID, companyID, req.CustomerID, invoiceNumber, invoiceDate, subtotal, req.DiscountAmount,
		taxAmount, grandTotal, costOfGoodsSold, req.Notes, req.IsWalkIn, userID)
	if err != nil {
		return nil, err
	}

	// Insert items
	for _, item := range req.Items {
		itemID := uuid.New()
		lineTotal := item.Quantity.Mul(item.UnitPrice).Sub(item.DiscountAmount).Add(item.TaxAmount)
		_, err = tx.Exec(ctx, `
			INSERT INTO sales_invoice_items (id, sales_invoice_id, product_id, quantity, unit_price,
				discount_amount, tax_amount, line_total, unit_cost)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		`, itemID, invoiceID, item.ProductID, item.Quantity, item.UnitPrice, item.DiscountAmount,
			item.TaxAmount, lineTotal, item.UnitCost)
		if err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return s.GetSalesInvoiceByID(ctx, invoiceID)
}

func (s *SalesService) ConfirmSalesInvoice(ctx context.Context, invoiceID, userID uuid.UUID) (*models.SalesInvoice, error) {
	tx, err := database.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	// Get invoice with items
	invoice, err := s.GetSalesInvoiceByID(ctx, invoiceID)
	if err != nil {
		return nil, err
	}

	if invoice.Status != "draft" {
		return nil, errors.New("invoice can only be confirmed from draft status")
	}

	// Check stock and deduct
	for _, item := range invoice.Items {
		var currentQty decimal.Decimal
		err = tx.QueryRow(ctx, `SELECT current_quantity FROM products WHERE id = $1 FOR UPDATE`, item.ProductID).Scan(&currentQty)
		if err != nil {
			return nil, err
		}

		if currentQty.LessThan(item.Quantity) {
			return nil, ErrInsufficientStock
		}

		newQty := currentQty.Sub(item.Quantity)
		_, err = tx.Exec(ctx, `UPDATE products SET current_quantity = $1 WHERE id = $2`, newQty, item.ProductID)
		if err != nil {
			return nil, err
		}

		// Record stock movement
		_, err = tx.Exec(ctx, `
			INSERT INTO stock_movements (id, company_id, product_id, movement_type, quantity,
				unit_cost, reference_id, reference_type, reason, previous_quantity, new_quantity, created_by)
			VALUES ($1, $2, $3, 'sale', $4, $5, $6, 'sales_invoice', 'Sale', $7, $8, $9)
		`, uuid.New(), invoice.CompanyID, item.ProductID, item.Quantity.Neg(), item.UnitCost,
			invoiceID, currentQty, newQty, userID)
		if err != nil {
			return nil, err
		}
	}

	// Update invoice status
	_, err = tx.Exec(ctx, `UPDATE sales_invoices SET status = 'confirmed', updated_at = CURRENT_TIMESTAMP WHERE id = $1`, invoiceID)
	if err != nil {
		return nil, err
	}

	// Update customer balance if credit sale
	if invoice.CustomerID != nil && invoice.OutstandingBalance.GreaterThan(decimal.Zero) {
		_, err = tx.Exec(ctx, `UPDATE customers SET current_balance = current_balance + $1 WHERE id = $2`,
			invoice.OutstandingBalance, *invoice.CustomerID)
		if err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return s.GetSalesInvoiceByID(ctx, invoiceID)
}

func (s *SalesService) GetSalesInvoiceByID(ctx context.Context, invoiceID uuid.UUID) (*models.SalesInvoice, error) {
	var invoice models.SalesInvoice
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, customer_id, invoice_number, invoice_date, status,
			subtotal, discount_amount, tax_amount, grand_total, paid_amount, outstanding_balance,
			cost_of_goods_sold, notes, is_walk_in, created_at, updated_at, created_by, updated_by
		FROM sales_invoices WHERE id = $1
	`, invoiceID).Scan(
		&invoice.ID, &invoice.CompanyID, &invoice.CustomerID, &invoice.InvoiceNumber,
		&invoice.InvoiceDate, &invoice.Status, &invoice.Subtotal, &invoice.DiscountAmount,
		&invoice.TaxAmount, &invoice.GrandTotal, &invoice.PaidAmount, &invoice.OutstandingBalance,
		&invoice.CostOfGoodsSold, &invoice.Notes, &invoice.IsWalkIn,
		&invoice.CreatedAt, &invoice.UpdatedAt, &invoice.CreatedBy, &invoice.UpdatedBy)

	if err != nil {
		return nil, err
	}

	// Load items
	rows, err := database.Pool.Query(ctx, `
		SELECT id, sales_invoice_id, product_id, quantity, unit_price, discount_amount, tax_amount, line_total, unit_cost
		FROM sales_invoice_items WHERE sales_invoice_id = $1
	`, invoiceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var item models.SalesInvoiceItem
		err := rows.Scan(&item.ID, &item.SalesInvoiceID, &item.ProductID, &item.Quantity,
			&item.UnitPrice, &item.DiscountAmount, &item.TaxAmount, &item.LineTotal, &item.UnitCost)
		if err != nil {
			return nil, err
		}
		invoice.Items = append(invoice.Items, item)
	}

	return &invoice, nil
}

func (s *SalesService) ListSalesInvoices(ctx context.Context, companyID uuid.UUID, search string, page, pageSize int) ([]*models.SalesInvoice, int64, error) {
	offset := (page - 1) * pageSize
	
	var count int64
	countQuery := `SELECT COUNT(*) FROM sales_invoices WHERE company_id = $1`
	countArgs := []interface{}{companyID}
	
	if search != "" {
		countQuery += ` AND invoice_number ILIKE $2`
		countArgs = append(countArgs, "%"+search+"%")
	}
	
	err := database.Pool.QueryRow(ctx, countQuery, countArgs...).Scan(&count)
	if err != nil {
		return nil, 0, err
	}

	query := `
		SELECT id, company_id, customer_id, invoice_number, invoice_date, status,
			subtotal, discount_amount, tax_amount, grand_total, paid_amount, outstanding_balance,
			cost_of_goods_sold, notes, is_walk_in, created_at, updated_at, created_by, updated_by
		FROM sales_invoices WHERE company_id = $1
	`
	queryArgs := []interface{}{companyID}
	
	if search != "" {
		query += ` AND invoice_number ILIKE $2`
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

	var invoices []*models.SalesInvoice
	for rows.Next() {
		var invoice models.SalesInvoice
		err := rows.Scan(
			&invoice.ID, &invoice.CompanyID, &invoice.CustomerID, &invoice.InvoiceNumber,
			&invoice.InvoiceDate, &invoice.Status, &invoice.Subtotal, &invoice.DiscountAmount,
			&invoice.TaxAmount, &invoice.GrandTotal, &invoice.PaidAmount, &invoice.OutstandingBalance,
			&invoice.CostOfGoodsSold, &invoice.Notes, &invoice.IsWalkIn,
			&invoice.CreatedAt, &invoice.UpdatedAt, &invoice.CreatedBy, &invoice.UpdatedBy)
		if err != nil {
			return nil, 0, err
		}
		invoices = append(invoices, &invoice)
	}

	return invoices, count, nil
}

func (s *SalesService) ProcessSalesReturn(ctx context.Context, companyID, userID uuid.UUID, req *models.SalesReturn) (*models.SalesReturn, error) {
	tx, err := database.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	// Generate return number
	returnID := uuid.New()
	returnNumber := "SRN-" + returnID.String()[:8]
	returnDate := time.Now()
	if !req.ReturnDate.IsZero() {
		returnDate = req.ReturnDate
	}

	// Calculate totals
	var subtotal, taxAmount, grandTotal decimal.Decimal
	for _, item := range req.Items {
		lineTotal := item.Quantity.Mul(item.UnitPrice)
		subtotal = subtotal.Add(lineTotal)
		taxAmount = taxAmount.Add(decimal.Zero) // Simplified - no tax on returns
	}
	grandTotal = subtotal.Add(taxAmount)

	// Insert return
	_, err = tx.Exec(ctx, `
		INSERT INTO sales_returns (id, company_id, sales_invoice_id, return_number, return_date, status,
			subtotal, tax_amount, grand_total, notes, created_by)
		VALUES ($1, $2, $3, $4, $5, 'confirmed', $6, $7, $8, $9, $10)
	`, returnID, companyID, req.SalesInvoiceID, returnNumber, returnDate, subtotal, taxAmount, grandTotal, req.Notes, userID)
	if err != nil {
		return nil, err
	}

	// Process items
	for _, item := range req.Items {
		itemID := uuid.New()
		lineTotal := item.Quantity.Mul(item.UnitPrice)
		_, err = tx.Exec(ctx, `
			INSERT INTO sales_return_items (id, sales_return_id, sales_invoice_item_id, product_id, quantity, unit_price, line_total, is_resellable)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		`, itemID, returnID, item.SalesInvoiceItemID, item.ProductID, item.Quantity, item.UnitPrice, lineTotal, item.IsResellable)
		if err != nil {
			return nil, err
		}

		// Update stock if resellable
		if item.IsResellable {
			var currentQty, avgCost decimal.Decimal
			err = tx.QueryRow(ctx, `SELECT current_quantity, average_cost FROM products WHERE id = $1 FOR UPDATE`, item.ProductID).Scan(&currentQty, &avgCost)
			if err != nil {
				return nil, err
			}

			newQty := currentQty.Add(item.Quantity)
			_, err = tx.Exec(ctx, `UPDATE products SET current_quantity = $1 WHERE id = $2`, newQty, item.ProductID)
			if err != nil {
				return nil, err
			}

			// Record stock movement
			_, err = tx.Exec(ctx, `
				INSERT INTO stock_movements (id, company_id, product_id, movement_type, quantity,
					unit_cost, reference_id, reference_type, reason, previous_quantity, new_quantity, created_by)
				VALUES ($1, $2, $3, 'sale_return', $4, $5, $6, 'sales_return', 'Return', $7, $8, $9)
			`, uuid.New(), companyID, item.ProductID, item.Quantity, avgCost, returnID, currentQty, newQty, userID)
			if err != nil {
				return nil, err
			}
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return s.GetSalesReturnByID(ctx, returnID)
}

func (s *SalesService) GetSalesReturnByID(ctx context.Context, returnID uuid.UUID) (*models.SalesReturn, error) {
	var salesReturn models.SalesReturn
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, sales_invoice_id, return_number, return_date, status,
			subtotal, tax_amount, grand_total, notes, created_at, updated_at, created_by, updated_by
		FROM sales_returns WHERE id = $1
	`, returnID).Scan(
		&salesReturn.ID, &salesReturn.CompanyID, &salesReturn.SalesInvoiceID, &salesReturn.ReturnNumber,
		&salesReturn.ReturnDate, &salesReturn.Status, &salesReturn.Subtotal, &salesReturn.TaxAmount,
		&salesReturn.GrandTotal, &salesReturn.Notes, &salesReturn.CreatedAt, &salesReturn.UpdatedAt,
		&salesReturn.CreatedBy, &salesReturn.UpdatedBy)

	if err != nil {
		return nil, err
	}

	return &salesReturn, nil
}

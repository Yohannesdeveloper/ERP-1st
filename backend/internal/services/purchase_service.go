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

type PurchaseService struct {
	productService *ProductService
	supplierService *SupplierService
}

func NewPurchaseService() *PurchaseService {
	return &PurchaseService{
		productService: NewProductService(),
		supplierService: NewSupplierService(),
	}
}

func (s *PurchaseService) CreatePurchaseInvoice(ctx context.Context, companyID, userID uuid.UUID, req *models.PurchaseInvoice) (*models.PurchaseInvoice, error) {
	tx, err := database.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	invoiceID := uuid.New()
	invoiceDate := time.Now()
	if !req.InvoiceDate.IsZero() {
		invoiceDate = req.InvoiceDate
	}

	// Calculate totals
	var subtotal, taxAmount, grandTotal decimal.Decimal
	for _, item := range req.Items {
		lineTotal := item.Quantity.Mul(item.UnitPrice).Sub(item.DiscountAmount)
		subtotal = subtotal.Add(lineTotal)
		taxAmount = taxAmount.Add(item.TaxAmount)
	}
	grandTotal = subtotal.Add(taxAmount)

	// Generate invoice number
	invoiceNumber := "PO-" + invoiceID.String()[:8]

	// Insert invoice
	_, err = tx.Exec(ctx, `
		INSERT INTO purchase_invoices (id, company_id, supplier_id, invoice_number, invoice_date, status,
			subtotal, discount_amount, tax_amount, grand_total, paid_amount, outstanding_balance, notes, created_by)
		VALUES ($1, $2, $3, $4, $5, 'draft', $6, $7, $8, $9, 0, $9, $10, $11)
	`, invoiceID, companyID, req.SupplierID, invoiceNumber, invoiceDate, subtotal, req.DiscountAmount,
		taxAmount, grandTotal, req.Notes, userID)
	if err != nil {
		return nil, err
	}

	// Insert items
	for _, item := range req.Items {
		itemID := uuid.New()
		lineTotal := item.Quantity.Mul(item.UnitPrice).Sub(item.DiscountAmount).Add(item.TaxAmount)
		_, err = tx.Exec(ctx, `
			INSERT INTO purchase_invoice_items (id, purchase_invoice_id, product_id, quantity, unit_price,
				discount_amount, tax_amount, line_total)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		`, itemID, invoiceID, item.ProductID, item.Quantity, item.UnitPrice, item.DiscountAmount,
			item.TaxAmount, lineTotal)
		if err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return s.GetPurchaseInvoiceByID(ctx, invoiceID)
}

func (s *PurchaseService) ConfirmPurchaseInvoice(ctx context.Context, invoiceID, userID uuid.UUID) (*models.PurchaseInvoice, error) {
	tx, err := database.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	// Get invoice with items
	invoice, err := s.GetPurchaseInvoiceByID(ctx, invoiceID)
	if err != nil {
		return nil, err
	}

	if invoice.Status != "draft" {
		return nil, errors.New("invoice can only be confirmed from draft status")
	}

	// Update stock and average cost
	for _, item := range invoice.Items {
		var currentQty, avgCost decimal.Decimal
		err = tx.QueryRow(ctx, `SELECT current_quantity, average_cost FROM products WHERE id = $1 FOR UPDATE`, item.ProductID).Scan(&currentQty, &avgCost)
		if err != nil {
			return nil, err
		}

		newQty := currentQty.Add(item.Quantity)
		
		// Calculate weighted average cost
		totalValue := avgCost.Mul(currentQty).Add(item.UnitPrice.Mul(item.Quantity))
		newAvgCost := totalValue.Div(newQty)

		_, err = tx.Exec(ctx, `UPDATE products SET current_quantity = $1, average_cost = $2 WHERE id = $3`, newQty, newAvgCost, item.ProductID)
		if err != nil {
			return nil, err
		}

		// Record stock movement
		_, err = tx.Exec(ctx, `
			INSERT INTO stock_movements (id, company_id, product_id, movement_type, quantity,
				unit_cost, reference_id, reference_type, reason, previous_quantity, new_quantity, created_by)
			VALUES ($1, $2, $3, 'purchase', $4, $5, $6, 'purchase_invoice', 'Purchase', $7, $8, $9)
		`, uuid.New(), invoice.CompanyID, item.ProductID, item.Quantity, item.UnitPrice,
			invoiceID, currentQty, newQty, userID)
		if err != nil {
			return nil, err
		}
	}

	// Update invoice status
	_, err = tx.Exec(ctx, `UPDATE purchase_invoices SET status = 'confirmed', updated_at = CURRENT_TIMESTAMP WHERE id = $1`, invoiceID)
	if err != nil {
		return nil, err
	}

	// Update supplier balance if credit purchase
	if invoice.OutstandingBalance.GreaterThan(decimal.Zero) {
		_, err = tx.Exec(ctx, `UPDATE suppliers SET current_balance = current_balance + $1 WHERE id = $2`,
			invoice.OutstandingBalance, invoice.SupplierID)
		if err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return s.GetPurchaseInvoiceByID(ctx, invoiceID)
}

func (s *PurchaseService) GetPurchaseInvoiceByID(ctx context.Context, invoiceID uuid.UUID) (*models.PurchaseInvoice, error) {
	var invoice models.PurchaseInvoice
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, supplier_id, invoice_number, invoice_date, status,
			subtotal, discount_amount, tax_amount, grand_total, paid_amount, outstanding_balance,
			notes, created_at, updated_at, created_by, updated_by
		FROM purchase_invoices WHERE id = $1
	`, invoiceID).Scan(
		&invoice.ID, &invoice.CompanyID, &invoice.SupplierID, &invoice.InvoiceNumber,
		&invoice.InvoiceDate, &invoice.Status, &invoice.Subtotal, &invoice.DiscountAmount,
		&invoice.TaxAmount, &invoice.GrandTotal, &invoice.PaidAmount, &invoice.OutstandingBalance,
		&invoice.Notes, &invoice.CreatedAt, &invoice.UpdatedAt, &invoice.CreatedBy, &invoice.UpdatedBy)

	if err != nil {
		return nil, err
	}

	// Load items
	rows, err := database.Pool.Query(ctx, `
		SELECT id, purchase_invoice_id, product_id, quantity, unit_price, discount_amount, tax_amount, line_total
		FROM purchase_invoice_items WHERE purchase_invoice_id = $1
	`, invoiceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var item models.PurchaseInvoiceItem
		err := rows.Scan(&item.ID, &item.PurchaseInvoiceID, &item.ProductID, &item.Quantity,
			&item.UnitPrice, &item.DiscountAmount, &item.TaxAmount, &item.LineTotal)
		if err != nil {
			return nil, err
		}
		invoice.Items = append(invoice.Items, item)
	}

	return &invoice, nil
}

func (s *PurchaseService) ListPurchaseInvoices(ctx context.Context, companyID uuid.UUID, search string, page, pageSize int) ([]*models.PurchaseInvoice, int64, error) {
	offset := (page - 1) * pageSize
	
	var count int64
	countQuery := `SELECT COUNT(*) FROM purchase_invoices WHERE company_id = $1`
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
		SELECT id, company_id, supplier_id, invoice_number, invoice_date, status,
			subtotal, discount_amount, tax_amount, grand_total, paid_amount, outstanding_balance,
			notes, created_at, updated_at, created_by, updated_by
		FROM purchase_invoices WHERE company_id = $1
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

	var invoices []*models.PurchaseInvoice
	for rows.Next() {
		var invoice models.PurchaseInvoice
		err := rows.Scan(
			&invoice.ID, &invoice.CompanyID, &invoice.SupplierID, &invoice.InvoiceNumber,
			&invoice.InvoiceDate, &invoice.Status, &invoice.Subtotal, &invoice.DiscountAmount,
			&invoice.TaxAmount, &invoice.GrandTotal, &invoice.PaidAmount, &invoice.OutstandingBalance,
			&invoice.Notes, &invoice.CreatedAt, &invoice.UpdatedAt, &invoice.CreatedBy, &invoice.UpdatedBy)
		if err != nil {
			return nil, 0, err
		}
		invoices = append(invoices, &invoice)
	}

	return invoices, count, nil
}

func (s *PurchaseService) ProcessPurchaseReturn(ctx context.Context, companyID, userID uuid.UUID, req *models.PurchaseReturn) (*models.PurchaseReturn, error) {
	tx, err := database.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	returnID := uuid.New()
	returnDate := time.Now()
	if !req.ReturnDate.IsZero() {
		returnDate = req.ReturnDate
	}

	// Calculate totals
	var subtotal, taxAmount, grandTotal decimal.Decimal
	for _, item := range req.Items {
		lineTotal := item.Quantity.Mul(item.UnitPrice)
		subtotal = subtotal.Add(lineTotal)
	}
	grandTotal = subtotal

	// Generate return number
	returnNumber := "PRN-" + returnID.String()[:8]

	// Insert return
	_, err = tx.Exec(ctx, `
		INSERT INTO purchase_returns (id, company_id, purchase_invoice_id, return_number, return_date, status,
			subtotal, tax_amount, grand_total, notes, created_by)
		VALUES ($1, $2, $3, $4, $5, 'confirmed', $6, $7, $8, $9, $10)
	`, returnID, companyID, req.PurchaseInvoiceID, returnNumber, returnDate, subtotal, taxAmount, grandTotal, req.Notes, userID)
	if err != nil {
		return nil, err
	}

	// Process items
	for _, item := range req.Items {
		itemID := uuid.New()
		lineTotal := item.Quantity.Mul(item.UnitPrice)
		_, err = tx.Exec(ctx, `
			INSERT INTO purchase_return_items (id, purchase_return_id, purchase_invoice_item_id, product_id, quantity, unit_price, line_total)
			VALUES ($1, $2, $3, $4, $5, $6, $7)
		`, itemID, returnID, item.PurchaseInvoiceItemID, item.ProductID, item.Quantity, item.UnitPrice, lineTotal)
		if err != nil {
			return nil, err
		}

		// Update stock
		var currentQty, avgCost decimal.Decimal
		err = tx.QueryRow(ctx, `SELECT current_quantity, average_cost FROM products WHERE id = $1 FOR UPDATE`, item.ProductID).Scan(&currentQty, &avgCost)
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
			VALUES ($1, $2, $3, 'purchase_return', $4, $5, $6, 'purchase_return', 'Return', $7, $8, $9)
		`, uuid.New(), companyID, item.ProductID, item.Quantity.Neg(), avgCost, returnID, currentQty, newQty, userID)
		if err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return s.GetPurchaseReturnByID(ctx, returnID)
}

func (s *PurchaseService) GetPurchaseReturnByID(ctx context.Context, returnID uuid.UUID) (*models.PurchaseReturn, error) {
	var purchaseReturn models.PurchaseReturn
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, purchase_invoice_id, return_number, return_date, status,
			subtotal, tax_amount, grand_total, notes, created_at, updated_at, created_by, updated_by
		FROM purchase_returns WHERE id = $1
	`, returnID).Scan(
		&purchaseReturn.ID, &purchaseReturn.CompanyID, &purchaseReturn.PurchaseInvoiceID, &purchaseReturn.ReturnNumber,
		&purchaseReturn.ReturnDate, &purchaseReturn.Status, &purchaseReturn.Subtotal, &purchaseReturn.TaxAmount,
		&purchaseReturn.GrandTotal, &purchaseReturn.Notes, &purchaseReturn.CreatedAt, &purchaseReturn.UpdatedAt,
		&purchaseReturn.CreatedBy, &purchaseReturn.UpdatedBy)

	if err != nil {
		return nil, err
	}

	return &purchaseReturn, nil
}

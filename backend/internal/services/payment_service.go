package services

import (
	"context"
	"erp-backend/internal/database"
	"erp-backend/internal/models"
	"time"

	"github.com/google/uuid"
)

type PaymentService struct{}

func NewPaymentService() *PaymentService {
	return &PaymentService{}
}

func (s *PaymentService) CreatePayment(ctx context.Context, companyID, userID uuid.UUID, req *models.Payment) (*models.Payment, error) {
	tx, err := database.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	paymentID := uuid.New()
	paymentDate := time.Now()
	if !req.PaymentDate.IsZero() {
		paymentDate = req.PaymentDate
	}

	// Generate reference
	reference := "PAY-" + paymentID.String()[:8]

	// Insert payment
	_, err = tx.Exec(ctx, `
		INSERT INTO payments (id, company_id, payment_type, customer_id, supplier_id, reference,
			payment_date, amount, payment_method, transaction_reference, notes, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
	`, paymentID, companyID, req.PaymentType, req.CustomerID, req.SupplierID, reference,
		paymentDate, req.Amount, req.PaymentMethod, req.TransactionReference, req.Notes, userID)
	if err != nil {
		return nil, err
	}

	// Update outstanding balance
	if req.PaymentType == "received" && req.CustomerID != nil {
		_, err = tx.Exec(ctx, `UPDATE customers SET current_balance = current_balance - $1 WHERE id = $2`, req.Amount, *req.CustomerID)
		if err != nil {
			return nil, err
		}
		
		// Update sales invoice outstanding balance
		_, err = tx.Exec(ctx, `
			UPDATE sales_invoices 
			SET paid_amount = paid_amount + $1, outstanding_balance = outstanding_balance - $1
			WHERE customer_id = $2 AND outstanding_balance > 0
			ORDER BY invoice_date ASC
			LIMIT 1
		`, req.Amount, *req.CustomerID)
		if err != nil {
			return nil, err
		}
	} else if req.PaymentType == "paid" && req.SupplierID != nil {
		_, err = tx.Exec(ctx, `UPDATE suppliers SET current_balance = current_balance - $1 WHERE id = $2`, req.Amount, *req.SupplierID)
		if err != nil {
			return nil, err
		}
		
		// Update purchase invoice outstanding balance
		_, err = tx.Exec(ctx, `
			UPDATE purchase_invoices 
			SET paid_amount = paid_amount + $1, outstanding_balance = outstanding_balance - $1
			WHERE supplier_id = $2 AND outstanding_balance > 0
			ORDER BY invoice_date ASC
			LIMIT 1
		`, req.Amount, *req.SupplierID)
		if err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return s.GetPaymentByID(ctx, paymentID)
}

func (s *PaymentService) GetPaymentByID(ctx context.Context, paymentID uuid.UUID) (*models.Payment, error) {
	var payment models.Payment
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, payment_type, customer_id, supplier_id, reference,
			payment_date, amount, payment_method, transaction_reference, notes, created_at, created_by
		FROM payments WHERE id = $1
	`, paymentID).Scan(
		&payment.ID, &payment.CompanyID, &payment.PaymentType, &payment.CustomerID, &payment.SupplierID,
		&payment.Reference, &payment.PaymentDate, &payment.Amount, &payment.PaymentMethod,
		&payment.TransactionReference, &payment.Notes, &payment.CreatedAt, &payment.CreatedBy)

	if err != nil {
		return nil, err
	}

	return &payment, nil
}

func (s *PaymentService) ListPayments(ctx context.Context, companyID uuid.UUID, page, pageSize int) ([]*models.Payment, int64, error) {
	offset := (page - 1) * pageSize
	
	var count int64
	err := database.Pool.QueryRow(ctx, `SELECT COUNT(*) FROM payments WHERE company_id = $1`, companyID).Scan(&count)
	if err != nil {
		return nil, 0, err
	}

	rows, err := database.Pool.Query(ctx, `
		SELECT id, company_id, payment_type, customer_id, supplier_id, reference,
			payment_date, amount, payment_method, transaction_reference, notes, created_at, created_by
		FROM payments WHERE company_id = $1
		ORDER BY created_at DESC
		LIMIT $2 OFFSET $3
	`, companyID, pageSize, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var payments []*models.Payment
	for rows.Next() {
		var payment models.Payment
		err := rows.Scan(
			&payment.ID, &payment.CompanyID, &payment.PaymentType, &payment.CustomerID, &payment.SupplierID,
			&payment.Reference, &payment.PaymentDate, &payment.Amount, &payment.PaymentMethod,
			&payment.TransactionReference, &payment.Notes, &payment.CreatedAt, &payment.CreatedBy)
		if err != nil {
			return nil, 0, err
		}
		payments = append(payments, &payment)
	}

	return payments, count, nil
}

package services

import (
	"context"
	"errors"
	"erp-backend/internal/database"
	"erp-backend/internal/models"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type CRMService struct{}

func NewCRMService() *CRMService {
	return &CRMService{}
}

func (s *CRMService) GetSummary(ctx context.Context, companyID uuid.UUID) (*models.CRMSummary, error) {
	summary := &models.CRMSummary{}
	err := database.Pool.QueryRow(ctx, `
		SELECT
			COUNT(*) FILTER (WHERE is_active = true),
			COUNT(*) FILTER (WHERE is_active = true AND stage NOT IN ('won', 'lost')),
			COUNT(*) FILTER (WHERE is_active = true AND stage = 'won'),
			COUNT(*) FILTER (WHERE is_active = true AND stage = 'lost'),
			COALESCE(SUM(estimated_value) FILTER (WHERE is_active = true AND stage NOT IN ('won', 'lost')), 0),
			COALESCE(SUM(estimated_value) FILTER (WHERE is_active = true AND stage = 'won'), 0)
		FROM crm_leads
		WHERE company_id = $1
	`, companyID).Scan(
		&summary.TotalLeads,
		&summary.OpenLeads,
		&summary.WonLeads,
		&summary.LostLeads,
		&summary.PipelineValue,
		&summary.WonValue,
	)
	if err != nil {
		return nil, err
	}

	if summary.TotalLeads > 0 {
		summary.ConversionRate = float64(summary.WonLeads) * 100.0 / float64(summary.TotalLeads)
	}

	err = database.Pool.QueryRow(ctx, `
		SELECT
			COUNT(*) FILTER (WHERE a.completed = false),
			COUNT(*) FILTER (WHERE a.completed = false AND a.due_date IS NOT NULL AND a.due_date < CURRENT_DATE)
		FROM crm_activities a
		JOIN crm_leads l ON l.id = a.lead_id
		WHERE a.company_id = $1 AND l.is_active = true
	`, companyID).Scan(&summary.PendingFollowUps, &summary.OverdueFollowUps)
	if err != nil {
		return nil, err
	}

	err = database.Pool.QueryRow(ctx, `
		SELECT
			COUNT(*),
			COALESCE(SUM(amount) FILTER (WHERE status = 'accepted'), 0)
		FROM crm_quotes
		WHERE company_id = $1
	`, companyID).Scan(&summary.TotalQuotes, &summary.AcceptedQuotesValue)
	if err != nil {
		return nil, err
	}

	err = database.Pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM crm_approvals WHERE company_id = $1 AND status = 'pending'
	`, companyID).Scan(&summary.PendingApprovals)
	if err != nil {
		return nil, err
	}

	return summary, nil
}

func (s *CRMService) ListAssignees(ctx context.Context, companyID uuid.UUID) ([]*models.CRMAssignee, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT u.id, u.username,
		       COALESCE(NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''), u.username) as full_name,
		       r.name
		FROM users u
		JOIN roles r ON r.id = u.role_id
		WHERE u.company_id = $1 AND u.is_active = true
		ORDER BY full_name ASC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := make([]*models.CRMAssignee, 0)
	for rows.Next() {
		var a models.CRMAssignee
		if err := rows.Scan(&a.ID, &a.Username, &a.FullName, &a.RoleName); err != nil {
			return nil, err
		}
		list = append(list, &a)
	}
	return list, nil
}

func (s *CRMService) ListLeads(ctx context.Context, companyID uuid.UUID, stage, search, assignedTo string) ([]*models.CRMLead, error) {
	query := `
		SELECT l.id, l.company_id, l.name, l.email, l.phone, l.company_name, l.source, l.stage,
		       l.priority, l.score, l.estimated_value, l.notes, l.assigned_to,
		       CASE WHEN u.id IS NOT NULL THEN COALESCE(NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''), u.username) ELSE NULL END as assigned_name,
		       l.converted_customer_id, l.is_active, l.created_at, l.updated_at
		FROM crm_leads l
		LEFT JOIN users u ON u.id = l.assigned_to
		WHERE l.company_id = $1 AND l.is_active = true
	`
	args := []interface{}{companyID}
	argIdx := 2

	if stage != "" && stage != "all" {
		query += fmt.Sprintf(" AND l.stage = $%d", argIdx)
		args = append(args, stage)
		argIdx++
	}
	if assignedTo != "" && assignedTo != "all" {
		if parsed, err := uuid.Parse(assignedTo); err == nil {
			query += fmt.Sprintf(" AND l.assigned_to = $%d", argIdx)
			args = append(args, parsed)
			argIdx++
		}
	}
	if search != "" {
		query += fmt.Sprintf(" AND (l.name ILIKE $%d OR COALESCE(l.company_name, '') ILIKE $%d OR COALESCE(l.email, '') ILIKE $%d OR COALESCE(l.phone, '') ILIKE $%d)", argIdx, argIdx, argIdx, argIdx)
		args = append(args, "%"+search+"%")
		argIdx++
	}

	query += " ORDER BY l.score DESC, l.updated_at DESC, l.created_at DESC"

	rows, err := database.Pool.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	leads := make([]*models.CRMLead, 0)
	for rows.Next() {
		var l models.CRMLead
		if err := rows.Scan(
			&l.ID, &l.CompanyID, &l.Name, &l.Email, &l.Phone, &l.CompanyName,
			&l.Source, &l.Stage, &l.Priority, &l.Score, &l.EstimatedValue, &l.Notes,
			&l.AssignedTo, &l.AssignedName, &l.ConvertedCustomerID, &l.IsActive,
			&l.CreatedAt, &l.UpdatedAt,
		); err != nil {
			return nil, err
		}
		leads = append(leads, &l)
	}
	return leads, nil
}

func (s *CRMService) CreateLead(ctx context.Context, companyID, userID uuid.UUID, req *models.CreateCRMLeadRequest) (*models.CRMLead, error) {
	source := req.Source
	if source == "" {
		source = "direct"
	}
	stage := req.Stage
	if stage == "" {
		stage = "new"
	}
	priority := req.Priority
	if priority == "" {
		priority = "warm"
	}
	score := 50
	if req.Score != nil {
		score = *req.Score
	}
	if score < 0 {
		score = 0
	} else if score > 100 {
		score = 100
	}

	assignedTo := userID
	if req.AssignedTo != nil {
		assignedTo = *req.AssignedTo
	}

	id := uuid.New()
	var l models.CRMLead
	err := database.Pool.QueryRow(ctx, `
		INSERT INTO crm_leads (id, company_id, name, email, phone, company_name, source, stage, priority, score, estimated_value, notes, assigned_to, created_by, updated_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $14)
		RETURNING id, company_id, name, email, phone, company_name, source, stage,
		          priority, score, estimated_value, notes, assigned_to, converted_customer_id, is_active, created_at, updated_at
	`, id, companyID, req.Name, req.Email, req.Phone, req.CompanyName, source, stage, priority, score, req.EstimatedValue, req.Notes, assignedTo, userID).Scan(
		&l.ID, &l.CompanyID, &l.Name, &l.Email, &l.Phone, &l.CompanyName,
		&l.Source, &l.Stage, &l.Priority, &l.Score, &l.EstimatedValue, &l.Notes, &l.AssignedTo,
		&l.ConvertedCustomerID, &l.IsActive, &l.CreatedAt, &l.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &l, nil
}

func (s *CRMService) UpdateLead(ctx context.Context, companyID, id, userID uuid.UUID, req *models.UpdateCRMLeadRequest) (*models.CRMLead, error) {
	if req.Score != nil {
		if *req.Score < 0 {
			v := 0
			req.Score = &v
		} else if *req.Score > 100 {
			v := 100
			req.Score = &v
		}
	}

	var l models.CRMLead
	err := database.Pool.QueryRow(ctx, `
		UPDATE crm_leads
		SET
			name = COALESCE($3, name),
			email = COALESCE($4, email),
			phone = COALESCE($5, phone),
			company_name = COALESCE($6, company_name),
			source = COALESCE($7, source),
			stage = COALESCE($8, stage),
			priority = COALESCE($9, priority),
			score = COALESCE($10, score),
			estimated_value = COALESCE($11, estimated_value),
			assigned_to = COALESCE($12, assigned_to),
			notes = COALESCE($13, notes),
			updated_by = $14,
			updated_at = CURRENT_TIMESTAMP
		WHERE id = $1 AND company_id = $2 AND is_active = true
		RETURNING id, company_id, name, email, phone, company_name, source, stage,
		          priority, score, estimated_value, notes, assigned_to, converted_customer_id, is_active, created_at, updated_at
	`, id, companyID, req.Name, req.Email, req.Phone, req.CompanyName, req.Source, req.Stage, req.Priority, req.Score, req.EstimatedValue, req.AssignedTo, req.Notes, userID).Scan(
		&l.ID, &l.CompanyID, &l.Name, &l.Email, &l.Phone, &l.CompanyName,
		&l.Source, &l.Stage, &l.Priority, &l.Score, &l.EstimatedValue, &l.Notes, &l.AssignedTo,
		&l.ConvertedCustomerID, &l.IsActive, &l.CreatedAt, &l.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &l, nil
}

func (s *CRMService) ArchiveLead(ctx context.Context, companyID, id, userID uuid.UUID) error {
	res, err := database.Pool.Exec(ctx, `
		UPDATE crm_leads SET is_active = false, updated_by = $3, updated_at = CURRENT_TIMESTAMP
		WHERE id = $1 AND company_id = $2
	`, id, companyID, userID)
	if err != nil {
		return err
	}
	if res.RowsAffected() == 0 {
		return errors.New("lead not found")
	}
	return nil
}

func (s *CRMService) ConvertLeadToCustomer(ctx context.Context, companyID, leadID, userID uuid.UUID) (*models.CRMLead, error) {
	tx, err := database.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	var l models.CRMLead
	err = tx.QueryRow(ctx, `
		SELECT id, company_id, name, email, phone, company_name, source, stage,
		       priority, score, estimated_value, notes, assigned_to, converted_customer_id, is_active, created_at, updated_at
		FROM crm_leads
		WHERE id = $1 AND company_id = $2 AND is_active = true
	`, leadID, companyID).Scan(
		&l.ID, &l.CompanyID, &l.Name, &l.Email, &l.Phone, &l.CompanyName,
		&l.Source, &l.Stage, &l.Priority, &l.Score, &l.EstimatedValue, &l.Notes, &l.AssignedTo,
		&l.ConvertedCustomerID, &l.IsActive, &l.CreatedAt, &l.UpdatedAt,
	)
	if err != nil {
		return nil, errors.New("lead not found")
	}
	if l.ConvertedCustomerID != nil {
		return &l, nil
	}

	customerID := uuid.New()
	customerName := l.Name
	if l.CompanyName != nil && *l.CompanyName != "" {
		customerName = *l.CompanyName + " (" + l.Name + ")"
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO customers (id, company_id, name, phone, email, opening_balance, current_balance, notes, is_active, created_by, updated_by)
		VALUES ($1, $2, $3, $4, $5, $6, $6, $7, true, $8, $8)
	`, customerID, companyID, customerName, l.Phone, l.Email, decimal.Zero, l.Notes, userID)
	if err != nil {
		return nil, err
	}

	err = tx.QueryRow(ctx, `
		UPDATE crm_leads
		SET stage = 'won', score = 100, converted_customer_id = $3, updated_by = $4, updated_at = CURRENT_TIMESTAMP
		WHERE id = $1 AND company_id = $2
		RETURNING id, company_id, name, email, phone, company_name, source, stage,
		          priority, score, estimated_value, notes, assigned_to, converted_customer_id, is_active, created_at, updated_at
	`, leadID, companyID, customerID, userID).Scan(
		&l.ID, &l.CompanyID, &l.Name, &l.Email, &l.Phone, &l.CompanyName,
		&l.Source, &l.Stage, &l.Priority, &l.Score, &l.EstimatedValue, &l.Notes, &l.AssignedTo,
		&l.ConvertedCustomerID, &l.IsActive, &l.CreatedAt, &l.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	return &l, nil
}

func (s *CRMService) ListActivities(ctx context.Context, companyID, leadID uuid.UUID) ([]*models.CRMActivity, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT id, company_id, lead_id, activity_type, subject, notes,
		       TO_CHAR(due_date, 'YYYY-MM-DD') as due_date, completed, created_at
		FROM crm_activities
		WHERE company_id = $1 AND lead_id = $2
		ORDER BY completed ASC, created_at DESC
	`, companyID, leadID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	activities := make([]*models.CRMActivity, 0)
	for rows.Next() {
		var a models.CRMActivity
		if err := rows.Scan(&a.ID, &a.CompanyID, &a.LeadID, &a.ActivityType, &a.Subject, &a.Notes, &a.DueDate, &a.Completed, &a.CreatedAt); err != nil {
			return nil, err
		}
		activities = append(activities, &a)
	}
	return activities, nil
}

func (s *CRMService) CreateActivity(ctx context.Context, companyID, userID uuid.UUID, req *models.CreateCRMActivityRequest) (*models.CRMActivity, error) {
	actType := req.ActivityType
	if actType == "" {
		actType = "note"
	}

	var dueDate *time.Time
	if req.DueDate != nil && *req.DueDate != "" {
		if parsed, err := time.Parse("2006-01-02", *req.DueDate); err == nil {
			dueDate = &parsed
		}
	}

	id := uuid.New()
	var a models.CRMActivity
	err := database.Pool.QueryRow(ctx, `
		INSERT INTO crm_activities (id, company_id, lead_id, activity_type, subject, notes, due_date, completed, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, false, $8)
		RETURNING id, company_id, lead_id, activity_type, subject, notes,
		          TO_CHAR(due_date, 'YYYY-MM-DD') as due_date, completed, created_at
	`, id, companyID, req.LeadID, actType, req.Subject, req.Notes, dueDate, userID).Scan(
		&a.ID, &a.CompanyID, &a.LeadID, &a.ActivityType, &a.Subject, &a.Notes, &a.DueDate, &a.Completed, &a.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &a, nil
}

func (s *CRMService) ToggleActivity(ctx context.Context, companyID, id uuid.UUID) (*models.CRMActivity, error) {
	var a models.CRMActivity
	err := database.Pool.QueryRow(ctx, `
		UPDATE crm_activities
		SET completed = NOT completed
		WHERE id = $1 AND company_id = $2
		RETURNING id, company_id, lead_id, activity_type, subject, notes,
		          TO_CHAR(due_date, 'YYYY-MM-DD') as due_date, completed, created_at
	`, id, companyID).Scan(
		&a.ID, &a.CompanyID, &a.LeadID, &a.ActivityType, &a.Subject, &a.Notes, &a.DueDate, &a.Completed, &a.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &a, nil
}

func (s *CRMService) ListQuotes(ctx context.Context, companyID uuid.UUID) ([]*models.CRMQuote, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT q.id, q.company_id, q.lead_id, l.name, q.quote_number, q.title, q.amount,
		       TO_CHAR(q.valid_until, 'YYYY-MM-DD') as valid_until, q.status, q.notes, q.created_at
		FROM crm_quotes q
		JOIN crm_leads l ON l.id = q.lead_id
		WHERE q.company_id = $1
		ORDER BY q.created_at DESC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	quotes := make([]*models.CRMQuote, 0)
	for rows.Next() {
		var q models.CRMQuote
		if err := rows.Scan(&q.ID, &q.CompanyID, &q.LeadID, &q.LeadName, &q.QuoteNumber, &q.Title, &q.Amount, &q.ValidUntil, &q.Status, &q.Notes, &q.CreatedAt); err != nil {
			return nil, err
		}
		quotes = append(quotes, &q)
	}
	return quotes, nil
}

func (s *CRMService) CreateQuote(ctx context.Context, companyID, userID uuid.UUID, req *models.CreateCRMQuoteRequest) (*models.CRMQuote, error) {
	var validUntil *time.Time
	if req.ValidUntil != nil && *req.ValidUntil != "" {
		if parsed, err := time.Parse("2006-01-02", *req.ValidUntil); err == nil {
			validUntil = &parsed
		}
	}

	var count int64
	_ = database.Pool.QueryRow(ctx, `SELECT COUNT(*) FROM crm_quotes WHERE company_id = $1`, companyID).Scan(&count)
	quoteNumber := fmt.Sprintf("QT-%04d", count+1)

	id := uuid.New()
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO crm_quotes (id, company_id, lead_id, quote_number, title, amount, valid_until, status, notes, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft', $8, $9)
	`, id, companyID, req.LeadID, quoteNumber, req.Title, req.Amount, validUntil, req.Notes, userID)
	if err != nil {
		return nil, err
	}

	var q models.CRMQuote
	err = database.Pool.QueryRow(ctx, `
		SELECT q.id, q.company_id, q.lead_id, l.name, q.quote_number, q.title, q.amount,
		       TO_CHAR(q.valid_until, 'YYYY-MM-DD') as valid_until, q.status, q.notes, q.created_at
		FROM crm_quotes q
		JOIN crm_leads l ON l.id = q.lead_id
		WHERE q.id = $1
	`, id).Scan(&q.ID, &q.CompanyID, &q.LeadID, &q.LeadName, &q.QuoteNumber, &q.Title, &q.Amount, &q.ValidUntil, &q.Status, &q.Notes, &q.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &q, nil
}

func (s *CRMService) UpdateQuoteStatus(ctx context.Context, companyID, id uuid.UUID, status string) error {
	res, err := database.Pool.Exec(ctx, `
		UPDATE crm_quotes SET status = $3 WHERE id = $1 AND company_id = $2
	`, id, companyID, status)
	if err != nil {
		return err
	}
	if res.RowsAffected() == 0 {
		return errors.New("quote not found")
	}
	return nil
}

func (s *CRMService) ListApprovals(ctx context.Context, companyID uuid.UUID) ([]*models.CRMApproval, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT a.id, a.company_id, a.lead_id, l.name, a.quote_id, a.request_type, a.title, a.amount, a.reason, a.status, a.created_at
		FROM crm_approvals a
		LEFT JOIN crm_leads l ON l.id = a.lead_id
		WHERE a.company_id = $1
		ORDER BY CASE WHEN a.status = 'pending' THEN 0 ELSE 1 END, a.created_at DESC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := make([]*models.CRMApproval, 0)
	for rows.Next() {
		var a models.CRMApproval
		if err := rows.Scan(&a.ID, &a.CompanyID, &a.LeadID, &a.LeadName, &a.QuoteID, &a.RequestType, &a.Title, &a.Amount, &a.Reason, &a.Status, &a.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, &a)
	}
	return list, nil
}

func (s *CRMService) CreateApproval(ctx context.Context, companyID, userID uuid.UUID, req *models.CreateCRMApprovalRequest) (*models.CRMApproval, error) {
	reqType := req.RequestType
	if reqType == "" {
		reqType = "quote"
	}

	id := uuid.New()
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO crm_approvals (id, company_id, lead_id, quote_id, request_type, title, amount, reason, status, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9)
	`, id, companyID, req.LeadID, req.QuoteID, reqType, req.Title, req.Amount, req.Reason, userID)
	if err != nil {
		return nil, err
	}

	var a models.CRMApproval
	err = database.Pool.QueryRow(ctx, `
		SELECT a.id, a.company_id, a.lead_id, l.name, a.quote_id, a.request_type, a.title, a.amount, a.reason, a.status, a.created_at
		FROM crm_approvals a
		LEFT JOIN crm_leads l ON l.id = a.lead_id
		WHERE a.id = $1
	`, id).Scan(&a.ID, &a.CompanyID, &a.LeadID, &a.LeadName, &a.QuoteID, &a.RequestType, &a.Title, &a.Amount, &a.Reason, &a.Status, &a.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &a, nil
}

func (s *CRMService) UpdateApprovalStatus(ctx context.Context, companyID, id, reviewerID uuid.UUID, status string) error {
	if status != "approved" && status != "rejected" {
		return errors.New("status must be approved or rejected")
	}
	res, err := database.Pool.Exec(ctx, `
		UPDATE crm_approvals
		SET status = $3, reviewed_by = $4, reviewed_at = CURRENT_TIMESTAMP
		WHERE id = $1 AND company_id = $2
	`, id, companyID, status, reviewerID)
	if err != nil {
		return err
	}
	if res.RowsAffected() == 0 {
		return errors.New("approval not found")
	}
	return nil
}

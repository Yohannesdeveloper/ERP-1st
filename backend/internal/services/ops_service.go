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

type OpsService struct{}

func NewOpsService() *OpsService {
	return &OpsService{}
}

// --- Departments ---

func (s *OpsService) ListDepartments(ctx context.Context, companyID uuid.UUID) ([]*models.Department, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT id, company_id, name, code, manager_name, description, is_active, created_at
		FROM org_departments
		WHERE company_id = $1
		ORDER BY is_active DESC, name ASC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := make([]*models.Department, 0)
	for rows.Next() {
		var d models.Department
		if err := rows.Scan(&d.ID, &d.CompanyID, &d.Name, &d.Code, &d.ManagerName, &d.Description, &d.IsActive, &d.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, &d)
	}
	return list, nil
}

func (s *OpsService) CreateDepartment(ctx context.Context, companyID uuid.UUID, name string, code, managerName, description *string) (*models.Department, error) {
	id := uuid.New()
	var d models.Department
	err := database.Pool.QueryRow(ctx, `
		INSERT INTO org_departments (id, company_id, name, code, manager_name, description, is_active)
		VALUES ($1, $2, $3, $4, $5, $6, true)
		RETURNING id, company_id, name, code, manager_name, description, is_active, created_at
	`, id, companyID, name, code, managerName, description).Scan(
		&d.ID, &d.CompanyID, &d.Name, &d.Code, &d.ManagerName, &d.Description, &d.IsActive, &d.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &d, nil
}

func (s *OpsService) UpdateDepartment(ctx context.Context, companyID, id uuid.UUID, name string, code, managerName, description *string, isActive bool) (*models.Department, error) {
	var d models.Department
	err := database.Pool.QueryRow(ctx, `
		UPDATE org_departments
		SET name = $3, code = $4, manager_name = $5, description = $6, is_active = $7, updated_at = CURRENT_TIMESTAMP
		WHERE id = $1 AND company_id = $2
		RETURNING id, company_id, name, code, manager_name, description, is_active, created_at
	`, id, companyID, name, code, managerName, description, isActive).Scan(
		&d.ID, &d.CompanyID, &d.Name, &d.Code, &d.ManagerName, &d.Description, &d.IsActive, &d.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &d, nil
}

func (s *OpsService) DeleteDepartment(ctx context.Context, companyID, id uuid.UUID) error {
	_, err := database.Pool.Exec(ctx, `DELETE FROM org_departments WHERE id = $1 AND company_id = $2`, id, companyID)
	return err
}

// --- Teams ---

func (s *OpsService) ListTeams(ctx context.Context, companyID uuid.UUID) ([]*models.Team, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT t.id, t.company_id, t.department_id, d.name, t.name, t.code, t.lead_name, t.description, t.is_active, t.created_at
		FROM org_teams t
		LEFT JOIN org_departments d ON d.id = t.department_id
		WHERE t.company_id = $1
		ORDER BY t.is_active DESC, t.name ASC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := make([]*models.Team, 0)
	for rows.Next() {
		var t models.Team
		if err := rows.Scan(&t.ID, &t.CompanyID, &t.DepartmentID, &t.DepartmentName, &t.Name, &t.Code, &t.LeadName, &t.Description, &t.IsActive, &t.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, &t)
	}
	return list, nil
}

func (s *OpsService) CreateTeam(ctx context.Context, companyID uuid.UUID, departmentID *uuid.UUID, name string, code, leadName, description *string) (*models.Team, error) {
	id := uuid.New()
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO org_teams (id, company_id, department_id, name, code, lead_name, description, is_active)
		VALUES ($1, $2, $3, $4, $5, $6, $7, true)
	`, id, companyID, departmentID, name, code, leadName, description)
	if err != nil {
		return nil, err
	}
	var t models.Team
	err = database.Pool.QueryRow(ctx, `
		SELECT t.id, t.company_id, t.department_id, d.name, t.name, t.code, t.lead_name, t.description, t.is_active, t.created_at
		FROM org_teams t
		LEFT JOIN org_departments d ON d.id = t.department_id
		WHERE t.id = $1
	`, id).Scan(&t.ID, &t.CompanyID, &t.DepartmentID, &t.DepartmentName, &t.Name, &t.Code, &t.LeadName, &t.Description, &t.IsActive, &t.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func (s *OpsService) UpdateTeam(ctx context.Context, companyID, id uuid.UUID, departmentID *uuid.UUID, name string, code, leadName, description *string, isActive bool) (*models.Team, error) {
	_, err := database.Pool.Exec(ctx, `
		UPDATE org_teams
		SET department_id = $3, name = $4, code = $5, lead_name = $6, description = $7, is_active = $8, updated_at = CURRENT_TIMESTAMP
		WHERE id = $1 AND company_id = $2
	`, id, companyID, departmentID, name, code, leadName, description, isActive)
	if err != nil {
		return nil, err
	}
	var t models.Team
	err = database.Pool.QueryRow(ctx, `
		SELECT t.id, t.company_id, t.department_id, d.name, t.name, t.code, t.lead_name, t.description, t.is_active, t.created_at
		FROM org_teams t
		LEFT JOIN org_departments d ON d.id = t.department_id
		WHERE t.id = $1
	`, id).Scan(&t.ID, &t.CompanyID, &t.DepartmentID, &t.DepartmentName, &t.Name, &t.Code, &t.LeadName, &t.Description, &t.IsActive, &t.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func (s *OpsService) DeleteTeam(ctx context.Context, companyID, id uuid.UUID) error {
	_, err := database.Pool.Exec(ctx, `DELETE FROM org_teams WHERE id = $1 AND company_id = $2`, id, companyID)
	return err
}

// --- TaskHive ---

func (s *OpsService) ListTasks(ctx context.Context, companyID uuid.UUID) ([]*models.OrgTask, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT tk.id, tk.company_id, tk.team_id, tm.name, tk.assigned_to,
		       CASE WHEN u.id IS NOT NULL THEN COALESCE(NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''), u.username) ELSE NULL END,
		       tk.title, tk.description, tk.priority, tk.status,
		       TO_CHAR(tk.due_date, 'YYYY-MM-DD'), tk.created_at
		FROM org_tasks tk
		LEFT JOIN org_teams tm ON tm.id = tk.team_id
		LEFT JOIN users u ON u.id = tk.assigned_to
		WHERE tk.company_id = $1
		ORDER BY tk.created_at DESC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := make([]*models.OrgTask, 0)
	for rows.Next() {
		var t models.OrgTask
		if err := rows.Scan(&t.ID, &t.CompanyID, &t.TeamID, &t.TeamName, &t.AssignedTo, &t.AssignedName, &t.Title, &t.Description, &t.Priority, &t.Status, &t.DueDate, &t.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, &t)
	}
	return list, nil
}

func (s *OpsService) CreateTask(ctx context.Context, companyID, userID uuid.UUID, teamID, assignedTo *uuid.UUID, title string, description *string, priority, status string, dueDate *string) (*models.OrgTask, error) {
	if priority == "" {
		priority = "medium"
	}
	if status == "" {
		status = "todo"
	}
	var parsedDue *time.Time
	if dueDate != nil && *dueDate != "" {
		if d, err := time.Parse("2006-01-02", *dueDate); err == nil {
			parsedDue = &d
		}
	}

	id := uuid.New()
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO org_tasks (id, company_id, team_id, assigned_to, title, description, priority, status, due_date, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
	`, id, companyID, teamID, assignedTo, title, description, priority, status, parsedDue, userID)
	if err != nil {
		return nil, err
	}

	var t models.OrgTask
	err = database.Pool.QueryRow(ctx, `
		SELECT tk.id, tk.company_id, tk.team_id, tm.name, tk.assigned_to,
		       CASE WHEN u.id IS NOT NULL THEN COALESCE(NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''), u.username) ELSE NULL END,
		       tk.title, tk.description, tk.priority, tk.status,
		       TO_CHAR(tk.due_date, 'YYYY-MM-DD'), tk.created_at
		FROM org_tasks tk
		LEFT JOIN org_teams tm ON tm.id = tk.team_id
		LEFT JOIN users u ON u.id = tk.assigned_to
		WHERE tk.id = $1
	`, id).Scan(&t.ID, &t.CompanyID, &t.TeamID, &t.TeamName, &t.AssignedTo, &t.AssignedName, &t.Title, &t.Description, &t.Priority, &t.Status, &t.DueDate, &t.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func (s *OpsService) UpdateTaskStatus(ctx context.Context, companyID, id uuid.UUID, status string) error {
	_, err := database.Pool.Exec(ctx, `
		UPDATE org_tasks SET status = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND company_id = $2
	`, id, companyID, status)
	return err
}

func (s *OpsService) DeleteTask(ctx context.Context, companyID, id uuid.UUID) error {
	_, err := database.Pool.Exec(ctx, `DELETE FROM org_tasks WHERE id = $1 AND company_id = $2`, id, companyID)
	return err
}

// --- KPIs ---

func (s *OpsService) ListKPIs(ctx context.Context, companyID uuid.UUID) ([]*models.OrgKPI, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT k.id, k.company_id, k.department_id, d.name, k.title, k.metric_unit, k.target_value, k.current_value, k.period, k.owner_name, k.status, k.created_at
		FROM org_kpis k
		LEFT JOIN org_departments d ON d.id = k.department_id
		WHERE k.company_id = $1
		ORDER BY k.created_at DESC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := make([]*models.OrgKPI, 0)
	for rows.Next() {
		var k models.OrgKPI
		if err := rows.Scan(&k.ID, &k.CompanyID, &k.DepartmentID, &k.DepartmentName, &k.Title, &k.MetricUnit, &k.TargetValue, &k.CurrentValue, &k.Period, &k.OwnerName, &k.Status, &k.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, &k)
	}
	return list, nil
}

func (s *OpsService) CreateKPI(ctx context.Context, companyID uuid.UUID, departmentID *uuid.UUID, title, metricUnit string, targetValue, currentValue decimal.Decimal, period string, ownerName *string, status string) (*models.OrgKPI, error) {
	if metricUnit == "" {
		metricUnit = "%"
	}
	if period == "" {
		period = "monthly"
	}
	if status == "" {
		status = "on_track"
	}
	id := uuid.New()
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO org_kpis (id, company_id, department_id, title, metric_unit, target_value, current_value, period, owner_name, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
	`, id, companyID, departmentID, title, metricUnit, targetValue, currentValue, period, ownerName, status)
	if err != nil {
		return nil, err
	}

	var k models.OrgKPI
	err = database.Pool.QueryRow(ctx, `
		SELECT k.id, k.company_id, k.department_id, d.name, k.title, k.metric_unit, k.target_value, k.current_value, k.period, k.owner_name, k.status, k.created_at
		FROM org_kpis k
		LEFT JOIN org_departments d ON d.id = k.department_id
		WHERE k.id = $1
	`, id).Scan(&k.ID, &k.CompanyID, &k.DepartmentID, &k.DepartmentName, &k.Title, &k.MetricUnit, &k.TargetValue, &k.CurrentValue, &k.Period, &k.OwnerName, &k.Status, &k.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &k, nil
}

func (s *OpsService) UpdateKPIProgress(ctx context.Context, companyID, id uuid.UUID, currentValue decimal.Decimal, status string) error {
	_, err := database.Pool.Exec(ctx, `
		UPDATE org_kpis SET current_value = $3, status = $4, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND company_id = $2
	`, id, companyID, currentValue, status)
	return err
}

func (s *OpsService) DeleteKPI(ctx context.Context, companyID, id uuid.UUID) error {
	_, err := database.Pool.Exec(ctx, `DELETE FROM org_kpis WHERE id = $1 AND company_id = $2`, id, companyID)
	return err
}

// --- Feedback ---

func (s *OpsService) ListFeedback(ctx context.Context, companyID uuid.UUID) ([]*models.OrgFeedback, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT f.id, f.company_id, f.category, f.subject, f.message, f.rating, f.status,
		       CASE WHEN u.id IS NOT NULL THEN COALESCE(NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''), u.username) ELSE NULL END,
		       f.created_at
		FROM org_feedback f
		LEFT JOIN users u ON u.id = f.submitted_by
		WHERE f.company_id = $1
		ORDER BY f.created_at DESC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := make([]*models.OrgFeedback, 0)
	for rows.Next() {
		var f models.OrgFeedback
		if err := rows.Scan(&f.ID, &f.CompanyID, &f.Category, &f.Subject, &f.Message, &f.Rating, &f.Status, &f.SubmittedName, &f.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, &f)
	}
	return list, nil
}

func (s *OpsService) CreateFeedback(ctx context.Context, companyID, userID uuid.UUID, category, subject, message string, rating int) (*models.OrgFeedback, error) {
	if category == "" {
		category = "general"
	}
	if rating < 1 || rating > 5 {
		rating = 5
	}
	id := uuid.New()
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO org_feedback (id, company_id, category, subject, message, rating, status, submitted_by)
		VALUES ($1, $2, $3, $4, $5, $6, 'open', $7)
	`, id, companyID, category, subject, message, rating, userID)
	if err != nil {
		return nil, err
	}

	var f models.OrgFeedback
	err = database.Pool.QueryRow(ctx, `
		SELECT f.id, f.company_id, f.category, f.subject, f.message, f.rating, f.status,
		       CASE WHEN u.id IS NOT NULL THEN COALESCE(NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''), u.username) ELSE NULL END,
		       f.created_at
		FROM org_feedback f
		LEFT JOIN users u ON u.id = f.submitted_by
		WHERE f.id = $1
	`, id).Scan(&f.ID, &f.CompanyID, &f.Category, &f.Subject, &f.Message, &f.Rating, &f.Status, &f.SubmittedName, &f.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &f, nil
}

func (s *OpsService) UpdateFeedbackStatus(ctx context.Context, companyID, id uuid.UUID, status string) error {
	_, err := database.Pool.Exec(ctx, `UPDATE org_feedback SET status = $3 WHERE id = $1 AND company_id = $2`, id, companyID, status)
	return err
}

func (s *OpsService) DeleteFeedback(ctx context.Context, companyID, id uuid.UUID) error {
	_, err := database.Pool.Exec(ctx, `DELETE FROM org_feedback WHERE id = $1 AND company_id = $2`, id, companyID)
	return err
}

// --- Flags ---

func (s *OpsService) ListFlags(ctx context.Context, companyID uuid.UUID) ([]*models.OrgFlag, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT id, company_id, title, severity, module, description, status, created_at
		FROM org_flags
		WHERE company_id = $1
		ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END, created_at DESC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := make([]*models.OrgFlag, 0)
	for rows.Next() {
		var f models.OrgFlag
		if err := rows.Scan(&f.ID, &f.CompanyID, &f.Title, &f.Severity, &f.Module, &f.Description, &f.Status, &f.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, &f)
	}
	return list, nil
}

func (s *OpsService) CreateFlag(ctx context.Context, companyID, userID uuid.UUID, title, severity, module string, description *string) (*models.OrgFlag, error) {
	if severity == "" {
		severity = "medium"
	}
	if module == "" {
		module = "operations"
	}
	id := uuid.New()
	var f models.OrgFlag
	err := database.Pool.QueryRow(ctx, `
		INSERT INTO org_flags (id, company_id, title, severity, module, description, status, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, 'open', $7)
		RETURNING id, company_id, title, severity, module, description, status, created_at
	`, id, companyID, title, severity, module, description, userID).Scan(
		&f.ID, &f.CompanyID, &f.Title, &f.Severity, &f.Module, &f.Description, &f.Status, &f.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &f, nil
}

func (s *OpsService) UpdateFlagStatus(ctx context.Context, companyID, id uuid.UUID, status string) error {
	_, err := database.Pool.Exec(ctx, `
		UPDATE org_flags SET status = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND company_id = $2
	`, id, companyID, status)
	return err
}

func (s *OpsService) DeleteFlag(ctx context.Context, companyID, id uuid.UUID) error {
	_, err := database.Pool.Exec(ctx, `DELETE FROM org_flags WHERE id = $1 AND company_id = $2`, id, companyID)
	return err
}

// --- Companies ---

func (s *OpsService) ListCompanies(ctx context.Context) ([]*models.CompanyRecord, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT id, name, email, phone, default_currency, invoice_prefix, created_at
		FROM companies
		ORDER BY created_at ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := make([]*models.CompanyRecord, 0)
	for rows.Next() {
		var c models.CompanyRecord
		if err := rows.Scan(&c.ID, &c.Name, &c.Email, &c.Phone, &c.DefaultCurrency, &c.InvoicePrefix, &c.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, &c)
	}
	return list, nil
}

func (s *OpsService) CreateCompany(ctx context.Context, name string, email, phone *string, currency, prefix string) (*models.CompanyRecord, error) {
	if currency == "" {
		currency = "ETB"
	}
	if prefix == "" {
		prefix = "INV"
	}
	id := uuid.New()
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO companies (id, name, email, phone, default_currency, default_tax_rate, invoice_prefix, date_format, timezone, language)
		VALUES ($1, $2, $3, $4, $5, 0.00, $6, 'DD/MM/YYYY', 'Africa/Addis_Ababa', 'en')
		RETURNING id, name, email, phone, default_currency, invoice_prefix, created_at
	`, id, name, email, phone, currency, prefix)
	if err != nil {
		return nil, err
	}
	return &models.CompanyRecord{
		ID: id, Name: name, Email: email, Phone: phone, DefaultCurrency: currency, InvoicePrefix: prefix, CreatedAt: time.Now(),
	}, nil
}

func (s *OpsService) SwitchUserCompany(ctx context.Context, userID, targetCompanyID uuid.UUID) error {
	var exists bool
	if err := database.Pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM companies WHERE id = $1)`, targetCompanyID).Scan(&exists); err != nil || !exists {
		return errors.New("company not found")
	}
	_, err := database.Pool.Exec(ctx, `UPDATE users SET company_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`, targetCompanyID, userID)
	return err
}

// --- Audit Trail ---

func (s *OpsService) ListAuditTrail(ctx context.Context, companyID uuid.UUID, limit int) ([]*models.AuditEntry, error) {
	if limit <= 0 || limit > 200 {
		limit = 100
	}
	rows, err := database.Pool.Query(ctx, `
		SELECT id, module, action, summary, actor_name, created_at FROM (
			SELECT s.id, 'sales' as module, s.status as action,
			       'Sales invoice ' || s.invoice_number || ' (' || s.grand_total || ')' as summary,
			       COALESCE(u.username, 'system') as actor_name, s.created_at
			FROM sales_invoices s
			LEFT JOIN users u ON u.id = s.created_by
			WHERE s.company_id = $1
			UNION ALL
			SELECT p.id, 'purchases' as module, p.status as action,
			       'Purchase invoice ' || p.invoice_number || ' (' || p.grand_total || ')' as summary,
			       COALESCE(u.username, 'system') as actor_name, p.created_at
			FROM purchase_invoices p
			LEFT JOIN users u ON u.id = p.created_by
			WHERE p.company_id = $1
			UNION ALL
			SELECT e.id, 'expenses' as module, 'recorded' as action,
			       'Expense ' || e.expense_number || ' (' || e.amount || ')' as summary,
			       COALESCE(u.username, 'system') as actor_name, e.created_at
			FROM expenses e
			LEFT JOIN users u ON u.id = e.created_by
			WHERE e.company_id = $1
			UNION ALL
			SELECT l.id, 'crm' as module, l.stage as action,
			       'Lead ' || l.name || ' (' || l.estimated_value || ')' as summary,
			       COALESCE(u.username, 'system') as actor_name, l.created_at
			FROM crm_leads l
			LEFT JOIN users u ON u.id = l.created_by
			WHERE l.company_id = $1 AND l.is_active = true
			UNION ALL
			SELECT tk.id, 'tasks' as module, tk.status as action,
			       'Task ' || tk.title as summary,
			       COALESCE(u.username, 'system') as actor_name, tk.created_at
			FROM org_tasks tk
			LEFT JOIN users u ON u.id = tk.created_by
			WHERE tk.company_id = $1
			UNION ALL
			SELECT fl.id, 'flags' as module, fl.status as action,
			       'Flag [' || fl.severity || '] ' || fl.title as summary,
			       COALESCE(u.username, 'system') as actor_name, fl.created_at
			FROM org_flags fl
			LEFT JOIN users u ON u.id = fl.created_by
			WHERE fl.company_id = $1
		) combined
		ORDER BY created_at DESC
		LIMIT $2
	`, companyID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := make([]*models.AuditEntry, 0)
	for rows.Next() {
		var a models.AuditEntry
		if err := rows.Scan(&a.ID, &a.Module, &a.Action, &a.Summary, &a.ActorName, &a.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, &a)
	}
	return list, nil
}

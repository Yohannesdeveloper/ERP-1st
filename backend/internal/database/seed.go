package database

import (
	"context"
	"log"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"golang.org/x/crypto/bcrypt"
)

type seedUserSpec struct {
	Username  string
	Email     string
	Password  string
	FirstName string
	LastName  string
	RoleName  string
}

// SeedDefaults ensures all built-in roles, HR_MANAGER permissions, a default company,
// and default role-based user accounts exist. It is safe to run on every startup.
func SeedDefaults(ctx context.Context) error {
	if Pool == nil {
		return nil
	}

	tx, err := Pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	// Ensure HR_MANAGER role exists alongside the initial 4 roles
	_, err = tx.Exec(ctx, `
		INSERT INTO roles (id, name, description) VALUES
		('00000000-0000-0000-0000-000000000001', 'ADMIN', 'Full system access'),
		('00000000-0000-0000-0000-000000000002', 'MANAGER', 'Manage products, sales, purchases, expenses, view reports'),
		('00000000-0000-0000-0000-000000000003', 'CASHIER', 'Create sales, receive payments, print receipts'),
		('00000000-0000-0000-0000-000000000004', 'STOREKEEPER', 'Manage inventory, receive purchases, view stock movements'),
		('00000000-0000-0000-0000-000000000005', 'HR_MANAGER', 'Manage HR employees, attendance, and leave requests'),
		('00000000-0000-0000-0000-000000000006', 'CRM_MANAGER', 'Manage CRM leads, pipeline stages, and customer follow-ups')
		ON CONFLICT (name) DO NOTHING
	`)
	if err != nil {
		return err
	}

	// Ensure CRM tables exist so CRM works without requiring manual migration runs
	_, err = tx.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS crm_leads (
			id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
			company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
			name VARCHAR(150) NOT NULL,
			email VARCHAR(255),
			phone VARCHAR(50),
			company_name VARCHAR(150),
			source VARCHAR(50) NOT NULL DEFAULT 'direct',
			stage VARCHAR(30) NOT NULL DEFAULT 'new',
			estimated_value DECIMAL(15,2) NOT NULL DEFAULT 0,
			notes TEXT,
			assigned_to UUID REFERENCES users(id),
			converted_customer_id UUID REFERENCES customers(id),
			is_active BOOLEAN NOT NULL DEFAULT true,
			created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
			created_by UUID REFERENCES users(id),
			updated_by UUID REFERENCES users(id)
		);

		CREATE TABLE IF NOT EXISTS crm_activities (
			id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
			company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
			lead_id UUID NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE,
			activity_type VARCHAR(30) NOT NULL DEFAULT 'note',
			subject VARCHAR(200) NOT NULL,
			notes TEXT,
			due_date DATE,
			completed BOOLEAN NOT NULL DEFAULT false,
			created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
			created_by UUID REFERENCES users(id)
		);

		CREATE INDEX IF NOT EXISTS idx_crm_leads_company_stage ON crm_leads(company_id, stage);
		CREATE INDEX IF NOT EXISTS idx_crm_activities_lead ON crm_activities(lead_id, created_at DESC);

		ALTER TABLE crm_leads
			ADD COLUMN IF NOT EXISTS priority VARCHAR(20) NOT NULL DEFAULT 'warm',
			ADD COLUMN IF NOT EXISTS score INT NOT NULL DEFAULT 50;

		CREATE TABLE IF NOT EXISTS crm_quotes (
			id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
			company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
			lead_id UUID NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE,
			quote_number VARCHAR(50) NOT NULL,
			title VARCHAR(200) NOT NULL,
			amount DECIMAL(15,2) NOT NULL DEFAULT 0,
			valid_until DATE,
			status VARCHAR(30) NOT NULL DEFAULT 'draft',
			notes TEXT,
			created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
			created_by UUID REFERENCES users(id)
		);

		CREATE TABLE IF NOT EXISTS crm_approvals (
			id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
			company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
			lead_id UUID REFERENCES crm_leads(id) ON DELETE SET NULL,
			quote_id UUID REFERENCES crm_quotes(id) ON DELETE SET NULL,
			request_type VARCHAR(40) NOT NULL DEFAULT 'quote',
			title VARCHAR(200) NOT NULL,
			amount DECIMAL(15,2) NOT NULL DEFAULT 0,
			reason TEXT,
			status VARCHAR(30) NOT NULL DEFAULT 'pending',
			reviewed_by UUID REFERENCES users(id),
			reviewed_at TIMESTAMP WITH TIME ZONE,
			created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
			created_by UUID REFERENCES users(id)
		);

		CREATE INDEX IF NOT EXISTS idx_crm_quotes_company ON crm_quotes(company_id, created_at DESC);
		CREATE INDEX IF NOT EXISTS idx_crm_approvals_company_status ON crm_approvals(company_id, status);

		CREATE TABLE IF NOT EXISTS org_departments (
			id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
			company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
			name VARCHAR(150) NOT NULL,
			code VARCHAR(40),
			manager_name VARCHAR(150),
			description TEXT,
			is_active BOOLEAN NOT NULL DEFAULT true,
			created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
		);

		CREATE TABLE IF NOT EXISTS org_teams (
			id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
			company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
			department_id UUID REFERENCES org_departments(id) ON DELETE SET NULL,
			name VARCHAR(150) NOT NULL,
			code VARCHAR(40),
			lead_name VARCHAR(150),
			description TEXT,
			is_active BOOLEAN NOT NULL DEFAULT true,
			created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
		);

		CREATE TABLE IF NOT EXISTS org_tasks (
			id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
			company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
			team_id UUID REFERENCES org_teams(id) ON DELETE SET NULL,
			assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
			title VARCHAR(200) NOT NULL,
			description TEXT,
			priority VARCHAR(20) NOT NULL DEFAULT 'medium',
			status VARCHAR(30) NOT NULL DEFAULT 'todo',
			due_date DATE,
			created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
			created_by UUID REFERENCES users(id)
		);

		CREATE TABLE IF NOT EXISTS org_kpis (
			id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
			company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
			department_id UUID REFERENCES org_departments(id) ON DELETE SET NULL,
			title VARCHAR(200) NOT NULL,
			metric_unit VARCHAR(40) NOT NULL DEFAULT '%',
			target_value DECIMAL(15,2) NOT NULL DEFAULT 100,
			current_value DECIMAL(15,2) NOT NULL DEFAULT 0,
			period VARCHAR(30) NOT NULL DEFAULT 'monthly',
			owner_name VARCHAR(150),
			status VARCHAR(30) NOT NULL DEFAULT 'on_track',
			created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
		);

		CREATE TABLE IF NOT EXISTS org_feedback (
			id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
			company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
			category VARCHAR(40) NOT NULL DEFAULT 'general',
			subject VARCHAR(200) NOT NULL,
			message TEXT NOT NULL,
			rating INT NOT NULL DEFAULT 5,
			status VARCHAR(30) NOT NULL DEFAULT 'open',
			submitted_by UUID REFERENCES users(id) ON DELETE SET NULL,
			created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
		);

		CREATE TABLE IF NOT EXISTS org_flags (
			id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
			company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
			title VARCHAR(200) NOT NULL,
			severity VARCHAR(20) NOT NULL DEFAULT 'medium',
			module VARCHAR(60) NOT NULL DEFAULT 'operations',
			description TEXT,
			status VARCHAR(30) NOT NULL DEFAULT 'open',
			created_by UUID REFERENCES users(id) ON DELETE SET NULL,
			created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
		);

		INSERT INTO permissions (id, name, description, module) VALUES
		('00000000-0000-0000-0000-000000001500', 'crm.view', 'View CRM leads and activities', 'crm'),
		('00000000-0000-0000-0000-000000001501', 'crm.create', 'Create CRM leads and activities', 'crm'),
		('00000000-0000-0000-0000-000000001502', 'crm.edit', 'Update CRM leads, stages, and activities', 'crm'),
		('00000000-0000-0000-0000-000000001503', 'crm.delete', 'Archive CRM leads', 'crm')
		ON CONFLICT (id) DO NOTHING;
	`)
	if err != nil {
		return err
	}

	// Ensure HR_MANAGER & CRM permissions are granted
	_, err = tx.Exec(ctx, `
		INSERT INTO role_permissions (role_id, permission_id)
		SELECT r.id, p.id
		FROM roles r
		JOIN permissions p ON p.name IN ('dashboard.view', 'hr.view', 'hr.create', 'hr.edit', 'hr.delete')
		WHERE r.name = 'HR_MANAGER'
		ON CONFLICT DO NOTHING;

		INSERT INTO role_permissions (role_id, permission_id)
		SELECT r.id, p.id
		FROM roles r
		JOIN permissions p ON p.name IN ('crm.view', 'crm.create', 'crm.edit', 'crm.delete')
		WHERE r.name = 'ADMIN'
		ON CONFLICT DO NOTHING;

		INSERT INTO role_permissions (role_id, permission_id)
		SELECT r.id, p.id
		FROM roles r
		JOIN permissions p ON p.name IN ('crm.view', 'crm.create', 'crm.edit')
		WHERE r.name = 'MANAGER'
		ON CONFLICT DO NOTHING;

		INSERT INTO role_permissions (role_id, permission_id)
		SELECT r.id, p.id
		FROM roles r
		JOIN permissions p ON p.name IN ('dashboard.view', 'crm.view', 'crm.create', 'crm.edit', 'crm.delete', 'customers.view', 'customers.create')
		WHERE r.name = 'CRM_MANAGER'
		ON CONFLICT DO NOTHING;
	`)
	if err != nil {
		return err
	}

	// Use existing company if present, otherwise create a default company
	var companyID uuid.UUID
	err = tx.QueryRow(ctx, `SELECT id FROM companies ORDER BY created_at ASC LIMIT 1`).Scan(&companyID)
	if err == pgx.ErrNoRows {
		companyID = uuid.New()
		_, err = tx.Exec(ctx, `
			INSERT INTO companies (id, name, default_currency, default_tax_rate, invoice_prefix, date_format, timezone, language)
			VALUES ($1, 'Ledger Demo Company', 'ETB', 0.00, 'INV', 'DD/MM/YYYY', 'Africa/Addis_Ababa', 'en')
		`, companyID)
		if err != nil {
			return err
		}

		expenseCategories := []string{"Rent", "Salary", "Electricity", "Water", "Internet", "Transportation", "Maintenance", "Office supplies", "Other"}
		for _, cat := range expenseCategories {
			if _, err = tx.Exec(ctx, `
				INSERT INTO expense_categories (id, company_id, name, is_active)
				VALUES ($1, $2, $3, true)
			`, uuid.New(), companyID, cat); err != nil {
				return err
			}
		}

		units := []struct{ name, abbr string }{
			{"Piece", "PCS"},
			{"Kilogram", "KG"},
			{"Liter", "L"},
			{"Meter", "M"},
			{"Box", "BOX"},
		}
		for _, u := range units {
			if _, err = tx.Exec(ctx, `
				INSERT INTO units (id, company_id, name, abbreviation)
				VALUES ($1, $2, $3, $4)
			`, uuid.New(), companyID, u.name, u.abbr); err != nil {
				return err
			}
		}
	} else if err != nil {
		return err
	}

	defaultUsers := []seedUserSpec{
		{Username: "admin", Email: "admin@erp.local", Password: "Admin@123", FirstName: "System", LastName: "Admin", RoleName: "ADMIN"},
		{Username: "hr_manager", Email: "hr@erp.local", Password: "HrManager@123", FirstName: "HR", LastName: "Manager", RoleName: "HR_MANAGER"},
		{Username: "crm", Email: "crm@erp.local", Password: "Crm@123", FirstName: "CRM", LastName: "Manager", RoleName: "CRM_MANAGER"},
		{Username: "manager", Email: "manager@erp.local", Password: "Manager@123", FirstName: "Operations", LastName: "Manager", RoleName: "MANAGER"},
		{Username: "cashier", Email: "cashier@erp.local", Password: "Cashier@123", FirstName: "Front", LastName: "Cashier", RoleName: "CASHIER"},
		{Username: "storekeeper", Email: "storekeeper@erp.local", Password: "Storekeeper@123", FirstName: "Warehouse", LastName: "Storekeeper", RoleName: "STOREKEEPER"},
	}

	for _, spec := range defaultUsers {
		var exists bool
		if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users WHERE username = $1 OR email = $2)`, spec.Username, spec.Email).Scan(&exists); err != nil {
			return err
		}
		if exists {
			continue
		}

		var roleID uuid.UUID
		if err = tx.QueryRow(ctx, `SELECT id FROM roles WHERE name = $1`, spec.RoleName).Scan(&roleID); err != nil {
			return err
		}

		hash, err := bcrypt.GenerateFromPassword([]byte(spec.Password), bcrypt.DefaultCost)
		if err != nil {
			return err
		}

		if _, err = tx.Exec(ctx, `
			INSERT INTO users (id, company_id, role_id, username, email, password_hash, first_name, last_name, is_active)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
		`, uuid.New(), companyID, roleID, spec.Username, spec.Email, string(hash), spec.FirstName, spec.LastName); err != nil {
			return err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return err
	}

	log.Println("Default roles and users verified/seeded")
	return nil
}

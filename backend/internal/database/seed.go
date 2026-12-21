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
		('00000000-0000-0000-0000-000000000005', 'HR_MANAGER', 'Manage HR employees, attendance, and leave requests')
		ON CONFLICT (name) DO NOTHING
	`)
	if err != nil {
		return err
	}

	// Ensure HR_MANAGER has dashboard.view + full HR permissions
	_, err = tx.Exec(ctx, `
		INSERT INTO role_permissions (role_id, permission_id)
		SELECT r.id, p.id
		FROM roles r
		JOIN permissions p ON p.name IN ('dashboard.view', 'hr.view', 'hr.create', 'hr.edit', 'hr.delete')
		WHERE r.name = 'HR_MANAGER'
		ON CONFLICT DO NOTHING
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

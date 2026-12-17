package services

import (
	"context"
	"erp-backend/internal/database"
	"erp-backend/internal/models"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type HRService struct{}

func NewHRService() *HRService {
	return &HRService{}
}

type EmployeeInput struct {
	EmployeeCode   string          `json:"employee_code" binding:"required"`
	FirstName      string          `json:"first_name" binding:"required"`
	LastName       string          `json:"last_name" binding:"required"`
	Email          *string         `json:"email"`
	Phone          *string         `json:"phone"`
	Department     *string         `json:"department"`
	Position       *string         `json:"position"`
	EmploymentType string          `json:"employment_type"`
	HireDate       string          `json:"hire_date"`
	BaseSalary     decimal.Decimal `json:"base_salary"`
	Status         string          `json:"status"`
	Notes          *string         `json:"notes"`
}

type AttendanceInput struct {
	EmployeeID     uuid.UUID `json:"employee_id" binding:"required"`
	AttendanceDate string    `json:"attendance_date" binding:"required"`
	Status         string    `json:"status" binding:"required"`
	Notes          *string   `json:"notes"`
}

type LeaveRequestInput struct {
	EmployeeID uuid.UUID `json:"employee_id" binding:"required"`
	LeaveType  string    `json:"leave_type" binding:"required"`
	StartDate  string    `json:"start_date" binding:"required"`
	EndDate    string    `json:"end_date" binding:"required"`
	Reason     *string   `json:"reason"`
}

type LeaveStatusInput struct {
	Status string `json:"status" binding:"required"`
}

func (s *HRService) ListEmployees(ctx context.Context, companyID uuid.UUID, search string) ([]*models.Employee, error) {
	query := `
		SELECT id, company_id, employee_code, first_name, last_name, email, phone,
			department, position, employment_type, TO_CHAR(hire_date, 'YYYY-MM-DD'),
			base_salary, status, notes, is_active, created_at, updated_at
		FROM employees
		WHERE company_id = $1 AND is_active = true
	`
	args := []interface{}{companyID}
	if search != "" {
		query += ` AND (first_name ILIKE $2 OR last_name ILIKE $2 OR employee_code ILIKE $2 OR COALESCE(department, '') ILIKE $2)`
		args = append(args, "%"+search+"%")
	}
	query += ` ORDER BY created_at DESC`

	rows, err := database.Pool.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	employees := []*models.Employee{}
	for rows.Next() {
		var emp models.Employee
		if err := rows.Scan(
			&emp.ID, &emp.CompanyID, &emp.EmployeeCode, &emp.FirstName, &emp.LastName,
			&emp.Email, &emp.Phone, &emp.Department, &emp.Position, &emp.EmploymentType,
			&emp.HireDate, &emp.BaseSalary, &emp.Status, &emp.Notes, &emp.IsActive,
			&emp.CreatedAt, &emp.UpdatedAt,
		); err != nil {
			return nil, err
		}
		employees = append(employees, &emp)
	}
	return employees, nil
}

func (s *HRService) CreateEmployee(ctx context.Context, companyID, userID uuid.UUID, req *EmployeeInput) (*models.Employee, error) {
	empType := req.EmploymentType
	if empType == "" {
		empType = "full_time"
	}
	status := req.Status
	if status == "" {
		status = "active"
	}
	id := uuid.New()

	if req.HireDate != "" {
		_, err := database.Pool.Exec(ctx, `
			INSERT INTO employees (id, company_id, employee_code, first_name, last_name, email, phone,
				department, position, employment_type, hire_date, base_salary, status, notes, is_active, created_by)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::date, $12, $13, $14, true, $15)
		`, id, companyID, req.EmployeeCode, req.FirstName, req.LastName, req.Email, req.Phone,
			req.Department, req.Position, empType, req.HireDate, req.BaseSalary, status, req.Notes, userID)
		if err != nil {
			return nil, err
		}
	} else {
		_, err := database.Pool.Exec(ctx, `
			INSERT INTO employees (id, company_id, employee_code, first_name, last_name, email, phone,
				department, position, employment_type, base_salary, status, notes, is_active, created_by)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, true, $14)
		`, id, companyID, req.EmployeeCode, req.FirstName, req.LastName, req.Email, req.Phone,
			req.Department, req.Position, empType, req.BaseSalary, status, req.Notes, userID)
		if err != nil {
			return nil, err
		}
	}

	return s.GetEmployee(ctx, companyID, id)
}

func (s *HRService) GetEmployee(ctx context.Context, companyID, id uuid.UUID) (*models.Employee, error) {
	var emp models.Employee
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, employee_code, first_name, last_name, email, phone,
			department, position, employment_type, TO_CHAR(hire_date, 'YYYY-MM-DD'),
			base_salary, status, notes, is_active, created_at, updated_at
		FROM employees
		WHERE id = $1 AND company_id = $2
	`, id, companyID).Scan(
		&emp.ID, &emp.CompanyID, &emp.EmployeeCode, &emp.FirstName, &emp.LastName,
		&emp.Email, &emp.Phone, &emp.Department, &emp.Position, &emp.EmploymentType,
		&emp.HireDate, &emp.BaseSalary, &emp.Status, &emp.Notes, &emp.IsActive,
		&emp.CreatedAt, &emp.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &emp, nil
}

func (s *HRService) UpdateEmployee(ctx context.Context, companyID, id, userID uuid.UUID, req *EmployeeInput) (*models.Employee, error) {
	empType := req.EmploymentType
	if empType == "" {
		empType = "full_time"
	}
	status := req.Status
	if status == "" {
		status = "active"
	}
	_, err := database.Pool.Exec(ctx, `
		UPDATE employees
		SET employee_code = $1, first_name = $2, last_name = $3, email = $4, phone = $5,
			department = $6, position = $7, employment_type = $8, base_salary = $9,
			status = $10, notes = $11, updated_at = CURRENT_TIMESTAMP, updated_by = $12
		WHERE id = $13 AND company_id = $14
	`, req.EmployeeCode, req.FirstName, req.LastName, req.Email, req.Phone,
		req.Department, req.Position, empType, req.BaseSalary, status, req.Notes, userID, id, companyID)
	if err != nil {
		return nil, err
	}
	return s.GetEmployee(ctx, companyID, id)
}

func (s *HRService) ArchiveEmployee(ctx context.Context, companyID, id, userID uuid.UUID) error {
	_, err := database.Pool.Exec(ctx, `
		UPDATE employees SET is_active = false, updated_at = CURRENT_TIMESTAMP, updated_by = $1
		WHERE id = $2 AND company_id = $3
	`, userID, id, companyID)
	return err
}

func (s *HRService) ListAttendance(ctx context.Context, companyID uuid.UUID) ([]*models.AttendanceRecord, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT a.id, a.company_id, a.employee_id, e.first_name || ' ' || e.last_name, e.employee_code,
			TO_CHAR(a.attendance_date, 'YYYY-MM-DD'), a.status, a.notes, a.created_at
		FROM attendance_records a
		JOIN employees e ON a.employee_id = e.id
		WHERE a.company_id = $1
		ORDER BY a.attendance_date DESC, a.created_at DESC
		LIMIT 100
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	records := []*models.AttendanceRecord{}
	for rows.Next() {
		var rec models.AttendanceRecord
		if err := rows.Scan(
			&rec.ID, &rec.CompanyID, &rec.EmployeeID, &rec.EmployeeName, &rec.EmployeeCode,
			&rec.AttendanceDate, &rec.Status, &rec.Notes, &rec.CreatedAt,
		); err != nil {
			return nil, err
		}
		records = append(records, &rec)
	}
	return records, nil
}

func (s *HRService) RecordAttendance(ctx context.Context, companyID, userID uuid.UUID, req *AttendanceInput) error {
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO attendance_records (id, company_id, employee_id, attendance_date, status, notes, created_by)
		VALUES ($1, $2, $3, $4::date, $5, $6, $7)
		ON CONFLICT (employee_id, attendance_date)
		DO UPDATE SET status = EXCLUDED.status, notes = EXCLUDED.notes
	`, uuid.New(), companyID, req.EmployeeID, req.AttendanceDate, req.Status, req.Notes, userID)
	return err
}

func (s *HRService) ListLeaveRequests(ctx context.Context, companyID uuid.UUID) ([]*models.LeaveRequest, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT l.id, l.company_id, l.employee_id, e.first_name || ' ' || e.last_name, e.employee_code,
			l.leave_type, TO_CHAR(l.start_date, 'YYYY-MM-DD'), TO_CHAR(l.end_date, 'YYYY-MM-DD'),
			l.reason, l.status, l.reviewed_at, l.created_at
		FROM leave_requests l
		JOIN employees e ON l.employee_id = e.id
		WHERE l.company_id = $1
		ORDER BY l.created_at DESC
		LIMIT 100
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	leaves := []*models.LeaveRequest{}
	for rows.Next() {
		var lv models.LeaveRequest
		if err := rows.Scan(
			&lv.ID, &lv.CompanyID, &lv.EmployeeID, &lv.EmployeeName, &lv.EmployeeCode,
			&lv.LeaveType, &lv.StartDate, &lv.EndDate, &lv.Reason, &lv.Status, &lv.ReviewedAt, &lv.CreatedAt,
		); err != nil {
			return nil, err
		}
		leaves = append(leaves, &lv)
	}
	return leaves, nil
}

func (s *HRService) CreateLeaveRequest(ctx context.Context, companyID, userID uuid.UUID, req *LeaveRequestInput) error {
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO leave_requests (id, company_id, employee_id, leave_type, start_date, end_date, reason, status, created_by)
		VALUES ($1, $2, $3, $4, $5::date, $6::date, $7, 'pending', $8)
	`, uuid.New(), companyID, req.EmployeeID, req.LeaveType, req.StartDate, req.EndDate, req.Reason, userID)
	return err
}

func (s *HRService) UpdateLeaveStatus(ctx context.Context, companyID, leaveID, userID uuid.UUID, status string) error {
	_, err := database.Pool.Exec(ctx, `
		UPDATE leave_requests
		SET status = $1, reviewed_by = $2, reviewed_at = CURRENT_TIMESTAMP
		WHERE id = $3 AND company_id = $4
	`, status, userID, leaveID, companyID)
	return err
}

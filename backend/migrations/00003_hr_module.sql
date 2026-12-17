-- +goose Up
-- HR Module: Employees, Attendance, Leave Requests & Permissions

CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    employee_code VARCHAR(50) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    department VARCHAR(100),
    position VARCHAR(100),
    employment_type VARCHAR(50) NOT NULL DEFAULT 'full_time',
    hire_date DATE NOT NULL DEFAULT CURRENT_DATE,
    base_salary DECIMAL(15,2) NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'active',
    notes TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    updated_by UUID REFERENCES users(id),
    UNIQUE(company_id, employee_code)
);

CREATE TABLE IF NOT EXISTS attendance_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'present',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    UNIQUE(employee_id, attendance_date)
);

CREATE TABLE IF NOT EXISTS leave_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    leave_type VARCHAR(50) NOT NULL DEFAULT 'annual',
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_employees_company ON employees(company_id);
CREATE INDEX IF NOT EXISTS idx_attendance_company_date ON attendance_records(company_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_leave_requests_company ON leave_requests(company_id, status);

INSERT INTO permissions (id, name, description, module) VALUES
('00000000-0000-0000-0000-000000001400', 'hr.view', 'View HR employees, attendance, and leave requests', 'hr'),
('00000000-0000-0000-0000-000000001401', 'hr.create', 'Create employees, attendance, and leave requests', 'hr'),
('00000000-0000-0000-0000-000000001402', 'hr.edit', 'Update employees and approve/reject leave requests', 'hr'),
('00000000-0000-0000-0000-000000001403', 'hr.delete', 'Archive employees', 'hr')
ON CONFLICT (id) DO NOTHING;

-- Grant HR permissions to ADMIN and MANAGER
INSERT INTO role_permissions (role_id, permission_id) VALUES
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000001400'),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000001401'),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000001402'),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000001403'),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000001400'),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000001401'),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000001402')
ON CONFLICT DO NOTHING;

-- +goose Down
DROP TABLE IF EXISTS leave_requests;
DROP TABLE IF EXISTS attendance_records;
DROP TABLE IF EXISTS employees;
DELETE FROM role_permissions WHERE permission_id IN (
    '00000000-0000-0000-0000-000000001400',
    '00000000-0000-0000-0000-000000001401',
    '00000000-0000-0000-0000-000000001402',
    '00000000-0000-0000-0000-000000001403'
);
DELETE FROM permissions WHERE module = 'hr';

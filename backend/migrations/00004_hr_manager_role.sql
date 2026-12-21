-- +goose Up
-- Add HR_MANAGER role and grant dashboard + full HR permissions

INSERT INTO roles (id, name, description) VALUES
('00000000-0000-0000-0000-000000000005', 'HR_MANAGER', 'Manage HR employees, attendance, and leave requests')
ON CONFLICT (name) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.name IN ('dashboard.view', 'hr.view', 'hr.create', 'hr.edit', 'hr.delete')
WHERE r.name = 'HR_MANAGER'
ON CONFLICT DO NOTHING;

-- +goose Down
DELETE FROM role_permissions
WHERE role_id = (SELECT id FROM roles WHERE name = 'HR_MANAGER');
DELETE FROM roles WHERE name = 'HR_MANAGER';

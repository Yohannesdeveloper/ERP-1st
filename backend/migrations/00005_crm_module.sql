-- +goose Up
-- CRM Module: Leads, Activities, CRM_MANAGER Role & Permissions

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

INSERT INTO roles (id, name, description) VALUES
('00000000-0000-0000-0000-000000000006', 'CRM_MANAGER', 'Manage CRM leads, pipeline stages, and customer follow-ups')
ON CONFLICT (name) DO NOTHING;

INSERT INTO permissions (id, name, description, module) VALUES
('00000000-0000-0000-0000-000000001500', 'crm.view', 'View CRM leads and activities', 'crm'),
('00000000-0000-0000-0000-000000001501', 'crm.create', 'Create CRM leads and activities', 'crm'),
('00000000-0000-0000-0000-000000001502', 'crm.edit', 'Update CRM leads, stages, and activities', 'crm'),
('00000000-0000-0000-0000-000000001503', 'crm.delete', 'Archive CRM leads', 'crm')
ON CONFLICT (id) DO NOTHING;

-- ADMIN gets all CRM permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.name IN ('crm.view', 'crm.create', 'crm.edit', 'crm.delete')
WHERE r.name = 'ADMIN'
ON CONFLICT DO NOTHING;

-- MANAGER gets view/create/edit CRM permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.name IN ('crm.view', 'crm.create', 'crm.edit')
WHERE r.name = 'MANAGER'
ON CONFLICT DO NOTHING;

-- CRM_MANAGER gets dashboard, full CRM, and customer view/create
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.name IN ('dashboard.view', 'crm.view', 'crm.create', 'crm.edit', 'crm.delete', 'customers.view', 'customers.create')
WHERE r.name = 'CRM_MANAGER'
ON CONFLICT DO NOTHING;

-- +goose Down
DROP TABLE IF EXISTS crm_activities;
DROP TABLE IF EXISTS crm_leads;
DELETE FROM role_permissions WHERE permission_id IN (
    '00000000-0000-0000-0000-000000001500',
    '00000000-0000-0000-0000-000000001501',
    '00000000-0000-0000-0000-000000001502',
    '00000000-0000-0000-0000-000000001503'
);
DELETE FROM permissions WHERE module = 'crm';
DELETE FROM roles WHERE name = 'CRM_MANAGER';

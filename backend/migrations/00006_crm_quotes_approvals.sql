-- +goose Up
-- Extend CRM module with lead priority/score, quotes, and approvals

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

-- +goose Down
DROP TABLE IF EXISTS crm_approvals;
DROP TABLE IF EXISTS crm_quotes;
ALTER TABLE crm_leads
    DROP COLUMN IF EXISTS score,
    DROP COLUMN IF EXISTS priority;

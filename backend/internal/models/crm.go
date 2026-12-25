package models

import (
	"time"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type CRMLead struct {
	ID                  uuid.UUID       `json:"id"`
	CompanyID           uuid.UUID       `json:"company_id"`
	Name                string          `json:"name"`
	Email               *string         `json:"email,omitempty"`
	Phone               *string         `json:"phone,omitempty"`
	CompanyName         *string         `json:"company_name,omitempty"`
	Source              string          `json:"source"`
	Stage               string          `json:"stage"`
	Priority            string          `json:"priority"`
	Score               int             `json:"score"`
	EstimatedValue      decimal.Decimal `json:"estimated_value"`
	Notes               *string         `json:"notes,omitempty"`
	AssignedTo          *uuid.UUID      `json:"assigned_to,omitempty"`
	AssignedName        *string         `json:"assigned_name,omitempty"`
	ConvertedCustomerID *uuid.UUID      `json:"converted_customer_id,omitempty"`
	IsActive            bool            `json:"is_active"`
	CreatedAt           time.Time       `json:"created_at"`
	UpdatedAt           time.Time       `json:"updated_at"`
}

type CRMActivity struct {
	ID           uuid.UUID `json:"id"`
	CompanyID    uuid.UUID `json:"company_id"`
	LeadID       uuid.UUID `json:"lead_id"`
	ActivityType string    `json:"activity_type"`
	Subject      string    `json:"subject"`
	Notes        *string   `json:"notes,omitempty"`
	DueDate      *string   `json:"due_date,omitempty"`
	Completed    bool      `json:"completed"`
	CreatedAt    time.Time `json:"created_at"`
}

type CRMQuote struct {
	ID          uuid.UUID       `json:"id"`
	CompanyID   uuid.UUID       `json:"company_id"`
	LeadID      uuid.UUID       `json:"lead_id"`
	LeadName    string          `json:"lead_name"`
	QuoteNumber string          `json:"quote_number"`
	Title       string          `json:"title"`
	Amount      decimal.Decimal `json:"amount"`
	ValidUntil  *string         `json:"valid_until,omitempty"`
	Status      string          `json:"status"`
	Notes       *string         `json:"notes,omitempty"`
	CreatedAt   time.Time       `json:"created_at"`
}

type CRMApproval struct {
	ID          uuid.UUID       `json:"id"`
	CompanyID   uuid.UUID       `json:"company_id"`
	LeadID      *uuid.UUID      `json:"lead_id,omitempty"`
	LeadName    *string         `json:"lead_name,omitempty"`
	QuoteID     *uuid.UUID      `json:"quote_id,omitempty"`
	RequestType string          `json:"request_type"`
	Title       string          `json:"title"`
	Amount      decimal.Decimal `json:"amount"`
	Reason      *string         `json:"reason,omitempty"`
	Status      string          `json:"status"`
	CreatedAt   time.Time       `json:"created_at"`
}

type CRMAssignee struct {
	ID       uuid.UUID `json:"id"`
	Username string    `json:"username"`
	FullName string    `json:"full_name"`
	RoleName string    `json:"role_name"`
}

type CRMSummary struct {
	TotalLeads          int64           `json:"total_leads"`
	OpenLeads           int64           `json:"open_leads"`
	WonLeads            int64           `json:"won_leads"`
	LostLeads           int64           `json:"lost_leads"`
	ConversionRate      float64         `json:"conversion_rate"`
	PipelineValue       decimal.Decimal `json:"pipeline_value"`
	WonValue            decimal.Decimal `json:"won_value"`
	PendingFollowUps    int64           `json:"pending_follow_ups"`
	OverdueFollowUps    int64           `json:"overdue_follow_ups"`
	TotalQuotes         int64           `json:"total_quotes"`
	AcceptedQuotesValue decimal.Decimal `json:"accepted_quotes_value"`
	PendingApprovals    int64           `json:"pending_approvals"`
}

type CreateCRMLeadRequest struct {
	Name           string          `json:"name" binding:"required"`
	Email          *string         `json:"email"`
	Phone          *string         `json:"phone"`
	CompanyName    *string         `json:"company_name"`
	Source         string          `json:"source"`
	Stage          string          `json:"stage"`
	Priority       string          `json:"priority"`
	Score          *int            `json:"score"`
	EstimatedValue decimal.Decimal `json:"estimated_value"`
	AssignedTo     *uuid.UUID      `json:"assigned_to"`
	Notes          *string         `json:"notes"`
}

type UpdateCRMLeadRequest struct {
	Name           *string          `json:"name"`
	Email          *string          `json:"email"`
	Phone          *string          `json:"phone"`
	CompanyName    *string          `json:"company_name"`
	Source         *string          `json:"source"`
	Stage          *string          `json:"stage"`
	Priority       *string          `json:"priority"`
	Score          *int             `json:"score"`
	EstimatedValue *decimal.Decimal `json:"estimated_value"`
	AssignedTo     *uuid.UUID       `json:"assigned_to"`
	Notes          *string          `json:"notes"`
}

type CreateCRMActivityRequest struct {
	LeadID       uuid.UUID `json:"lead_id" binding:"required"`
	ActivityType string    `json:"activity_type"`
	Subject      string    `json:"subject" binding:"required"`
	Notes        *string   `json:"notes"`
	DueDate      *string   `json:"due_date"`
}

type CreateCRMQuoteRequest struct {
	LeadID     uuid.UUID       `json:"lead_id" binding:"required"`
	Title      string          `json:"title" binding:"required"`
	Amount     decimal.Decimal `json:"amount"`
	ValidUntil *string         `json:"valid_until"`
	Notes      *string         `json:"notes"`
}

type CreateCRMApprovalRequest struct {
	LeadID      *uuid.UUID      `json:"lead_id"`
	QuoteID     *uuid.UUID      `json:"quote_id"`
	RequestType string          `json:"request_type"`
	Title       string          `json:"title" binding:"required"`
	Amount      decimal.Decimal `json:"amount"`
	Reason      *string         `json:"reason"`
}

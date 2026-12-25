package models

import (
	"time"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type Department struct {
	ID          uuid.UUID `json:"id"`
	CompanyID   uuid.UUID `json:"company_id"`
	Name        string    `json:"name"`
	Code        *string   `json:"code,omitempty"`
	ManagerName *string   `json:"manager_name,omitempty"`
	Description *string   `json:"description,omitempty"`
	IsActive    bool      `json:"is_active"`
	CreatedAt   time.Time `json:"created_at"`
}

type Team struct {
	ID             uuid.UUID  `json:"id"`
	CompanyID      uuid.UUID  `json:"company_id"`
	DepartmentID   *uuid.UUID `json:"department_id,omitempty"`
	DepartmentName *string    `json:"department_name,omitempty"`
	Name           string     `json:"name"`
	Code           *string    `json:"code,omitempty"`
	LeadName       *string    `json:"lead_name,omitempty"`
	Description    *string    `json:"description,omitempty"`
	IsActive       bool       `json:"is_active"`
	CreatedAt      time.Time  `json:"created_at"`
}

type OrgTask struct {
	ID           uuid.UUID  `json:"id"`
	CompanyID    uuid.UUID  `json:"company_id"`
	TeamID       *uuid.UUID `json:"team_id,omitempty"`
	TeamName     *string    `json:"team_name,omitempty"`
	AssignedTo   *uuid.UUID `json:"assigned_to,omitempty"`
	AssignedName *string    `json:"assigned_name,omitempty"`
	Title        string     `json:"title"`
	Description  *string    `json:"description,omitempty"`
	Priority     string     `json:"priority"`
	Status       string     `json:"status"`
	DueDate      *string    `json:"due_date,omitempty"`
	CreatedAt    time.Time  `json:"created_at"`
}

type OrgKPI struct {
	ID             uuid.UUID       `json:"id"`
	CompanyID      uuid.UUID       `json:"company_id"`
	DepartmentID   *uuid.UUID      `json:"department_id,omitempty"`
	DepartmentName *string         `json:"department_name,omitempty"`
	Title          string          `json:"title"`
	MetricUnit     string          `json:"metric_unit"`
	TargetValue    decimal.Decimal `json:"target_value"`
	CurrentValue   decimal.Decimal `json:"current_value"`
	Period         string          `json:"period"`
	OwnerName      *string         `json:"owner_name,omitempty"`
	Status         string          `json:"status"`
	CreatedAt      time.Time       `json:"created_at"`
}

type OrgFeedback struct {
	ID            uuid.UUID `json:"id"`
	CompanyID     uuid.UUID `json:"company_id"`
	Category      string    `json:"category"`
	Subject       string    `json:"subject"`
	Message       string    `json:"message"`
	Rating        int       `json:"rating"`
	Status        string    `json:"status"`
	SubmittedName *string   `json:"submitted_name,omitempty"`
	CreatedAt     time.Time `json:"created_at"`
}

type OrgFlag struct {
	ID          uuid.UUID `json:"id"`
	CompanyID   uuid.UUID `json:"company_id"`
	Title       string    `json:"title"`
	Severity    string    `json:"severity"`
	Module      string    `json:"module"`
	Description *string   `json:"description,omitempty"`
	Status      string    `json:"status"`
	CreatedAt   time.Time `json:"created_at"`
}

type CompanyRecord struct {
	ID              uuid.UUID `json:"id"`
	Name            string    `json:"name"`
	Email           *string   `json:"email,omitempty"`
	Phone           *string   `json:"phone,omitempty"`
	DefaultCurrency string    `json:"default_currency"`
	InvoicePrefix   string    `json:"invoice_prefix"`
	CreatedAt       time.Time `json:"created_at"`
}

type AuditEntry struct {
	ID        uuid.UUID `json:"id"`
	Module    string    `json:"module"`
	Action    string    `json:"action"`
	Summary   string    `json:"summary"`
	ActorName string    `json:"actor_name"`
	CreatedAt time.Time `json:"created_at"`
}

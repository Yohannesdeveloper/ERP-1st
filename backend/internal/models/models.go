package models

import (
	"time"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

// Company represents a company
type Company struct {
	ID              uuid.UUID      `json:"id" db:"id"`
	Name            string         `json:"name" db:"name"`
	LogoURL         *string        `json:"logo_url,omitempty" db:"logo_url"`
	Phone           *string        `json:"phone,omitempty" db:"phone"`
	Email           *string        `json:"email,omitempty" db:"email"`
	Address         *string        `json:"address,omitempty" db:"address"`
	TINNumber       *string        `json:"tin_number,omitempty" db:"tin_number"`
	DefaultCurrency string         `json:"default_currency" db:"default_currency"`
	DefaultTaxRate  decimal.Decimal `json:"default_tax_rate" db:"default_tax_rate"`
	InvoicePrefix   string         `json:"invoice_prefix" db:"invoice_prefix"`
	ReceiptFooter   *string        `json:"receipt_footer,omitempty" db:"receipt_footer"`
	DateFormat      string         `json:"date_format" db:"date_format"`
	Timezone        string         `json:"timezone" db:"timezone"`
	Language        string         `json:"language" db:"language"`
	CreatedAt       time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt       time.Time      `json:"updated_at" db:"updated_at"`
	CreatedBy       *uuid.UUID     `json:"created_by,omitempty" db:"created_by"`
	UpdatedBy       *uuid.UUID     `json:"updated_by,omitempty" db:"updated_by"`
}

// User represents a system user
type User struct {
	ID           uuid.UUID  `json:"id" db:"id"`
	CompanyID    uuid.UUID  `json:"company_id" db:"company_id"`
	RoleID       uuid.UUID  `json:"role_id" db:"role_id"`
	Username     string     `json:"username" db:"username"`
	Email        string     `json:"email" db:"email"`
	PasswordHash string     `json:"-" db:"password_hash"`
	FirstName    *string    `json:"first_name,omitempty" db:"first_name"`
	LastName     *string    `json:"last_name,omitempty" db:"last_name"`
	Phone        *string    `json:"phone,omitempty" db:"phone"`
	IsActive     bool       `json:"is_active" db:"is_active"`
	CreatedAt    time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at" db:"updated_at"`
	CreatedBy    *uuid.UUID `json:"created_by,omitempty" db:"created_by"`
	UpdatedBy    *uuid.UUID `json:"updated_by,omitempty" db:"updated_by"`
	
	// Relations
	Role *Role `json:"role,omitempty" db:"-"`
}

// Role represents a user role
type Role struct {
	ID          uuid.UUID  `json:"id" db:"id"`
	Name        string     `json:"name" db:"name"`
	Description *string    `json:"description,omitempty" db:"description"`
	CreatedAt   time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at" db:"updated_at"`
}

// Permission represents a system permission
type Permission struct {
	ID          uuid.UUID  `json:"id" db:"id"`
	Name        string     `json:"name" db:"name"`
	Description *string    `json:"description,omitempty" db:"description"`
	Module      string     `json:"module" db:"module"`
	CreatedAt   time.Time  `json:"created_at" db:"created_at"`
}

// Category represents a product category
type Category struct {
	ID          uuid.UUID  `json:"id" db:"id"`
	CompanyID   uuid.UUID  `json:"company_id" db:"company_id"`
	Name        string     `json:"name" db:"name"`
	Description *string    `json:"description,omitempty" db:"description"`
	IsActive    bool       `json:"is_active" db:"is_active"`
	CreatedAt   time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at" db:"updated_at"`
	CreatedBy   *uuid.UUID `json:"created_by,omitempty" db:"created_by"`
	UpdatedBy   *uuid.UUID `json:"updated_by,omitempty" db:"updated_by"`
}

// Unit represents a unit of measurement
type Unit struct {
	ID          uuid.UUID  `json:"id" db:"id"`
	CompanyID   uuid.UUID  `json:"company_id" db:"company_id"`
	Name        string     `json:"name" db:"name"`
	Abbreviation string    `json:"abbreviation" db:"abbreviation"`
	IsActive    bool       `json:"is_active" db:"is_active"`
	CreatedAt   time.Time  `json:"created_at" db:"created_at"`
}

// Product represents a product
type Product struct {
	ID                uuid.UUID      `json:"id" db:"id"`
	CompanyID         uuid.UUID      `json:"company_id" db:"company_id"`
	CategoryID        *uuid.UUID     `json:"category_id,omitempty" db:"category_id"`
	UnitID            *uuid.UUID     `json:"unit_id,omitempty" db:"unit_id"`
	Name              string         `json:"name" db:"name"`
	SKU               string         `json:"sku" db:"sku"`
	Barcode           *string        `json:"barcode,omitempty" db:"barcode"`
	Description       *string        `json:"description,omitempty" db:"description"`
	ImageURL          *string        `json:"image_url,omitempty" db:"image_url"`
	PurchaseCost      decimal.Decimal `json:"purchase_cost" db:"purchase_cost"`
	SellingPrice      decimal.Decimal `json:"selling_price" db:"selling_price"`
	OpeningQuantity   decimal.Decimal `json:"opening_quantity" db:"opening_quantity"`
	CurrentQuantity   decimal.Decimal `json:"current_quantity" db:"current_quantity"`
	MinimumStockLevel decimal.Decimal `json:"minimum_stock_level" db:"minimum_stock_level"`
	AverageCost       decimal.Decimal `json:"average_cost" db:"average_cost"`
	IsActive          bool           `json:"is_active" db:"is_active"`
	CreatedAt         time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt         time.Time      `json:"updated_at" db:"updated_at"`
	CreatedBy         *uuid.UUID     `json:"created_by,omitempty" db:"created_by"`
	UpdatedBy         *uuid.UUID     `json:"updated_by,omitempty" db:"updated_by"`
	
	// Relations
	Category *Category `json:"category,omitempty" db:"-"`
	Unit     *Unit     `json:"unit,omitempty" db:"-"`
}

// StockMovement represents a stock movement
type StockMovement struct {
	ID              uuid.UUID      `json:"id" db:"id"`
	CompanyID       uuid.UUID      `json:"company_id" db:"company_id"`
	ProductID       uuid.UUID      `json:"product_id" db:"product_id"`
	MovementType    string         `json:"movement_type" db:"movement_type"`
	Quantity        decimal.Decimal `json:"quantity" db:"quantity"`
	UnitCost        decimal.Decimal `json:"unit_cost" db:"unit_cost"`
	ReferenceID     *uuid.UUID     `json:"reference_id,omitempty" db:"reference_id"`
	ReferenceType   *string        `json:"reference_type,omitempty" db:"reference_type"`
	Reason          *string        `json:"reason,omitempty" db:"reason"`
	PreviousQuantity decimal.Decimal `json:"previous_quantity" db:"previous_quantity"`
	NewQuantity     decimal.Decimal `json:"new_quantity" db:"new_quantity"`
	CreatedAt       time.Time      `json:"created_at" db:"created_at"`
	CreatedBy       *uuid.UUID     `json:"created_by,omitempty" db:"created_by"`
	
	// Relations
	Product *Product `json:"product,omitempty" db:"-"`
}

// StockAdjustment represents a stock adjustment
type StockAdjustment struct {
	ID             uuid.UUID      `json:"id" db:"id"`
	CompanyID      uuid.UUID      `json:"company_id" db:"company_id"`
	ProductID      uuid.UUID      `json:"product_id" db:"product_id"`
	AdjustmentType string         `json:"adjustment_type" db:"adjustment_type"`
	Quantity       decimal.Decimal `json:"quantity" db:"quantity"`
	Reason         string         `json:"reason" db:"reason"`
	CreatedAt      time.Time      `json:"created_at" db:"created_at"`
	CreatedBy      uuid.UUID      `json:"created_by" db:"created_by"`
	
	// Relations
	Product *Product `json:"product,omitempty" db:"-"`
}

// Customer represents a customer
type Customer struct {
	ID             uuid.UUID      `json:"id" db:"id"`
	CompanyID      uuid.UUID      `json:"company_id" db:"company_id"`
	Name           string         `json:"name" db:"name"`
	Phone          *string        `json:"phone,omitempty" db:"phone"`
	Email          *string        `json:"email,omitempty" db:"email"`
	Address        *string        `json:"address,omitempty" db:"address"`
	TINNumber      *string        `json:"tin_number,omitempty" db:"tin_number"`
	OpeningBalance decimal.Decimal `json:"opening_balance" db:"opening_balance"`
	CurrentBalance decimal.Decimal `json:"current_balance" db:"current_balance"`
	Notes          *string        `json:"notes,omitempty" db:"notes"`
	IsActive       bool           `json:"is_active" db:"is_active"`
	CreatedAt      time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at" db:"updated_at"`
	CreatedBy      *uuid.UUID     `json:"created_by,omitempty" db:"created_by"`
	UpdatedBy      *uuid.UUID     `json:"updated_by,omitempty" db:"updated_by"`
}

// Supplier represents a supplier
type Supplier struct {
	ID             uuid.UUID      `json:"id" db:"id"`
	CompanyID      uuid.UUID      `json:"company_id" db:"company_id"`
	Name           string         `json:"name" db:"name"`
	ContactPerson  *string        `json:"contact_person,omitempty" db:"contact_person"`
	Phone          *string        `json:"phone,omitempty" db:"phone"`
	Email          *string        `json:"email,omitempty" db:"email"`
	Address        *string        `json:"address,omitempty" db:"address"`
	TINNumber      *string        `json:"tin_number,omitempty" db:"tin_number"`
	OpeningBalance decimal.Decimal `json:"opening_balance" db:"opening_balance"`
	CurrentBalance decimal.Decimal `json:"current_balance" db:"current_balance"`
	Notes          *string        `json:"notes,omitempty" db:"notes"`
	IsActive       bool           `json:"is_active" db:"is_active"`
	CreatedAt      time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at" db:"updated_at"`
	CreatedBy      *uuid.UUID     `json:"created_by,omitempty" db:"created_by"`
	UpdatedBy      *uuid.UUID     `json:"updated_by,omitempty" db:"updated_by"`
}

// SalesInvoice represents a sales invoice
type SalesInvoice struct {
	ID                 uuid.UUID      `json:"id" db:"id"`
	CompanyID          uuid.UUID      `json:"company_id" db:"company_id"`
	CustomerID         *uuid.UUID     `json:"customer_id,omitempty" db:"customer_id"`
	InvoiceNumber      string         `json:"invoice_number" db:"invoice_number"`
	InvoiceDate        time.Time      `json:"invoice_date" db:"invoice_date"`
	Status             string         `json:"status" db:"status"`
	Subtotal           decimal.Decimal `json:"subtotal" db:"subtotal"`
	DiscountAmount     decimal.Decimal `json:"discount_amount" db:"discount_amount"`
	TaxAmount          decimal.Decimal `json:"tax_amount" db:"tax_amount"`
	GrandTotal         decimal.Decimal `json:"grand_total" db:"grand_total"`
	PaidAmount         decimal.Decimal `json:"paid_amount" db:"paid_amount"`
	OutstandingBalance decimal.Decimal `json:"outstanding_balance" db:"outstanding_balance"`
	CostOfGoodsSold    decimal.Decimal `json:"cost_of_goods_sold" db:"cost_of_goods_sold"`
	Notes              *string        `json:"notes,omitempty" db:"notes"`
	IsWalkIn           bool           `json:"is_walk_in" db:"is_walk_in"`
	CreatedAt          time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt          time.Time      `json:"updated_at" db:"updated_at"`
	CreatedBy          *uuid.UUID     `json:"created_by,omitempty" db:"created_by"`
	UpdatedBy          *uuid.UUID     `json:"updated_by,omitempty" db:"updated_by"`
	
	// Relations
	Customer *Customer          `json:"customer,omitempty" db:"-"`
	Items    []SalesInvoiceItem `json:"items,omitempty" db:"-"`
}

// SalesInvoiceItem represents a sales invoice item
type SalesInvoiceItem struct {
	ID              uuid.UUID      `json:"id" db:"id"`
	SalesInvoiceID  uuid.UUID      `json:"sales_invoice_id" db:"sales_invoice_id"`
	ProductID       uuid.UUID      `json:"product_id" db:"product_id"`
	Quantity        decimal.Decimal `json:"quantity" db:"quantity"`
	UnitPrice       decimal.Decimal `json:"unit_price" db:"unit_price"`
	DiscountAmount  decimal.Decimal `json:"discount_amount" db:"discount_amount"`
	TaxAmount       decimal.Decimal `json:"tax_amount" db:"tax_amount"`
	LineTotal       decimal.Decimal `json:"line_total" db:"line_total"`
	UnitCost        decimal.Decimal `json:"unit_cost" db:"unit_cost"`
	CreatedAt       time.Time      `json:"created_at" db:"created_at"`
	
	// Relations
	Product *Product `json:"product,omitempty" db:"-"`
}

// SalesReturn represents a sales return
type SalesReturn struct {
	ID             uuid.UUID      `json:"id" db:"id"`
	CompanyID      uuid.UUID      `json:"company_id" db:"company_id"`
	SalesInvoiceID uuid.UUID      `json:"sales_invoice_id" db:"sales_invoice_id"`
	ReturnNumber   string         `json:"return_number" db:"return_number"`
	ReturnDate     time.Time      `json:"return_date" db:"return_date"`
	Status         string         `json:"status" db:"status"`
	Subtotal       decimal.Decimal `json:"subtotal" db:"subtotal"`
	TaxAmount      decimal.Decimal `json:"tax_amount" db:"tax_amount"`
	GrandTotal     decimal.Decimal `json:"grand_total" db:"grand_total"`
	Notes          *string        `json:"notes,omitempty" db:"notes"`
	CreatedAt      time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at" db:"updated_at"`
	CreatedBy      *uuid.UUID     `json:"created_by,omitempty" db:"created_by"`
	UpdatedBy      *uuid.UUID     `json:"updated_by,omitempty" db:"updated_by"`
	
	// Relations
	Items []SalesReturnItem `json:"items,omitempty" db:"-"`
}

// SalesReturnItem represents a sales return item
type SalesReturnItem struct {
	ID                 uuid.UUID      `json:"id" db:"id"`
	SalesReturnID      uuid.UUID      `json:"sales_return_id" db:"sales_return_id"`
	SalesInvoiceItemID uuid.UUID      `json:"sales_invoice_item_id" db:"sales_invoice_item_id"`
	ProductID          uuid.UUID      `json:"product_id" db:"product_id"`
	Quantity           decimal.Decimal `json:"quantity" db:"quantity"`
	UnitPrice          decimal.Decimal `json:"unit_price" db:"unit_price"`
	LineTotal          decimal.Decimal `json:"line_total" db:"line_total"`
	IsResellable       bool           `json:"is_resellable" db:"is_resellable"`
	CreatedAt          time.Time      `json:"created_at" db:"created_at"`
	
	// Relations
	Product *Product `json:"product,omitempty" db:"-"`
}

// PurchaseInvoice represents a purchase invoice
type PurchaseInvoice struct {
	ID                 uuid.UUID      `json:"id" db:"id"`
	CompanyID          uuid.UUID      `json:"company_id" db:"company_id"`
	SupplierID         uuid.UUID      `json:"supplier_id" db:"supplier_id"`
	InvoiceNumber      string         `json:"invoice_number" db:"invoice_number"`
	InvoiceDate        time.Time      `json:"invoice_date" db:"invoice_date"`
	Status             string         `json:"status" db:"status"`
	Subtotal           decimal.Decimal `json:"subtotal" db:"subtotal"`
	DiscountAmount     decimal.Decimal `json:"discount_amount" db:"discount_amount"`
	TaxAmount          decimal.Decimal `json:"tax_amount" db:"tax_amount"`
	GrandTotal         decimal.Decimal `json:"grand_total" db:"grand_total"`
	PaidAmount         decimal.Decimal `json:"paid_amount" db:"paid_amount"`
	OutstandingBalance decimal.Decimal `json:"outstanding_balance" db:"outstanding_balance"`
	Notes              *string        `json:"notes,omitempty" db:"notes"`
	CreatedAt          time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt          time.Time      `json:"updated_at" db:"updated_at"`
	CreatedBy          *uuid.UUID     `json:"created_by,omitempty" db:"created_by"`
	UpdatedBy          *uuid.UUID     `json:"updated_by,omitempty" db:"updated_by"`
	
	// Relations
	Supplier *Supplier            `json:"supplier,omitempty" db:"-"`
	Items    []PurchaseInvoiceItem `json:"items,omitempty" db:"-"`
}

// PurchaseInvoiceItem represents a purchase invoice item
type PurchaseInvoiceItem struct {
	ID                uuid.UUID      `json:"id" db:"id"`
	PurchaseInvoiceID uuid.UUID      `json:"purchase_invoice_id" db:"purchase_invoice_id"`
	ProductID         uuid.UUID      `json:"product_id" db:"product_id"`
	Quantity          decimal.Decimal `json:"quantity" db:"quantity"`
	UnitPrice         decimal.Decimal `json:"unit_price" db:"unit_price"`
	DiscountAmount    decimal.Decimal `json:"discount_amount" db:"discount_amount"`
	TaxAmount         decimal.Decimal `json:"tax_amount" db:"tax_amount"`
	LineTotal         decimal.Decimal `json:"line_total" db:"line_total"`
	CreatedAt         time.Time      `json:"created_at" db:"created_at"`
	
	// Relations
	Product *Product `json:"product,omitempty" db:"-"`
}

// PurchaseReturn represents a purchase return
type PurchaseReturn struct {
	ID                uuid.UUID      `json:"id" db:"id"`
	CompanyID         uuid.UUID      `json:"company_id" db:"company_id"`
	PurchaseInvoiceID uuid.UUID      `json:"purchase_invoice_id" db:"purchase_invoice_id"`
	ReturnNumber      string         `json:"return_number" db:"return_number"`
	ReturnDate        time.Time      `json:"return_date" db:"return_date"`
	Status            string         `json:"status" db:"status"`
	Subtotal          decimal.Decimal `json:"subtotal" db:"subtotal"`
	TaxAmount         decimal.Decimal `json:"tax_amount" db:"tax_amount"`
	GrandTotal        decimal.Decimal `json:"grand_total" db:"grand_total"`
	Notes             *string        `json:"notes,omitempty" db:"notes"`
	CreatedAt         time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt         time.Time      `json:"updated_at" db:"updated_at"`
	CreatedBy         *uuid.UUID     `json:"created_by,omitempty" db:"created_by"`
	UpdatedBy         *uuid.UUID     `json:"updated_by,omitempty" db:"updated_by"`
	
	// Relations
	Items []PurchaseReturnItem `json:"items,omitempty" db:"-"`
}

// PurchaseReturnItem represents a purchase return item
type PurchaseReturnItem struct {
	ID                  uuid.UUID      `json:"id" db:"id"`
	PurchaseReturnID    uuid.UUID      `json:"purchase_return_id" db:"purchase_return_id"`
	PurchaseInvoiceItemID uuid.UUID      `json:"purchase_invoice_item_id" db:"purchase_invoice_item_id"`
	ProductID           uuid.UUID      `json:"product_id" db:"product_id"`
	Quantity            decimal.Decimal `json:"quantity" db:"quantity"`
	UnitPrice           decimal.Decimal `json:"unit_price" db:"unit_price"`
	LineTotal           decimal.Decimal `json:"line_total" db:"line_total"`
	CreatedAt           time.Time      `json:"created_at" db:"created_at"`
	
	// Relations
	Product *Product `json:"product,omitempty" db:"-"`
}

// ExpenseCategory represents an expense category
type ExpenseCategory struct {
	ID          uuid.UUID  `json:"id" db:"id"`
	CompanyID   uuid.UUID  `json:"company_id" db:"company_id"`
	Name        string     `json:"name" db:"name"`
	Description *string    `json:"description,omitempty" db:"description"`
	IsActive    bool       `json:"is_active" db:"is_active"`
	CreatedAt   time.Time  `json:"created_at" db:"created_at"`
}

// Expense represents an expense
type Expense struct {
	ID            uuid.UUID      `json:"id" db:"id"`
	CompanyID     uuid.UUID      `json:"company_id" db:"company_id"`
	CategoryID    *uuid.UUID     `json:"category_id,omitempty" db:"category_id"`
	ExpenseNumber string         `json:"expense_number" db:"expense_number"`
	ExpenseDate   time.Time      `json:"expense_date" db:"expense_date"`
	Amount        decimal.Decimal `json:"amount" db:"amount"`
	PaymentMethod string         `json:"payment_method" db:"payment_method"`
	Description   *string        `json:"description,omitempty" db:"description"`
	ReceiptURL    *string        `json:"receipt_url,omitempty" db:"receipt_url"`
	CreatedAt     time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt     time.Time      `json:"updated_at" db:"updated_at"`
	CreatedBy     *uuid.UUID     `json:"created_by,omitempty" db:"created_by"`
	UpdatedBy     *uuid.UUID     `json:"updated_by,omitempty" db:"updated_by"`
	
	// Relations
	Category *ExpenseCategory `json:"category,omitempty" db:"-"`
}

// Payment represents a payment
type Payment struct {
	ID                  uuid.UUID      `json:"id" db:"id"`
	CompanyID           uuid.UUID      `json:"company_id" db:"company_id"`
	PaymentType         string         `json:"payment_type" db:"payment_type"`
	CustomerID          *uuid.UUID     `json:"customer_id,omitempty" db:"customer_id"`
	SupplierID          *uuid.UUID     `json:"supplier_id,omitempty" db:"supplier_id"`
	Reference           string         `json:"reference" db:"reference"`
	PaymentDate         time.Time      `json:"payment_date" db:"payment_date"`
	Amount              decimal.Decimal `json:"amount" db:"amount"`
	PaymentMethod       string         `json:"payment_method" db:"payment_method"`
	TransactionReference *string        `json:"transaction_reference,omitempty" db:"transaction_reference"`
	Notes               *string        `json:"notes,omitempty" db:"notes"`
	CreatedAt           time.Time      `json:"created_at" db:"created_at"`
	CreatedBy           *uuid.UUID     `json:"created_by,omitempty" db:"created_by"`
	
	// Relations
	Customer    *Customer             `json:"customer,omitempty" db:"-"`
	Supplier    *Supplier             `json:"supplier,omitempty" db:"-"`
	Allocations []PaymentAllocation   `json:"allocations,omitempty" db:"-"`
}

// PaymentAllocation represents a payment allocation
type PaymentAllocation struct {
ID              uuid.UUID      `json:"id" db:"id"`
	PaymentID      uuid.UUID      `json:"payment_id" db:"payment_id"`
	InvoiceType    string         `json:"invoice_type" db:"invoice_type"`
	InvoiceID      uuid.UUID      `json:"invoice_id" db:"invoice_id"`
	AllocatedAmount decimal.Decimal `json:"allocated_amount" db:"allocated_amount"`
	CreatedAt      time.Time      `json:"created_at" db:"created_at"`
}

// TaxSetting represents a tax setting
type TaxSetting struct {
	ID         uuid.UUID      `json:"id" db:"id"`
	CompanyID  uuid.UUID      `json:"company_id" db:"company_id"`
	Name       string         `json:"name" db:"name"`
	Rate       decimal.Decimal `json:"rate" db:"rate"`
	IsDefault  bool           `json:"is_default" db:"is_default"`
	IsActive   bool           `json:"is_active" db:"is_active"`
	CreatedAt  time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt  time.Time      `json:"updated_at" db:"updated_at"`
}

// CompanySetting represents a company setting
type CompanySetting struct {
	ID           uuid.UUID  `json:"id" db:"id"`
	CompanyID    uuid.UUID  `json:"company_id" db:"company_id"`
	SettingKey   string     `json:"setting_key" db:"setting_key"`
	SettingValue *string    `json:"setting_value,omitempty" db:"setting_value"`
	UpdatedAt    time.Time  `json:"updated_at" db:"updated_at"`
}

// ActivityLog represents an activity log
type ActivityLog struct {
	ID          uuid.UUID  `json:"id" db:"id"`
	CompanyID   uuid.UUID  `json:"company_id" db:"company_id"`
	UserID      *uuid.UUID `json:"user_id,omitempty" db:"user_id"`
	Action      string     `json:"action" db:"action"`
	EntityType  *string    `json:"entity_type,omitempty" db:"entity_type"`
	EntityID    *uuid.UUID `json:"entity_id,omitempty" db:"entity_id"`
	Description *string    `json:"description,omitempty" db:"description"`
	IPAddress   *string    `json:"ip_address,omitempty" db:"ip_address"`
	CreatedAt   time.Time  `json:"created_at" db:"created_at"`
	
	// Relations
	User *User `json:"user,omitempty" db:"-"`
}

// Request/Response DTOs
type LoginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

type LoginResponse struct {
	Token string `json:"token"`
	User  *User  `json:"user"`
}

type RegisterRequest struct {
	Username    string `json:"username" binding:"required"`
	Email       string `json:"email" binding:"required,email"`
	Password    string `json:"password" binding:"required,min=6"`
	FirstName   string `json:"first_name"`
	LastName    string `json:"last_name"`
	CompanyName string `json:"company_name" binding:"required"`
}

type PaginationRequest struct {
	Page     int    `form:"page" default:"1"`
	PageSize int    `form:"page_size" default:"20"`
	Search   string `form:"search"`
	SortBy   string `form:"sort_by"`
	SortDesc bool   `form:"sort_desc"`
}

type PaginationResponse struct {
	Total int64       `json:"total"`
	Page  int         `json:"page"`
	PageSize int      `json:"page_size"`
	Data  interface{} `json:"data"`
}

type DashboardStats struct {
	TodaySales         decimal.Decimal `json:"today_sales"`
	TotalSales         decimal.Decimal `json:"total_sales"`
	TotalPurchases     decimal.Decimal `json:"total_purchases"`
	TotalExpenses      decimal.Decimal `json:"total_expenses"`
	GrossProfit        decimal.Decimal `json:"gross_profit"`
	OperatingProfit    decimal.Decimal `json:"operating_profit"`
	CustomerOutstanding decimal.Decimal `json:"customer_outstanding"`
	SupplierOutstanding decimal.Decimal `json:"supplier_outstanding"`
	TotalProducts       int64           `json:"total_products"`
	InventoryValue     decimal.Decimal `json:"inventory_value"`
	LowStockCount      int64           `json:"low_stock_count"`
}

type RecentTransaction struct {
	ID        uuid.UUID `json:"id"`
	Type      string    `json:"type"`
	Number    string    `json:"number"`
	Date      time.Time `json:"date"`
	Amount    decimal.Decimal `json:"amount"`
	Status    string    `json:"status"`
	Entity    string    `json:"entity"`
}

type BestSellingProduct struct {
	ProductID   uuid.UUID      `json:"product_id"`
	ProductName string         `json:"product_name"`
	Quantity    decimal.Decimal `json:"quantity"`
	Revenue     decimal.Decimal `json:"revenue"`
}

type MonthlyData struct {
	Month     string         `json:"month"`
	Sales     decimal.Decimal `json:"sales"`
	Expenses  decimal.Decimal `json:"expenses"`
}

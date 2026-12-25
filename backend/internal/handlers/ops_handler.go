package handlers

import (
	"erp-backend/internal/middleware"
	"erp-backend/internal/services"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type OpsHandler struct {
	opsService *services.OpsService
}

func NewOpsHandler() *OpsHandler {
	return &OpsHandler{opsService: services.NewOpsService()}
}

// --- Departments ---

func (h *OpsHandler) ListDepartments(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	list, err := h.opsService.ListDepartments(c.Request.Context(), companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, list)
}

func (h *OpsHandler) CreateDepartment(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	var req struct {
		Name        string  `json:"name" binding:"required"`
		Code        *string `json:"code"`
		ManagerName *string `json:"manager_name"`
		Description *string `json:"description"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	d, err := h.opsService.CreateDepartment(c.Request.Context(), companyID, req.Name, req.Code, req.ManagerName, req.Description)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, d)
}

func (h *OpsHandler) UpdateDepartment(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ID"})
		return
	}
	var req struct {
		Name        string  `json:"name" binding:"required"`
		Code        *string `json:"code"`
		ManagerName *string `json:"manager_name"`
		Description *string `json:"description"`
		IsActive    bool    `json:"is_active"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	d, err := h.opsService.UpdateDepartment(c.Request.Context(), companyID, id, req.Name, req.Code, req.ManagerName, req.Description, req.IsActive)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, d)
}

func (h *OpsHandler) DeleteDepartment(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ID"})
		return
	}
	if err := h.opsService.DeleteDepartment(c.Request.Context(), companyID, id); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

// --- Teams ---

func (h *OpsHandler) ListTeams(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	list, err := h.opsService.ListTeams(c.Request.Context(), companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, list)
}

func (h *OpsHandler) CreateTeam(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	var req struct {
		DepartmentID *uuid.UUID `json:"department_id"`
		Name         string     `json:"name" binding:"required"`
		Code         *string    `json:"code"`
		LeadName     *string    `json:"lead_name"`
		Description  *string    `json:"description"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	t, err := h.opsService.CreateTeam(c.Request.Context(), companyID, req.DepartmentID, req.Name, req.Code, req.LeadName, req.Description)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, t)
}

func (h *OpsHandler) UpdateTeam(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ID"})
		return
	}
	var req struct {
		DepartmentID *uuid.UUID `json:"department_id"`
		Name         string     `json:"name" binding:"required"`
		Code         *string    `json:"code"`
		LeadName     *string    `json:"lead_name"`
		Description  *string    `json:"description"`
		IsActive     bool       `json:"is_active"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	t, err := h.opsService.UpdateTeam(c.Request.Context(), companyID, id, req.DepartmentID, req.Name, req.Code, req.LeadName, req.Description, req.IsActive)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, t)
}

func (h *OpsHandler) DeleteTeam(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ID"})
		return
	}
	if err := h.opsService.DeleteTeam(c.Request.Context(), companyID, id); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

// --- TaskHive ---

func (h *OpsHandler) ListTasks(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	list, err := h.opsService.ListTasks(c.Request.Context(), companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, list)
}

func (h *OpsHandler) CreateTask(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	userID := c.MustGet("user_id").(uuid.UUID)
	var req struct {
		TeamID      *uuid.UUID `json:"team_id"`
		AssignedTo  *uuid.UUID `json:"assigned_to"`
		Title       string     `json:"title" binding:"required"`
		Description *string    `json:"description"`
		Priority    string     `json:"priority"`
		Status      string     `json:"status"`
		DueDate     *string    `json:"due_date"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	t, err := h.opsService.CreateTask(c.Request.Context(), companyID, userID, req.TeamID, req.AssignedTo, req.Title, req.Description, req.Priority, req.Status, req.DueDate)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, t)
}

func (h *OpsHandler) UpdateTaskStatus(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ID"})
		return
	}
	var req struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := h.opsService.UpdateTaskStatus(c.Request.Context(), companyID, id, req.Status); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

func (h *OpsHandler) DeleteTask(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ID"})
		return
	}
	if err := h.opsService.DeleteTask(c.Request.Context(), companyID, id); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

// --- KPIs ---

func (h *OpsHandler) ListKPIs(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	list, err := h.opsService.ListKPIs(c.Request.Context(), companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, list)
}

func (h *OpsHandler) CreateKPI(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	var req struct {
		DepartmentID *uuid.UUID      `json:"department_id"`
		Title        string          `json:"title" binding:"required"`
		MetricUnit   string          `json:"metric_unit"`
		TargetValue  decimal.Decimal `json:"target_value"`
		CurrentValue decimal.Decimal `json:"current_value"`
		Period       string          `json:"period"`
		OwnerName    *string         `json:"owner_name"`
		Status       string          `json:"status"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	k, err := h.opsService.CreateKPI(c.Request.Context(), companyID, req.DepartmentID, req.Title, req.MetricUnit, req.TargetValue, req.CurrentValue, req.Period, req.OwnerName, req.Status)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, k)
}

func (h *OpsHandler) UpdateKPIProgress(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ID"})
		return
	}
	var req struct {
		CurrentValue decimal.Decimal `json:"current_value"`
		Status       string          `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := h.opsService.UpdateKPIProgress(c.Request.Context(), companyID, id, req.CurrentValue, req.Status); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

func (h *OpsHandler) DeleteKPI(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ID"})
		return
	}
	if err := h.opsService.DeleteKPI(c.Request.Context(), companyID, id); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

// --- Feedback ---

func (h *OpsHandler) ListFeedback(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	list, err := h.opsService.ListFeedback(c.Request.Context(), companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, list)
}

func (h *OpsHandler) CreateFeedback(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	userID := c.MustGet("user_id").(uuid.UUID)
	var req struct {
		Category string `json:"category"`
		Subject  string `json:"subject" binding:"required"`
		Message  string `json:"message" binding:"required"`
		Rating   int    `json:"rating"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	f, err := h.opsService.CreateFeedback(c.Request.Context(), companyID, userID, req.Category, req.Subject, req.Message, req.Rating)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, f)
}

func (h *OpsHandler) UpdateFeedbackStatus(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ID"})
		return
	}
	var req struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := h.opsService.UpdateFeedbackStatus(c.Request.Context(), companyID, id, req.Status); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

func (h *OpsHandler) DeleteFeedback(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ID"})
		return
	}
	if err := h.opsService.DeleteFeedback(c.Request.Context(), companyID, id); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

// --- Flags ---

func (h *OpsHandler) ListFlags(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	list, err := h.opsService.ListFlags(c.Request.Context(), companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, list)
}

func (h *OpsHandler) CreateFlag(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	userID := c.MustGet("user_id").(uuid.UUID)
	var req struct {
		Title       string  `json:"title" binding:"required"`
		Severity    string  `json:"severity"`
		Module      string  `json:"module"`
		Description *string `json:"description"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	f, err := h.opsService.CreateFlag(c.Request.Context(), companyID, userID, req.Title, req.Severity, req.Module, req.Description)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, f)
}

func (h *OpsHandler) UpdateFlagStatus(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ID"})
		return
	}
	var req struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := h.opsService.UpdateFlagStatus(c.Request.Context(), companyID, id, req.Status); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

func (h *OpsHandler) DeleteFlag(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ID"})
		return
	}
	if err := h.opsService.DeleteFlag(c.Request.Context(), companyID, id); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

// --- Companies ---

func (h *OpsHandler) ListCompanies(c *gin.Context) {
	list, err := h.opsService.ListCompanies(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, list)
}

func (h *OpsHandler) CreateCompany(c *gin.Context) {
	var req struct {
		Name            string  `json:"name" binding:"required"`
		Email           *string `json:"email"`
		Phone           *string `json:"phone"`
		DefaultCurrency string  `json:"default_currency"`
		InvoicePrefix   string  `json:"invoice_prefix"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	comp, err := h.opsService.CreateCompany(c.Request.Context(), req.Name, req.Email, req.Phone, req.DefaultCurrency, req.InvoicePrefix)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, comp)
}

func (h *OpsHandler) SwitchCompany(c *gin.Context) {
	userID := c.MustGet("user_id").(uuid.UUID)
	targetID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid company ID"})
		return
	}
	if err := h.opsService.SwitchUserCompany(c.Request.Context(), userID, targetID); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	middleware.InvalidateUserCache(userID)
	c.JSON(http.StatusOK, gin.H{"message": "switched company", "company_id": targetID})
}

// --- Audit Trail ---

func (h *OpsHandler) ListAuditTrail(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	list, err := h.opsService.ListAuditTrail(c.Request.Context(), companyID, 100)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, list)
}

package handlers

import (
	"erp-backend/internal/services"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type DashboardHandler struct {
	dashboardService *services.DashboardService
}

func NewDashboardHandler() *DashboardHandler {
	return &DashboardHandler{
		dashboardService: services.NewDashboardService(),
	}
}

func (h *DashboardHandler) GetDashboardStats(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	
	startDateStr := c.Query("start_date")
	endDateStr := c.Query("end_date")
	
	var startDate, endDate time.Time
	var err error
	
	if startDateStr != "" {
		startDate, err = time.Parse("2006-01-02", startDateStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid start_date format"})
			return
		}
	}
	
	if endDateStr != "" {
		endDate, err = time.Parse("2006-01-02", endDateStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid end_date format"})
			return
		}
	}

	stats, err := h.dashboardService.GetDashboardStats(c.Request.Context(), companyID, startDate, endDate)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, stats)
}

func (h *DashboardHandler) GetRecentTransactions(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))

	transactions, err := h.dashboardService.GetRecentTransactions(c.Request.Context(), companyID, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, transactions)
}

func (h *DashboardHandler) GetBestSellingProducts(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	
	startDateStr := c.Query("start_date")
	endDateStr := c.Query("end_date")
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))
	
	var startDate, endDate time.Time
	var err error
	
	if startDateStr != "" {
		startDate, err = time.Parse("2006-01-02", startDateStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid start_date format"})
			return
		}
	}
	
	if endDateStr != "" {
		endDate, err = time.Parse("2006-01-02", endDateStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid end_date format"})
			return
		}
	}

	products, err := h.dashboardService.GetBestSellingProducts(c.Request.Context(), companyID, startDate, endDate, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, products)
}

func (h *DashboardHandler) GetMonthlyData(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	
	year, _ := strconv.Atoi(c.DefaultQuery("year", strconv.Itoa(time.Now().Year())))

	data, err := h.dashboardService.GetMonthlyData(c.Request.Context(), companyID, year)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, data)
}

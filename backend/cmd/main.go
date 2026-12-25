package main

import (
	"context"
	"erp-backend/internal/config"
	"erp-backend/internal/database"
	"erp-backend/internal/handlers"
	"erp-backend/internal/middleware"
	"log"
	"os"

	"github.com/gin-gonic/gin"
)

func main() {
	cfg := config.Load()

	// Initialize database
	if err := database.Init(cfg); err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}
	defer database.Close()

	// Seed default roles, HR_MANAGER permissions, and role-based user accounts
	if err := database.SeedDefaults(context.Background()); err != nil {
		log.Fatalf("Failed to seed default data: %v", err)
	}

	// Set Gin mode
	if cfg.Environment == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.Default()

	// CORS middleware
	r.Use(func(c *gin.Context) {
		origin := c.GetHeader("Origin")
		if origin != "" {
			c.Writer.Header().Set("Access-Control-Allow-Origin", origin)
			c.Writer.Header().Set("Vary", "Origin")
		} else {
			c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		}
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE, PATCH")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	})

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	// Public routes
	authHandler := handlers.NewAuthHandler()
	public := r.Group("/api/auth")
	{
		public.POST("/register", authHandler.Register)
		public.POST("/login", authHandler.Login)
		public.POST("/forgot-password", authHandler.ForgotPassword)
	}

	// Protected routes
	protected := r.Group("/api")
	protected.Use(middleware.AuthMiddleware())
	{
		// Auth
		auth := protected.Group("/auth")
		{
			auth.GET("/me", authHandler.Me)
			auth.GET("/settings", authHandler.GetCompanySettings)
			auth.PUT("/settings", authHandler.UpdateCompanySettings)
			auth.PUT("/password", authHandler.ChangePassword)
		}

		// Dashboard
		dashboardHandler := handlers.NewDashboardHandler()
		dashboard := protected.Group("/dashboard")
		{
			dashboard.GET("/stats", dashboardHandler.GetDashboardStats)
			dashboard.GET("/transactions", dashboardHandler.GetRecentTransactions)
			dashboard.GET("/best-selling", dashboardHandler.GetBestSellingProducts)
			dashboard.GET("/monthly", dashboardHandler.GetMonthlyData)
		}

		// Products
		productHandler := handlers.NewProductHandler()
		categoryHandler := handlers.NewCategoryHandler()
		products := protected.Group("/products")
		products.Use(middleware.RequirePermission("products.view"))
		{
			products.POST("", middleware.RequirePermission("products.create"), productHandler.CreateProduct)
			products.GET("", productHandler.ListProducts)
			products.GET("/low-stock", productHandler.GetLowStockProducts)
			products.GET("/:id", productHandler.GetProduct)
			products.PUT("/:id", middleware.RequirePermission("products.edit"), productHandler.UpdateProduct)
			products.DELETE("/:id", middleware.RequirePermission("products.delete"), productHandler.ArchiveProduct)
			products.POST("/:id/adjust-stock", middleware.RequirePermission("stock.adjust"), productHandler.AdjustStock)
			products.GET("/:id/movements", middleware.RequirePermission("stock.movements"), productHandler.GetStockMovements)
		}

		// Categories
		categories := protected.Group("/categories")
		categories.Use(middleware.RequirePermission("categories.view"))
		{
			categories.POST("", middleware.RequirePermission("categories.create"), categoryHandler.CreateCategory)
			categories.GET("", categoryHandler.ListCategories)
			categories.GET("/:id", categoryHandler.GetCategory)
			categories.PUT("/:id", middleware.RequirePermission("categories.edit"), categoryHandler.UpdateCategory)
			categories.DELETE("/:id", middleware.RequirePermission("categories.delete"), categoryHandler.ArchiveCategory)
		}

		// Customers
		customerHandler := handlers.NewCustomerHandler()
		customers := protected.Group("/customers")
		customers.Use(middleware.RequirePermission("customers.view"))
		{
			customers.POST("", middleware.RequirePermission("customers.create"), customerHandler.CreateCustomer)
			customers.GET("", customerHandler.ListCustomers)
			customers.GET("/:id", customerHandler.GetCustomer)
			customers.PUT("/:id", middleware.RequirePermission("customers.edit"), customerHandler.UpdateCustomer)
			customers.DELETE("/:id", middleware.RequirePermission("customers.delete"), customerHandler.ArchiveCustomer)
		}

		// Suppliers
		supplierHandler := handlers.NewSupplierHandler()
		suppliers := protected.Group("/suppliers")
		suppliers.Use(middleware.RequirePermission("suppliers.view"))
		{
			suppliers.POST("", middleware.RequirePermission("suppliers.create"), supplierHandler.CreateSupplier)
			suppliers.GET("", supplierHandler.ListSuppliers)
			suppliers.GET("/:id", supplierHandler.GetSupplier)
			suppliers.PUT("/:id", middleware.RequirePermission("suppliers.edit"), supplierHandler.UpdateSupplier)
			suppliers.DELETE("/:id", middleware.RequirePermission("suppliers.delete"), supplierHandler.ArchiveSupplier)
		}

		// Sales
		salesHandler := handlers.NewSalesHandler()
		sales := protected.Group("/sales")
		sales.Use(middleware.RequirePermission("sales.view"))
		{
			sales.POST("", middleware.RequirePermission("sales.create"), salesHandler.CreateSalesInvoice)
			sales.GET("", salesHandler.ListSalesInvoices)
			sales.GET("/:id", salesHandler.GetSalesInvoice)
			sales.POST("/:id/confirm", middleware.RequirePermission("sales.edit"), salesHandler.ConfirmSalesInvoice)
			sales.POST("/returns", middleware.RequirePermission("sales.returns"), salesHandler.ProcessSalesReturn)
		}

		// Purchases
		purchaseHandler := handlers.NewPurchaseHandler()
		purchases := protected.Group("/purchases")
		purchases.Use(middleware.RequirePermission("purchases.view"))
		{
			purchases.POST("", middleware.RequirePermission("purchases.create"), purchaseHandler.CreatePurchaseInvoice)
			purchases.GET("", purchaseHandler.ListPurchaseInvoices)
			purchases.GET("/:id", purchaseHandler.GetPurchaseInvoice)
			purchases.POST("/:id/confirm", middleware.RequirePermission("purchases.edit"), purchaseHandler.ConfirmPurchaseInvoice)
			purchases.POST("/returns", middleware.RequirePermission("purchases.returns"), purchaseHandler.ProcessPurchaseReturn)
		}

		// Payments
		paymentHandler := handlers.NewPaymentHandler()
		payments := protected.Group("/payments")
		payments.Use(middleware.RequirePermission("payments.view"))
		{
			payments.POST("", middleware.RequirePermission("payments.create"), paymentHandler.CreatePayment)
			payments.GET("", paymentHandler.ListPayments)
			payments.GET("/:id", paymentHandler.GetPayment)
		}

		// Expenses
		expenseHandler := handlers.NewExpenseHandler()
		expenses := protected.Group("/expenses")
		expenses.Use(middleware.RequirePermission("expenses.view"))
		{
			expenses.POST("", middleware.RequirePermission("expenses.create"), expenseHandler.CreateExpense)
			expenses.GET("", expenseHandler.ListExpenses)
			expenses.GET("/:id", expenseHandler.GetExpense)
			expenses.GET("/categories", expenseHandler.GetExpenseCategories)
			expenses.POST("/categories", expenseHandler.CreateExpenseCategory)
		}

		// Users & Roles (Admin)
		userHandler := handlers.NewUserHandler()
		users := protected.Group("/users")
		users.Use(middleware.RequirePermission("users.view"))
		{
			users.GET("", userHandler.ListUsers)
			users.POST("", middleware.RequirePermission("users.create"), userHandler.CreateUser)
			users.PUT("/:id", middleware.RequirePermission("users.edit"), userHandler.UpdateUser)
		}
		protected.GET("/roles", middleware.RequirePermission("users.view"), userHandler.ListRoles)

		// HR (Admin & Manager)
		hrHandler := handlers.NewHRHandler()
		hr := protected.Group("/hr")
		hr.Use(middleware.RequirePermission("hr.view"))
		{
			hr.GET("/employees", hrHandler.ListEmployees)
			hr.POST("/employees", middleware.RequirePermission("hr.create"), hrHandler.CreateEmployee)
			hr.PUT("/employees/:id", middleware.RequirePermission("hr.edit"), hrHandler.UpdateEmployee)
			hr.DELETE("/employees/:id", middleware.RequirePermission("hr.delete"), hrHandler.ArchiveEmployee)

			hr.GET("/attendance", hrHandler.ListAttendance)
			hr.POST("/attendance", middleware.RequirePermission("hr.create"), hrHandler.RecordAttendance)

			hr.GET("/leaves", hrHandler.ListLeaveRequests)
			hr.POST("/leaves", middleware.RequirePermission("hr.create"), hrHandler.CreateLeaveRequest)
			hr.PUT("/leaves/:id", middleware.RequirePermission("hr.edit"), hrHandler.UpdateLeaveStatus)
		}

		// CRM (Admin, CRM Manager & Manager)
		crmHandler := handlers.NewCRMHandler()
		crm := protected.Group("/crm")
		crm.Use(middleware.RequirePermission("crm.view"))
		{
			crm.GET("/summary", crmHandler.GetSummary)
			crm.GET("/assignees", crmHandler.ListAssignees)
			crm.GET("/leads", crmHandler.ListLeads)
			crm.POST("/leads", middleware.RequirePermission("crm.create"), crmHandler.CreateLead)
			crm.PUT("/leads/:id", middleware.RequirePermission("crm.edit"), crmHandler.UpdateLead)
			crm.DELETE("/leads/:id", middleware.RequirePermission("crm.delete"), crmHandler.ArchiveLead)
			crm.POST("/leads/:id/convert", middleware.RequirePermission("crm.edit"), crmHandler.ConvertLead)
			crm.GET("/leads/:id/activities", crmHandler.ListActivities)
			crm.POST("/activities", middleware.RequirePermission("crm.create"), crmHandler.CreateActivity)
			crm.PUT("/activities/:id/toggle", middleware.RequirePermission("crm.edit"), crmHandler.ToggleActivity)
			crm.GET("/quotes", crmHandler.ListQuotes)
			crm.POST("/quotes", middleware.RequirePermission("crm.create"), crmHandler.CreateQuote)
			crm.PUT("/quotes/:id/status", middleware.RequirePermission("crm.edit"), crmHandler.UpdateQuoteStatus)
			crm.GET("/approvals", crmHandler.ListApprovals)
			crm.POST("/approvals", middleware.RequirePermission("crm.create"), crmHandler.CreateApproval)
			crm.PUT("/approvals/:id/status", middleware.RequirePermission("crm.edit"), crmHandler.UpdateApprovalStatus)
		}

		// Operations Suite (Departments, Teams, TaskHive, KPIs, Feedback, Flags)
		opsHandler := handlers.NewOpsHandler()
		ops := protected.Group("/ops")
		{
			ops.GET("/departments", opsHandler.ListDepartments)
			ops.POST("/departments", opsHandler.CreateDepartment)
			ops.PUT("/departments/:id", opsHandler.UpdateDepartment)
			ops.DELETE("/departments/:id", opsHandler.DeleteDepartment)

			ops.GET("/teams", opsHandler.ListTeams)
			ops.POST("/teams", opsHandler.CreateTeam)
			ops.PUT("/teams/:id", opsHandler.UpdateTeam)
			ops.DELETE("/teams/:id", opsHandler.DeleteTeam)

			ops.GET("/tasks", opsHandler.ListTasks)
			ops.POST("/tasks", opsHandler.CreateTask)
			ops.PUT("/tasks/:id/status", opsHandler.UpdateTaskStatus)
			ops.DELETE("/tasks/:id", opsHandler.DeleteTask)

			ops.GET("/kpis", opsHandler.ListKPIs)
			ops.POST("/kpis", opsHandler.CreateKPI)
			ops.PUT("/kpis/:id", opsHandler.UpdateKPIProgress)
			ops.DELETE("/kpis/:id", opsHandler.DeleteKPI)

			ops.GET("/feedback", opsHandler.ListFeedback)
			ops.POST("/feedback", opsHandler.CreateFeedback)
			ops.PUT("/feedback/:id/status", opsHandler.UpdateFeedbackStatus)
			ops.DELETE("/feedback/:id", opsHandler.DeleteFeedback)

			ops.GET("/flags", opsHandler.ListFlags)
			ops.POST("/flags", opsHandler.CreateFlag)
			ops.PUT("/flags/:id/status", opsHandler.UpdateFlagStatus)
			ops.DELETE("/flags/:id", opsHandler.DeleteFlag)

			ops.GET("/companies", opsHandler.ListCompanies)
			ops.POST("/companies", middleware.RequirePermission("users.view"), opsHandler.CreateCompany)
			ops.POST("/companies/:id/switch", middleware.RequirePermission("users.view"), opsHandler.SwitchCompany)
			ops.GET("/audit", middleware.RequirePermission("users.view"), opsHandler.ListAuditTrail)
		}
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = cfg.ServerPort
	}

	log.Printf("Server starting on port %s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

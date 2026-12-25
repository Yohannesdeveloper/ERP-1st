function getApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    if (!envUrl || envUrl.includes('localhost') || envUrl.includes('127.0.0.1')) {
      return '/api';
    }
  }
  return envUrl || 'http://localhost:8080/api';
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  company_name: string;
}

export interface User {
  id: string;
  company_id: string;
  role_id: string;
  username: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  is_active: boolean;
  role?: {
    id: string;
    name: string;
  };
}

export interface LoginResponse {
  token: string;
  user: User;
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
    }
  }

  getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return this.token;
  }

  clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
  }

  private async request<T = unknown>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(new Error('Request timed out')), 20000);

    try {
      const response = await fetch(`${getApiBaseUrl()}${endpoint}`, {
        ...options,
        headers,
        signal: options.signal ?? controller.signal,
      });

      if (!response.ok) {
        if (response.status === 401 && typeof window !== 'undefined' && !endpoint.startsWith('/auth/login') && !endpoint.startsWith('/auth/register')) {
          this.clearToken();
          localStorage.removeItem('erp_user');
          window.dispatchEvent(new Event('erp:unauthorized'));
        }
        const error = await response.json().catch(() => ({
          error: `Request failed (HTTP ${response.status})`,
        }));
        const err = new Error(error.error || `Request failed (HTTP ${response.status})`) as Error & { status?: number };
        err.status = response.status;
        throw err;
      }

      return response.json();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async get<T = unknown>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  async post<T = unknown>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async put<T = unknown>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  // Auth
  async login(data: LoginRequest): Promise<LoginResponse> {
    return this.post<LoginResponse>('/auth/login', data);
  }

  async register(data: RegisterRequest): Promise<LoginResponse> {
    return this.post<LoginResponse>('/auth/register', data);
  }

  async me(): Promise<User> {
    return this.get<User>('/auth/me');
  }

  async forgotPassword(identifier: string) {
    return this.post<{ message?: string }>('/auth/forgot-password', { identifier });
  }

  async getCompanySettings() {
    return this.get<Record<string, string>>('/auth/settings');
  }

  async updateCompanySettings(data: Record<string, unknown>) {
    return this.put('/auth/settings', data);
  }

  async changePassword(data: { current_password: string; new_password: string }) {
    return this.put('/auth/password', data);
  }

  // Dashboard
  async getDashboardStats<T = Record<string, unknown>>(startDate?: string, endDate?: string) {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    const query = params.toString();
    return this.get<T>(`/dashboard/stats${query ? `?${query}` : ''}`);
  }

  async getRecentTransactions(limit = 10) {
    const res = await this.get(`/dashboard/transactions?limit=${limit}`);
    return Array.isArray(res) ? res : [];
  }

  async getBestSellingProducts(startDate?: string, endDate?: string, limit = 10) {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    params.append('limit', limit.toString());
    const res = await this.get(`/dashboard/best-selling?${params.toString()}`);
    return Array.isArray(res) ? res : [];
  }

  async getMonthlyData(year?: number) {
    const query = year ? `?year=${year}` : '';
    const res = await this.get(`/dashboard/monthly${query}`);
    return Array.isArray(res) ? res : [];
  }

  // Products
  async getProducts<T = Record<string, unknown>>(params?: { search?: string; page?: number; page_size?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.page_size) query.append('page_size', params.page_size.toString());
    return this.get<{ data?: T[] }>(`/products${query ? `?${query.toString()}` : ''}`);
  }

  async getProduct(id: string) {
    return this.get(`/products/${id}`);
  }

  async createProduct(data: unknown) {
    return this.post('/products', data);
  }

  async updateProduct(id: string, data: unknown) {
    return this.put(`/products/${id}`, data);
  }

  async archiveProduct(id: string) {
    return this.delete(`/products/${id}`);
  }

  async getLowStockProducts() {
    return this.get('/products/low-stock');
  }

  async adjustStock(productId: string, data: unknown) {
    return this.post(`/products/${productId}/adjust-stock`, data);
  }

  async getStockMovements<T = Record<string, unknown>>(productId: string, page = 1, pageSize = 20) {
    return this.get<{ data?: T[] }>(`/products/${productId}/movements?page=${page}&page_size=${pageSize}`);
  }

  // Categories
  async getCategories<T = Record<string, unknown>>() {
    return this.get<T[]>('/categories');
  }

  async getCategory(id: string) {
    return this.get(`/categories/${id}`);
  }

  async createCategory(data: unknown) {
    return this.post('/categories', data);
  }

  async updateCategory(id: string, data: unknown) {
    return this.put(`/categories/${id}`, data);
  }

  async archiveCategory(id: string) {
    return this.delete(`/categories/${id}`);
  }

  // Customers
  async getCustomers<T = Record<string, unknown>>(params?: { search?: string; page?: number; page_size?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.page_size) query.append('page_size', params.page_size.toString());
    return this.get<{ data?: T[] }>(`/customers${query ? `?${query.toString()}` : ''}`);
  }

  async getCustomer(id: string) {
    return this.get(`/customers/${id}`);
  }

  async createCustomer(data: unknown) {
    return this.post('/customers', data);
  }

  async updateCustomer(id: string, data: unknown) {
    return this.put(`/customers/${id}`, data);
  }

  async archiveCustomer(id: string) {
    return this.delete(`/customers/${id}`);
  }

  // Suppliers
  async getSuppliers<T = Record<string, unknown>>(params?: { search?: string; page?: number; page_size?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.page_size) query.append('page_size', params.page_size.toString());
    return this.get<{ data?: T[] }>(`/suppliers${query ? `?${query.toString()}` : ''}`);
  }

  async getSupplier(id: string) {
    return this.get(`/suppliers/${id}`);
  }

  async createSupplier(data: unknown) {
    return this.post('/suppliers', data);
  }

  async updateSupplier(id: string, data: unknown) {
    return this.put(`/suppliers/${id}`, data);
  }

  async archiveSupplier(id: string) {
    return this.delete(`/suppliers/${id}`);
  }

  // Sales
  async getSalesInvoices<T = Record<string, unknown>>(params?: { search?: string; page?: number; page_size?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.page_size) query.append('page_size', params.page_size.toString());
    return this.get<{ data?: T[] }>(`/sales${query ? `?${query.toString()}` : ''}`);
  }

  async getSalesInvoice<T = Record<string, unknown>>(id: string) {
    return this.get<T>(`/sales/${id}`);
  }

  async createSalesInvoice(data: unknown) {
    return this.post('/sales', data);
  }

  async confirmSalesInvoice(id: string) {
    return this.post(`/sales/${id}/confirm`);
  }

  async createSalesReturn(data: unknown) {
    return this.post('/sales/returns', data);
  }

  // Purchases
  async getPurchaseInvoices<T = Record<string, unknown>>(params?: { search?: string; page?: number; page_size?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.page_size) query.append('page_size', params.page_size.toString());
    return this.get<{ data?: T[] }>(`/purchases${query ? `?${query.toString()}` : ''}`);
  }

  async getPurchaseInvoice<T = Record<string, unknown>>(id: string) {
    return this.get<T>(`/purchases/${id}`);
  }

  async createPurchaseInvoice(data: unknown) {
    return this.post('/purchases', data);
  }

  async confirmPurchaseInvoice(id: string) {
    return this.post(`/purchases/${id}/confirm`);
  }

  async createPurchaseReturn(data: unknown) {
    return this.post('/purchases/returns', data);
  }

  // Payments
  async getPayments<T = Record<string, unknown>>(page = 1, pageSize = 20) {
    return this.get<{ data?: T[] }>(`/payments?page=${page}&page_size=${pageSize}`);
  }

  async createPayment(data: unknown) {
    return this.post('/payments', data);
  }

  // Expenses
  async getExpenses<T = Record<string, unknown>>(params?: { search?: string; page?: number; page_size?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.page_size) query.append('page_size', params.page_size.toString());
    return this.get<{ data?: T[] }>(`/expenses${query ? `?${query.toString()}` : ''}`);
  }

  async getExpense(id: string) {
    return this.get(`/expenses/${id}`);
  }

  async createExpense(data: unknown) {
    return this.post('/expenses', data);
  }

  async getExpenseCategories<T = Record<string, unknown>>() {
    return this.get<T[]>('/expenses/categories');
  }

  async createExpenseCategory(data: unknown) {
    return this.post('/expenses/categories', data);
  }

  // Users & Roles (Admin)
  async getUsers() {
    return this.get<User[]>('/users');
  }

  async getRoles() {
    return this.get<Array<{ id: string; name: string; description?: string }>>('/roles');
  }

  async createUser(data: unknown) {
    return this.post('/users', data);
  }

  async updateUser(id: string, data: { role_id?: string; is_active?: boolean }) {
    return this.put(`/users/${id}`, data);
  }

  // HR
  async getEmployees<T = Record<string, unknown>>(search?: string) {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.get<T[]>(`/hr/employees${query}`);
  }

  async createEmployee(data: unknown) {
    return this.post('/hr/employees', data);
  }

  async updateEmployee(id: string, data: unknown) {
    return this.put(`/hr/employees/${id}`, data);
  }

  async archiveEmployee(id: string) {
    return this.delete(`/hr/employees/${id}`);
  }

  async getAttendance<T = Record<string, unknown>>() {
    return this.get<T[]>('/hr/attendance');
  }

  async recordAttendance(data: unknown) {
    return this.post('/hr/attendance', data);
  }

  async getLeaveRequests<T = Record<string, unknown>>() {
    return this.get<T[]>('/hr/leaves');
  }

  async createLeaveRequest(data: unknown) {
    return this.post('/hr/leaves', data);
  }

  async updateLeaveStatus(id: string, status: 'approved' | 'rejected') {
    return this.put(`/hr/leaves/${id}`, { status });
  }

  // CRM
  async getCRMSummary<T = Record<string, unknown>>() {
    return this.get<T>('/crm/summary');
  }

  async getCRMAssignees<T = Record<string, unknown>>() {
    const res = await this.get<T[]>('/crm/assignees');
    return Array.isArray(res) ? res : [];
  }

  async getCRMLeads<T = Record<string, unknown>>(params?: { stage?: string; search?: string; assigned_to?: string }) {
    const query = new URLSearchParams();
    if (params?.stage && params.stage !== 'all') query.append('stage', params.stage);
    if (params?.assigned_to && params.assigned_to !== 'all') query.append('assigned_to', params.assigned_to);
    if (params?.search) query.append('search', params.search);
    const res = await this.get<T[]>(`/crm/leads${query.toString() ? `?${query.toString()}` : ''}`);
    return Array.isArray(res) ? res : [];
  }

  async createCRMLead(data: unknown) {
    return this.post('/crm/leads', data);
  }

  async updateCRMLead(id: string, data: unknown) {
    return this.put(`/crm/leads/${id}`, data);
  }

  async archiveCRMLead(id: string) {
    return this.delete(`/crm/leads/${id}`);
  }

  async convertCRMLead(id: string) {
    return this.post(`/crm/leads/${id}/convert`);
  }

  async getCRMActivities<T = Record<string, unknown>>(leadId: string) {
    const res = await this.get<T[]>(`/crm/leads/${leadId}/activities`);
    return Array.isArray(res) ? res : [];
  }

  async createCRMActivity(data: unknown) {
    return this.post('/crm/activities', data);
  }

  async toggleCRMActivity(id: string) {
    return this.put(`/crm/activities/${id}/toggle`);
  }

  async getCRMQuotes<T = Record<string, unknown>>() {
    const res = await this.get<T[]>('/crm/quotes');
    return Array.isArray(res) ? res : [];
  }

  async createCRMQuote(data: unknown) {
    return this.post('/crm/quotes', data);
  }

  async updateCRMQuoteStatus(id: string, status: string) {
    return this.put(`/crm/quotes/${id}/status`, { status });
  }

  async getCRMApprovals<T = Record<string, unknown>>() {
    const res = await this.get<T[]>('/crm/approvals');
    return Array.isArray(res) ? res : [];
  }

  async createCRMApproval(data: unknown) {
    return this.post('/crm/approvals', data);
  }

  async updateCRMApprovalStatus(id: string, status: 'approved' | 'rejected') {
    return this.put(`/crm/approvals/${id}/status`, { status });
  }

  // Operations Suite (Departments, Teams, TaskHive, KPIs, Feedback, Flags)
  async getDepartments<T = Record<string, unknown>>() {
    const res = await this.get<T[]>('/ops/departments');
    return Array.isArray(res) ? res : [];
  }
  async createDepartment(data: unknown) { return this.post('/ops/departments', data); }
  async updateDepartment(id: string, data: unknown) { return this.put(`/ops/departments/${id}`, data); }
  async deleteDepartment(id: string) { return this.delete(`/ops/departments/${id}`); }

  async getTeams<T = Record<string, unknown>>() {
    const res = await this.get<T[]>('/ops/teams');
    return Array.isArray(res) ? res : [];
  }
  async createTeam(data: unknown) { return this.post('/ops/teams', data); }
  async updateTeam(id: string, data: unknown) { return this.put(`/ops/teams/${id}`, data); }
  async deleteTeam(id: string) { return this.delete(`/ops/teams/${id}`); }

  async getTasks<T = Record<string, unknown>>() {
    const res = await this.get<T[]>('/ops/tasks');
    return Array.isArray(res) ? res : [];
  }
  async createTask(data: unknown) { return this.post('/ops/tasks', data); }
  async updateTaskStatus(id: string, status: string) { return this.put(`/ops/tasks/${id}/status`, { status }); }
  async deleteTask(id: string) { return this.delete(`/ops/tasks/${id}`); }

  async getKPIs<T = Record<string, unknown>>() {
    const res = await this.get<T[]>('/ops/kpis');
    return Array.isArray(res) ? res : [];
  }
  async createKPI(data: unknown) { return this.post('/ops/kpis', data); }
  async updateKPIProgress(id: string, data: { current_value: number; status: string }) { return this.put(`/ops/kpis/${id}`, data); }
  async deleteKPI(id: string) { return this.delete(`/ops/kpis/${id}`); }

  async getFeedback<T = Record<string, unknown>>() {
    const res = await this.get<T[]>('/ops/feedback');
    return Array.isArray(res) ? res : [];
  }
  async createFeedback(data: unknown) { return this.post('/ops/feedback', data); }
  async updateFeedbackStatus(id: string, status: string) { return this.put(`/ops/feedback/${id}`, { status }); }
  async deleteFeedback(id: string) { return this.delete(`/ops/feedback/${id}`); }

  async getFlags<T = Record<string, unknown>>() {
    const res = await this.get<T[]>('/ops/flags');
    return Array.isArray(res) ? res : [];
  }
  async createFlag(data: unknown) { return this.post('/ops/flags', data); }
  async updateFlagStatus(id: string, status: string) { return this.put(`/ops/flags/${id}`, { status }); }
  async deleteFlag(id: string) { return this.delete(`/ops/flags/${id}`); }

  async getCompanies<T = Record<string, unknown>>() {
    const res = await this.get<T[]>('/ops/companies');
    return Array.isArray(res) ? res : [];
  }
  async createCompany(data: unknown) { return this.post('/ops/companies', data); }
  async switchCompany(id: string) { return this.post(`/ops/companies/${id}/switch`); }

  async getAuditTrail<T = Record<string, unknown>>() {
    const res = await this.get<T[]>('/ops/audit');
    return Array.isArray(res) ? res : [];
  }
}

export const api = new ApiClient();

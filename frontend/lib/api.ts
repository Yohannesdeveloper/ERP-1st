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

  private async request<T = any>(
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
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${getApiBaseUrl()}${endpoint}`, {
        ...options,
        headers,
        signal: options.signal ?? controller.signal,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'An error occurred' }));
        const err = new Error(error.error || 'An error occurred') as Error & { status?: number };
        err.status = response.status;
        throw err;
      }

      return response.json();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async get<T = any>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  async post<T = any>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async put<T = any>(endpoint: string, data?: any): Promise<T> {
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

  async getCompanySettings() {
    return this.get('/auth/settings');
  }

  async updateCompanySettings(data: Record<string, any>) {
    return this.put('/auth/settings', data);
  }

  // Dashboard
  async getDashboardStats(startDate?: string, endDate?: string) {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    const query = params.toString();
    return this.get(`/dashboard/stats${query ? `?${query}` : ''}`);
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
  async getProducts(params?: { search?: string; page?: number; page_size?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.page_size) query.append('page_size', params.page_size.toString());
    return this.get(`/products${query ? `?${query.toString()}` : ''}`);
  }

  async getProduct(id: string) {
    return this.get(`/products/${id}`);
  }

  async createProduct(data: any) {
    return this.post('/products', data);
  }

  async updateProduct(id: string, data: any) {
    return this.put(`/products/${id}`, data);
  }

  async archiveProduct(id: string) {
    return this.delete(`/products/${id}`);
  }

  async getLowStockProducts() {
    return this.get('/products/low-stock');
  }

  async adjustStock(productId: string, data: any) {
    return this.post(`/products/${productId}/adjust-stock`, data);
  }

  async getStockMovements(productId: string, page = 1, pageSize = 20) {
    return this.get(`/products/${productId}/movements?page=${page}&page_size=${pageSize}`);
  }

  // Categories
  async getCategories() {
    return this.get('/categories');
  }

  async getCategory(id: string) {
    return this.get(`/categories/${id}`);
  }

  async createCategory(data: any) {
    return this.post('/categories', data);
  }

  async updateCategory(id: string, data: any) {
    return this.put(`/categories/${id}`, data);
  }

  async archiveCategory(id: string) {
    return this.delete(`/categories/${id}`);
  }

  // Customers
  async getCustomers(params?: { search?: string; page?: number; page_size?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.page_size) query.append('page_size', params.page_size.toString());
    return this.get(`/customers${query ? `?${query.toString()}` : ''}`);
  }

  async getCustomer(id: string) {
    return this.get(`/customers/${id}`);
  }

  async createCustomer(data: any) {
    return this.post('/customers', data);
  }

  async updateCustomer(id: string, data: any) {
    return this.put(`/customers/${id}`, data);
  }

  async archiveCustomer(id: string) {
    return this.delete(`/customers/${id}`);
  }

  // Suppliers
  async getSuppliers(params?: { search?: string; page?: number; page_size?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.page_size) query.append('page_size', params.page_size.toString());
    return this.get(`/suppliers${query ? `?${query.toString()}` : ''}`);
  }

  async getSupplier(id: string) {
    return this.get(`/suppliers/${id}`);
  }

  async createSupplier(data: any) {
    return this.post('/suppliers', data);
  }

  async updateSupplier(id: string, data: any) {
    return this.put(`/suppliers/${id}`, data);
  }

  async archiveSupplier(id: string) {
    return this.delete(`/suppliers/${id}`);
  }

  // Sales
  async getSalesInvoices(params?: { search?: string; page?: number; page_size?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.page_size) query.append('page_size', params.page_size.toString());
    return this.get(`/sales${query ? `?${query.toString()}` : ''}`);
  }

  async getSalesInvoice(id: string) {
    return this.get(`/sales/${id}`);
  }

  async createSalesInvoice(data: any) {
    return this.post('/sales', data);
  }

  async confirmSalesInvoice(id: string) {
    return this.post(`/sales/${id}/confirm`);
  }

  // Purchases
  async getPurchaseInvoices(params?: { search?: string; page?: number; page_size?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.page_size) query.append('page_size', params.page_size.toString());
    return this.get(`/purchases${query ? `?${query.toString()}` : ''}`);
  }

  async getPurchaseInvoice(id: string) {
    return this.get(`/purchases/${id}`);
  }

  async createPurchaseInvoice(data: any) {
    return this.post('/purchases', data);
  }

  async confirmPurchaseInvoice(id: string) {
    return this.post(`/purchases/${id}/confirm`);
  }

  // Payments
  async getPayments(page = 1, pageSize = 20) {
    return this.get(`/payments?page=${page}&page_size=${pageSize}`);
  }

  async createPayment(data: any) {
    return this.post('/payments', data);
  }

  // Expenses
  async getExpenses(params?: { search?: string; page?: number; page_size?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.page_size) query.append('page_size', params.page_size.toString());
    return this.get(`/expenses${query ? `?${query.toString()}` : ''}`);
  }

  async getExpense(id: string) {
    return this.get(`/expenses/${id}`);
  }

  async createExpense(data: any) {
    return this.post('/expenses', data);
  }

  async getExpenseCategories() {
    return this.get('/expenses/categories');
  }

  async createExpenseCategory(data: any) {
    return this.post('/expenses/categories', data);
  }

  // Users & Roles (Admin)
  async getUsers() {
    return this.get<User[]>('/users');
  }

  async getRoles() {
    return this.get<Array<{ id: string; name: string; description?: string }>>('/roles');
  }

  async createUser(data: any) {
    return this.post('/users', data);
  }

  async updateUser(id: string, data: { role_id?: string; is_active?: boolean }) {
    return this.put(`/users/${id}`, data);
  }

  // HR
  async getEmployees(search?: string) {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.get<any[]>(`/hr/employees${query}`);
  }

  async createEmployee(data: any) {
    return this.post('/hr/employees', data);
  }

  async updateEmployee(id: string, data: any) {
    return this.put(`/hr/employees/${id}`, data);
  }

  async archiveEmployee(id: string) {
    return this.delete(`/hr/employees/${id}`);
  }

  async getAttendance() {
    return this.get<any[]>('/hr/attendance');
  }

  async recordAttendance(data: any) {
    return this.post('/hr/attendance', data);
  }

  async getLeaveRequests() {
    return this.get<any[]>('/hr/leaves');
  }

  async createLeaveRequest(data: any) {
    return this.post('/hr/leaves', data);
  }

  async updateLeaveStatus(id: string, status: 'approved' | 'rejected') {
    return this.put(`/hr/leaves/${id}`, { status });
  }
}

export const api = new ApiClient();

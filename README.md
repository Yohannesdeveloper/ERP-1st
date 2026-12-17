# Modern ERP System V1

A complete, functional, modern ERP (Enterprise Resource Planning) system for small and medium-sized businesses.

## Features

- **Dashboard**: Real-time business statistics, charts, and recent transactions
- **Products & Inventory**: Product management, categories, stock adjustments, stock movements
- **Sales**: Sales invoices, customer management, sales returns
- **Purchases**: Purchase invoices, supplier management, purchase returns
- **Payments**: Customer payments, supplier payments, payment history
- **Expenses**: Expense tracking with categories
- **Reports**: Sales, purchases, inventory, and financial reports
- **Users & Permissions**: Role-based access control (Admin, Manager, Cashier, Storekeeper)

## Technology Stack

### Frontend
- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- Shadcn UI
- TanStack Query
- Recharts

### Backend
- Go with Gin
- PostgreSQL
- pgx
- REST API
- JWT Authentication

## Prerequisites

- PostgreSQL 16+ (install locally or use Docker Compose)
- Node.js 18+
- Go 1.23+

## Installation

### Option 1: Using Local PostgreSQL (Recommended for Windows)

1. **Install PostgreSQL**:
   - Download and install PostgreSQL from https://www.postgresql.org/download/windows/
   - During installation, set a password for the `postgres` user (remember this password)
   - The installer will also install pgAdmin which you can use to manage databases

2. **Create the database**:
   - Open pgAdmin or use psql command line
   - Create a new database named `erp`:
   ```sql
   CREATE DATABASE erp;
   ```

3. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd ERP
   ```

4. **Configure backend environment**:
   ```bash
   cd backend
   copy .env.example .env
   ```
   Then edit `.env` and update the DATABASE_URL with your PostgreSQL credentials:
   ```
   DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/erp?sslmode=disable
   ```
   Replace `YOUR_PASSWORD` with the password you set during PostgreSQL installation.

5. **Install goose for migrations**:
   ```bash
   go install github.com/pressly/goose/v3/cmd/goose@latest
   ```

6. **Run database migrations**:
   ```bash
   cd backend
   goose postgres "postgres://postgres:YOUR_PASSWORD@localhost:5432/erp?sslmode=disable" up ../migrations
   ```

7. **Start the backend**:
   ```bash
   cd backend
   go run cmd/main.go
   ```
   The backend will start on `http://localhost:8080`

8. **Start the frontend** (in a new terminal):
   ```bash
   cd frontend
   copy .env.example .env.local
   npm install
   npm run dev
   ```
   The frontend will start on `http://localhost:3000`

### Option 2: Using Docker Compose (Linux/Mac)

1. Clone the repository:
```bash
git clone <repository-url>
cd ERP
```

2. Start PostgreSQL with Docker Compose:
```bash
docker-compose up -d postgres
```

3. Run database migrations:
```bash
cd backend
goose postgres "postgres://postgres:postgres@localhost:5432/erp?sslmode=disable" up ../migrations
```

4. Start the backend:
```bash
cd backend
cp .env.example .env
go run cmd/main.go
```

5. Start the frontend:
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

## Usage

### First-Time Setup

1. Open `http://localhost:3000` in your browser
2. Click "Sign up" to create a new account
3. Enter your company name and admin user details
4. After registration, you'll be logged in as an admin

### Default Roles

The system comes with four predefined roles:

- **ADMIN**: Full system access
- **MANAGER**: Manage products, sales, purchases, expenses, view reports
- **CASHIER**: Create sales, receive payments, print receipts
- **STOREKEEPER**: Manage inventory, receive purchases, view stock movements

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new company and admin
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `GET /api/auth/settings` - Get company settings
- `PUT /api/auth/settings` - Update company settings

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/transactions` - Get recent transactions
- `GET /api/dashboard/best-selling` - Get best selling products
- `GET /api/dashboard/monthly` - Get monthly sales/expenses data

### Products
- `GET /api/products` - List products
- `POST /api/products` - Create product
- `GET /api/products/:id` - Get product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Archive product
- `GET /api/products/low-stock` - Get low stock products
- `POST /api/products/:id/adjust-stock` - Adjust stock
- `GET /api/products/:id/movements` - Get stock movements

### Customers
- `GET /api/customers` - List customers
- `POST /api/customers` - Create customer
- `GET /api/customers/:id` - Get customer
- `PUT /api/customers/:id` - Update customer
- `DELETE /api/customers/:id` - Archive customer

### Suppliers
- `GET /api/suppliers` - List suppliers
- `POST /api/suppliers` - Create supplier
- `GET /api/suppliers/:id` - Get supplier
- `PUT /api/suppliers/:id` - Update supplier
- `DELETE /api/suppliers/:id` - Archive supplier

### Sales
- `GET /api/sales` - List sales invoices
- `POST /api/sales` - Create sales invoice
- `GET /api/sales/:id` - Get sales invoice
- `POST /api/sales/:id/confirm` - Confirm sales invoice
- `POST /api/sales/returns` - Process sales return

### Purchases
- `GET /api/purchases` - List purchase invoices
- `POST /api/purchases` - Create purchase invoice
- `GET /api/purchases/:id` - Get purchase invoice
- `POST /api/purchases/:id/confirm` - Confirm purchase invoice
- `POST /api/purchases/returns` - Process purchase return

### Payments
- `GET /api/payments` - List payments
- `POST /api/payments` - Create payment

### Expenses
- `GET /api/expenses` - List expenses
- `POST /api/expenses` - Create expense
- `GET /api/expenses/:id` - Get expense
- `GET /api/expenses/categories` - Get expense categories
- `POST /api/expenses/categories` - Create expense category

## Database Schema

The system uses PostgreSQL with the following main tables:
- companies
- users
- roles
- permissions
- categories
- units
- products
- stock_movements
- customers
- suppliers
- sales_invoices
- sales_invoice_items
- purchase_invoices
- purchase_invoice_items
- payments
- expenses
- expense_categories

## Business Rules

- SKU must be unique per company
- Purchases automatically increase stock
- Sales automatically decrease stock
- Sales returns increase stock for resellable items
- Purchase returns decrease stock
- Prevent selling more than available stock
- Record every stock movement
- Use moving weighted average inventory costing
- Never use floating-point arithmetic for money
- Draft invoices do not affect inventory or financial balances

## Development

### Running Tests

```bash
# Backend tests
cd backend
go test ./...

# Frontend tests
cd frontend
npm test
```

### Building for Production

```bash
# Backend
cd backend
go build -o erp-server cmd/main.go

# Frontend
cd frontend
npm run build
npm start
```

## Docker Deployment

To run the entire stack with Docker:

```bash
docker-compose up -d
```

This will start:
- PostgreSQL on port 5432
- Backend API on port 8080

You'll still need to run the frontend separately or build a Dockerfile for it.

## License

MIT

## Support

For issues and questions, please open an issue on the repository.

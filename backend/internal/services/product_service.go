package services

import (
	"context"
	"errors"
	"erp-backend/internal/database"
	"erp-backend/internal/models"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type ProductService struct{}

func NewProductService() *ProductService {
	return &ProductService{}
}

func (s *ProductService) CreateProduct(ctx context.Context, companyID, userID uuid.UUID, req *models.Product) (*models.Product, error) {
	productID := uuid.New()
	
	_, err := database.Pool.Exec(ctx, `
		INSERT INTO products (id, company_id, category_id, unit_id, name, sku, barcode, description,
			image_url, purchase_cost, selling_price, opening_quantity, current_quantity,
			minimum_stock_level, average_cost, is_active, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, true, $16)
	`, productID, companyID, req.CategoryID, req.UnitID, req.Name, req.SKU, req.Barcode,
		req.Description, req.ImageURL, req.PurchaseCost, req.SellingPrice, req.OpeningQuantity,
		req.CurrentQuantity, req.MinimumStockLevel, req.PurchaseCost, userID)

	if err != nil {
		return nil, err
	}

	// Record initial stock movement if opening quantity > 0
	if req.OpeningQuantity.GreaterThan(decimal.Zero) {
		_, err = database.Pool.Exec(ctx, `
			INSERT INTO stock_movements (id, company_id, product_id, movement_type, quantity,
				unit_cost, reason, previous_quantity, new_quantity, created_by)
			VALUES ($1, $2, $3, 'adjustment', $4, $5, 'Opening stock', 0, $6, $7)
		`, uuid.New(), companyID, productID, req.OpeningQuantity, req.PurchaseCost,
			req.OpeningQuantity, userID)
		if err != nil {
			return nil, err
		}
	}

	return s.GetProductByID(ctx, productID)
}

func (s *ProductService) GetProductByID(ctx context.Context, productID uuid.UUID) (*models.Product, error) {
	var product models.Product
	err := database.Pool.QueryRow(ctx, `
		SELECT id, company_id, category_id, unit_id, name, sku, barcode, description,
			image_url, purchase_cost, selling_price, opening_quantity, current_quantity,
			minimum_stock_level, average_cost, is_active, created_at, updated_at, created_by, updated_by
		FROM products WHERE id = $1
	`, productID).Scan(
		&product.ID, &product.CompanyID, &product.CategoryID, &product.UnitID, &product.Name,
		&product.SKU, &product.Barcode, &product.Description, &product.ImageURL,
		&product.PurchaseCost, &product.SellingPrice, &product.OpeningQuantity,
		&product.CurrentQuantity, &product.MinimumStockLevel, &product.AverageCost,
		&product.IsActive, &product.CreatedAt, &product.UpdatedAt, &product.CreatedBy, &product.UpdatedBy)

	if err != nil {
		return nil, err
	}

	// Load category if exists
	if product.CategoryID != nil {
		var category models.Category
		err = database.Pool.QueryRow(ctx, 
			`SELECT id, company_id, name, description, is_active, created_at, updated_at 
			 FROM categories WHERE id = $1`, *product.CategoryID).
			Scan(&category.ID, &category.CompanyID, &category.Name, &category.Description,
				&category.IsActive, &category.CreatedAt, &category.UpdatedAt)
		if err == nil {
			product.Category = &category
		}
	}

	// Load unit if exists
	if product.UnitID != nil {
		var unit models.Unit
		err = database.Pool.QueryRow(ctx, 
			`SELECT id, company_id, name, abbreviation, is_active, created_at FROM units WHERE id = $1`, *product.UnitID).
			Scan(&unit.ID, &unit.CompanyID, &unit.Name, &unit.Abbreviation, &unit.IsActive, &unit.CreatedAt)
		if err == nil {
			product.Unit = &unit
		}
	}

	return &product, nil
}

func (s *ProductService) ListProducts(ctx context.Context, companyID uuid.UUID, search string, page, pageSize int) ([]*models.Product, int64, error) {
	offset := (page - 1) * pageSize
	
	var count int64
	countQuery := `SELECT COUNT(*) FROM products WHERE company_id = $1 AND is_active = true`
	countArgs := []interface{}{companyID}
	
	if search != "" {
		countQuery += ` AND (name ILIKE $2 OR sku ILIKE $2 OR barcode ILIKE $2)`
		countArgs = append(countArgs, "%"+search+"%")
	}
	
	err := database.Pool.QueryRow(ctx, countQuery, countArgs...).Scan(&count)
	if err != nil {
		return nil, 0, err
	}

	query := `
		SELECT id, company_id, category_id, unit_id, name, sku, barcode, description,
			image_url, purchase_cost, selling_price, opening_quantity, current_quantity,
			minimum_stock_level, average_cost, is_active, created_at, updated_at, created_by, updated_by
		FROM products WHERE company_id = $1 AND is_active = true
	`
	queryArgs := []interface{}{companyID}
	
	if search != "" {
		query += ` AND (name ILIKE $2 OR sku ILIKE $2 OR barcode ILIKE $2)`
		queryArgs = append(queryArgs, "%"+search+"%")
		query += ` ORDER BY created_at DESC LIMIT $3 OFFSET $4`
	} else {
		query += ` ORDER BY created_at DESC LIMIT $2 OFFSET $3`
	}
	queryArgs = append(queryArgs, pageSize, offset)

	rows, err := database.Pool.Query(ctx, query, queryArgs...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var products []*models.Product
	for rows.Next() {
		var product models.Product
		err := rows.Scan(
			&product.ID, &product.CompanyID, &product.CategoryID, &product.UnitID, &product.Name,
			&product.SKU, &product.Barcode, &product.Description, &product.ImageURL,
			&product.PurchaseCost, &product.SellingPrice, &product.OpeningQuantity,
			&product.CurrentQuantity, &product.MinimumStockLevel, &product.AverageCost,
			&product.IsActive, &product.CreatedAt, &product.UpdatedAt, &product.CreatedBy, &product.UpdatedBy)
		if err != nil {
			return nil, 0, err
		}
		products = append(products, &product)
	}

	return products, count, nil
}

func (s *ProductService) UpdateProduct(ctx context.Context, productID, userID uuid.UUID, req *models.Product) (*models.Product, error) {
	_, err := database.Pool.Exec(ctx, `
		UPDATE products 
		SET category_id = $1, unit_id = $2, name = $3, barcode = $4, description = $5,
		    image_url = $6, selling_price = $7, minimum_stock_level = $8,
		    updated_at = CURRENT_TIMESTAMP, updated_by = $9
		WHERE id = $10
	`, req.CategoryID, req.UnitID, req.Name, req.Barcode, req.Description, req.ImageURL,
		req.SellingPrice, req.MinimumStockLevel, userID, productID)

	if err != nil {
		return nil, err
	}

	return s.GetProductByID(ctx, productID)
}

func (s *ProductService) ArchiveProduct(ctx context.Context, productID uuid.UUID) error {
	_, err := database.Pool.Exec(ctx, `UPDATE products SET is_active = false WHERE id = $1`, productID)
	return err
}

func (s *ProductService) GetLowStockProducts(ctx context.Context, companyID uuid.UUID) ([]*models.Product, error) {
	rows, err := database.Pool.Query(ctx, `
		SELECT id, company_id, category_id, unit_id, name, sku, barcode, description,
			image_url, purchase_cost, selling_price, opening_quantity, current_quantity,
			minimum_stock_level, average_cost, is_active, created_at, updated_at, created_by, updated_by
		FROM products 
		WHERE company_id = $1 AND is_active = true AND current_quantity <= minimum_stock_level
		ORDER BY current_quantity ASC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var products []*models.Product
	for rows.Next() {
		var product models.Product
		err := rows.Scan(
			&product.ID, &product.CompanyID, &product.CategoryID, &product.UnitID, &product.Name,
			&product.SKU, &product.Barcode, &product.Description, &product.ImageURL,
			&product.PurchaseCost, &product.SellingPrice, &product.OpeningQuantity,
			&product.CurrentQuantity, &product.MinimumStockLevel, &product.AverageCost,
			&product.IsActive, &product.CreatedAt, &product.UpdatedAt, &product.CreatedBy, &product.UpdatedBy)
		if err != nil {
			return nil, err
		}
		products = append(products, &product)
	}

	return products, nil
}

func (s *ProductService) AdjustStock(ctx context.Context, companyID, productID, userID uuid.UUID, adjustmentType string, quantity decimal.Decimal, reason string) error {
	tx, err := database.Pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	// Get current product state
	var currentQty, avgCost decimal.Decimal
	err = tx.QueryRow(ctx, 
		`SELECT current_quantity, average_cost FROM products WHERE id = $1 FOR UPDATE`, productID).
		Scan(&currentQty, &avgCost)
	if err != nil {
		return err
	}

	var newQty decimal.Decimal
	if adjustmentType == "increase" {
		newQty = currentQty.Add(quantity)
	} else {
		newQty = currentQty.Sub(quantity)
		if newQty.LessThan(decimal.Zero) {
			return ErrInsufficientStock
		}
	}

	// Update product quantity
	_, err = tx.Exec(ctx, `UPDATE products SET current_quantity = $1 WHERE id = $2`, newQty, productID)
	if err != nil {
		return err
	}

	// Record stock movement
	_, err = tx.Exec(ctx, `
		INSERT INTO stock_movements (id, company_id, product_id, movement_type, quantity,
			unit_cost, reason, previous_quantity, new_quantity, created_by)
		VALUES ($1, $2, $3, 'adjustment', $4, $5, $6, $7, $8, $9)
	`, uuid.New(), companyID, productID, adjustmentType, quantity, avgCost, reason, currentQty, newQty, userID)
	if err != nil {
		return err
	}

	// Record stock adjustment
	_, err = tx.Exec(ctx, `
		INSERT INTO stock_adjustments (id, company_id, product_id, adjustment_type, quantity, reason, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
	`, uuid.New(), companyID, productID, adjustmentType, quantity, reason, userID)
	if err != nil {
		return err
	}

	return tx.Commit(ctx)
}

func (s *ProductService) GetStockMovements(ctx context.Context, companyID, productID uuid.UUID, page, pageSize int) ([]*models.StockMovement, int64, error) {
	offset := (page - 1) * pageSize
	
	var count int64
	err := database.Pool.QueryRow(ctx, 
		`SELECT COUNT(*) FROM stock_movements WHERE company_id = $1 AND product_id = $2`, 
		companyID, productID).Scan(&count)
	if err != nil {
		return nil, 0, err
	}

	rows, err := database.Pool.Query(ctx, `
		SELECT id, company_id, product_id, movement_type, quantity, unit_cost, reference_id,
			reference_type, reason, previous_quantity, new_quantity, created_at, created_by
		FROM stock_movements 
		WHERE company_id = $1 AND product_id = $2
		ORDER BY created_at DESC
		LIMIT $3 OFFSET $4
	`, companyID, productID, pageSize, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var movements []*models.StockMovement
	for rows.Next() {
		var movement models.StockMovement
		err := rows.Scan(
			&movement.ID, &movement.CompanyID, &movement.ProductID, &movement.MovementType,
			&movement.Quantity, &movement.UnitCost, &movement.ReferenceID, &movement.ReferenceType,
			&movement.Reason, &movement.PreviousQuantity, &movement.NewQuantity,
			&movement.CreatedAt, &movement.CreatedBy)
		if err != nil {
			return nil, 0, err
		}
		movements = append(movements, &movement)
	}

	return movements, count, nil
}

func (s *ProductService) UpdateAverageCost(ctx context.Context, productID uuid.UUID, newQuantity, newCost decimal.Decimal) error {
	// Get current average cost and quantity
	var currentAvgCost, currentQty decimal.Decimal
	err := database.Pool.QueryRow(ctx, 
		`SELECT average_cost, current_quantity FROM products WHERE id = $1`, productID).
		Scan(&currentAvgCost, &currentQty)
	if err != nil {
		return err
	}

	// Calculate weighted average
	totalValue := currentAvgCost.Mul(currentQty).Add(newCost.Mul(newQuantity))
	totalQty := currentQty.Add(newQuantity)
	
	var newAvgCost decimal.Decimal
	if totalQty.GreaterThan(decimal.Zero) {
		newAvgCost = totalValue.Div(totalQty)
	} else {
		newAvgCost = newCost
	}

	_, err = database.Pool.Exec(ctx, 
		`UPDATE products SET average_cost = $1, current_quantity = $2 WHERE id = $3`,
		newAvgCost, totalQty, productID)
	return err
}

var ErrInsufficientStock = errors.New("insufficient stock")

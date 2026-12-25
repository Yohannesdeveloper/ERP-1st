package middleware

import (
	"net/http"
	"strings"
	"sync"
	"time"
	"erp-backend/internal/database"
	"erp-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

var jwtSecret = []byte("your-secret-key-change-in-production")

type cachedUserEntry struct {
	user      models.User
	expiresAt time.Time
}

type cachedRolePermsEntry struct {
	perms     map[string]bool
	expiresAt time.Time
}

var (
	userCacheMu      sync.RWMutex
	userCache        = make(map[uuid.UUID]cachedUserEntry)
	rolePermsCacheMu sync.RWMutex
	rolePermsCache   = make(map[uuid.UUID]cachedRolePermsEntry)
)

const (
	userCacheTTL      = 60 * time.Second
	rolePermsCacheTTL = 5 * time.Minute
)

type Claims struct {
	UserID    uuid.UUID `json:"user_id"`
	CompanyID uuid.UUID `json:"company_id"`
	RoleID    uuid.UUID `json:"role_id"`
	jwt.RegisteredClaims
}

func InvalidateUserCache(userID uuid.UUID) {
	userCacheMu.Lock()
	delete(userCache, userID)
	userCacheMu.Unlock()
}

func AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization header required"})
			c.Abort()
			return
		}

		tokenString := strings.TrimPrefix(authHeader, "Bearer ")
		if tokenString == authHeader {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Bearer token required"})
			c.Abort()
			return
		}

		claims := &Claims{}
		token, err := jwt.ParseWithClaims(tokenString, claims, func(token *jwt.Token) (interface{}, error) {
			return jwtSecret, nil
		})

		if err != nil || !token.Valid {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token"})
			c.Abort()
			return
		}

		// Fetch user from cache or database
		var user models.User
		now := time.Now()
		userCacheMu.RLock()
		cached, ok := userCache[claims.UserID]
		userCacheMu.RUnlock()

		if ok && now.Before(cached.expiresAt) {
			user = cached.user
		} else {
			err = database.Pool.QueryRow(c.Request.Context(),
				`SELECT id, company_id, role_id, username, email, password_hash, 
				 first_name, last_name, phone, is_active, created_at, updated_at 
				 FROM users WHERE id = $1 AND is_active = true`, claims.UserID).
				Scan(&user.ID, &user.CompanyID, &user.RoleID, &user.Username, &user.Email,
					&user.PasswordHash, &user.FirstName, &user.LastName, &user.Phone,
					&user.IsActive, &user.CreatedAt, &user.UpdatedAt)

			if err != nil {
				c.JSON(http.StatusUnauthorized, gin.H{"error": "User not found"})
				c.Abort()
				return
			}

			userCacheMu.Lock()
			userCache[claims.UserID] = cachedUserEntry{user: user, expiresAt: now.Add(userCacheTTL)}
			userCacheMu.Unlock()
		}

		c.Set("user", &user)
		c.Set("company_id", user.CompanyID)
		c.Set("user_id", user.ID)
		c.Set("role_id", user.RoleID)
		c.Next()
	}
}

func RequirePermission(permission string) gin.HandlerFunc {
	return func(c *gin.Context) {
		roleID := c.MustGet("role_id").(uuid.UUID)
		now := time.Now()

		rolePermsCacheMu.RLock()
		cached, ok := rolePermsCache[roleID]
		rolePermsCacheMu.RUnlock()

		var perms map[string]bool
		if ok && now.Before(cached.expiresAt) {
			perms = cached.perms
		} else {
			rows, err := database.Pool.Query(c.Request.Context(),
				`SELECT p.name FROM role_permissions rp
				 JOIN permissions p ON rp.permission_id = p.id
				 WHERE rp.role_id = $1`, roleID)
			if err != nil {
				c.JSON(http.StatusForbidden, gin.H{"error": "Permission denied"})
				c.Abort()
				return
			}
			defer rows.Close()

			perms = make(map[string]bool)
			for rows.Next() {
				var name string
				if err := rows.Scan(&name); err == nil {
					perms[name] = true
				}
			}

			rolePermsCacheMu.Lock()
			rolePermsCache[roleID] = cachedRolePermsEntry{perms: perms, expiresAt: now.Add(rolePermsCacheTTL)}
			rolePermsCacheMu.Unlock()
		}

		if !perms[permission] {
			c.JSON(http.StatusForbidden, gin.H{"error": "Permission denied"})
			c.Abort()
			return
		}

		c.Next()
	}
}

func RequireRole(roleName string) gin.HandlerFunc {
	return func(c *gin.Context) {
		user := c.MustGet("user").(*models.User)
		
		var role models.Role
		err := database.Pool.QueryRow(c.Request.Context(),
			`SELECT id, name, description, created_at, updated_at 
			 FROM roles WHERE id = $1 AND name = $2`, user.RoleID, roleName).
			Scan(&role.ID, &role.Name, &role.Description, &role.CreatedAt, &role.UpdatedAt)

		if err != nil {
			c.JSON(http.StatusForbidden, gin.H{"error": "Role required"})
			c.Abort()
			return
		}

		c.Next()
	}
}

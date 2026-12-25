package middleware

import (
	"net/http"
	"slices"
	"strings"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/pkg/jwt"
	"github.com/gin-gonic/gin"
)

const (
	contextUserIDKey = "auth_user_id"
	contextRoleKey   = "auth_user_role"
)

// RequireAuth validates the Bearer JWT and attaches user ID and role to the context.
func RequireAuth(jwtManager *jwt.Manager) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": domain.ErrUnauthorized.Error()})
			return
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") || strings.TrimSpace(parts[1]) == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid authorization header"})
			return
		}

		claims, err := jwtManager.Parse(strings.TrimSpace(parts[1]))
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid or expired token"})
			return
		}

		c.Set(contextUserIDKey, claims.Subject)
		c.Set(contextRoleKey, claims.Role)
		c.Next()
	}
}

// RequireRole enforces role-based access control after RequireAuth.
func RequireRole(allowedRoles ...domain.Role) gin.HandlerFunc {
	return func(c *gin.Context) {
		role := GetUserRole(c)
		if !slices.Contains(allowedRoles, role) {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": domain.ErrForbidden.Error()})
			return
		}
		c.Next()
	}
}

func GetUserID(c *gin.Context) string {
	val, _ := c.Get(contextUserIDKey)
	id, _ := val.(string)
	return id
}

func GetUserRole(c *gin.Context) domain.Role {
	val, _ := c.Get(contextRoleKey)
	role, _ := val.(domain.Role)
	return role
}

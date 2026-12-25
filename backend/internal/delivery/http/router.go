package http

import (
	"net/http"
	"slices"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/handler"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/middleware"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/pkg/jwt"
	"github.com/gin-gonic/gin"
)

type RouterDeps struct {
	AppEnv         string
	AllowedOrigins []string
	JWTManager     *jwt.Manager
	HealthHandler  *handler.HealthHandler
	AuthHandler    *handler.AuthHandler
}

// NewRouter builds the Gin engine, middleware, and versioned API routes.
func NewRouter(deps RouterDeps) *gin.Engine {
	if deps.AppEnv == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	router := gin.New()
	router.Use(gin.Logger(), gin.Recovery(), corsMiddleware(deps.AllowedOrigins))

	api := router.Group("/api/v1")
	{
		api.GET("/health", deps.HealthHandler.Check)

		authGroup := api.Group("/auth")
		{
			authGroup.POST("/register", deps.AuthHandler.Register)
			authGroup.POST("/login", deps.AuthHandler.Login)
			authGroup.GET("/me", middleware.RequireAuth(deps.JWTManager), deps.AuthHandler.Me)
		}
	}

	return router
}

func corsMiddleware(allowedOrigins []string) gin.HandlerFunc {
	return func(c *gin.Context) {
		origin := c.GetHeader("Origin")
		if origin != "" && slices.Contains(allowedOrigins, origin) {
			c.Header("Access-Control-Allow-Origin", origin)
			c.Header("Vary", "Origin")
			c.Header("Access-Control-Allow-Headers", "Authorization, Content-Type, Idempotency-Key")
			c.Header("Access-Control-Allow-Methods", "GET, POST, PATCH, PUT, DELETE, OPTIONS")
		}

		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}

		c.Next()
	}
}

package http

import (
	"net/http"
	"slices"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/handler"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/middleware"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/pkg/jwt"
	"github.com/gin-gonic/gin"
)

type RouterDeps struct {
	AppEnv         string
	AllowedOrigins []string
	JWTManager     *jwt.Manager
	HealthHandler  *handler.HealthHandler
	AuthHandler    *handler.AuthHandler
	EventHandler   *handler.EventHandler
	OrderHandler   *handler.OrderHandler
	CheckInHandler *handler.CheckInHandler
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

		// Public published events browsing
		api.GET("/events", deps.EventHandler.ListPublished)
		api.GET("/events/:id", deps.EventHandler.GetPublished)

		// Attendee purchasing and wallet routes (role + ownership enforced)
		attendeeAuth := []gin.HandlerFunc{
			middleware.RequireAuth(deps.JWTManager),
			middleware.RequireRole(domain.RoleAttendee),
		}
		api.POST("/events/:id/orders", append(attendeeAuth, deps.OrderHandler.Purchase)...)

		meGroup := api.Group("/me")
		meGroup.Use(attendeeAuth...)
		{
			meGroup.GET("/orders", deps.OrderHandler.ListMyOrders)
			meGroup.GET("/tickets", deps.OrderHandler.ListMyTickets)
			meGroup.GET("/tickets/:id", deps.OrderHandler.GetMyTicket)
		}

		// Organizer routes (role + object-level ownership enforced)
		organizerGroup := api.Group("/organizer")
		organizerGroup.Use(
			middleware.RequireAuth(deps.JWTManager),
			middleware.RequireRole(domain.RoleOrganizer),
		)
		{
			organizerGroup.GET("/events", deps.EventHandler.ListOrganizerEvents)
			organizerGroup.POST("/events", deps.EventHandler.CreateEvent)
			organizerGroup.GET("/events/:id", deps.EventHandler.GetOrganizerEvent)
			organizerGroup.PATCH("/events/:id", deps.EventHandler.UpdateEvent)
			organizerGroup.POST("/events/:id/publish", deps.EventHandler.PublishEvent)
			organizerGroup.POST("/events/:id/unpublish", deps.EventHandler.UnpublishEvent)
			organizerGroup.GET("/events/:id/check-ins", deps.CheckInHandler.ListOrganizerLogs)
			organizerGroup.GET("/staff", deps.EventHandler.ListAvailableStaff)
			organizerGroup.POST("/events/:id/staff", deps.EventHandler.AssignStaff)
			organizerGroup.DELETE("/events/:id/staff/:staffId", deps.EventHandler.RemoveStaff)
		}

		// Door staff (usher) routes scoped strictly to assigned events
		staffGroup := api.Group("/staff")
		staffGroup.Use(
			middleware.RequireAuth(deps.JWTManager),
			middleware.RequireRole(domain.RoleStaff),
		)
		{
			staffGroup.GET("/events", deps.CheckInHandler.ListAssignedEvents)
			staffGroup.POST("/events/:id/check-in", deps.CheckInHandler.CheckIn)
			staffGroup.GET("/events/:id/check-ins", deps.CheckInHandler.ListStaffLogs)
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

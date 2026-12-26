package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/config"
	deliveryhttp "github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/handler"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/pkg/jwt"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/repository/postgres"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/usecase"
)

func main() {
	cfg := config.Load()

	if cfg.AppEnv == "production" && cfg.JWTSecret == "change-me-to-a-long-random-secret-in-production" {
		log.Fatal("JWT_SECRET must be set to a strong secret in production")
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := postgres.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("failed to connect to database: %v", err)
	}
	defer pool.Close()

	if err := postgres.RunMigrations(ctx, pool); err != nil {
		log.Fatalf("failed to run database migrations: %v", err)
	}
	log.Println("database migrations applied successfully")

	// Wire layers (composition root)
	jwtManager := jwt.NewManager(cfg.JWTSecret, time.Duration(cfg.JWTTTLHours)*time.Hour)
	userRepo := postgres.NewUserRepo(pool)
	eventRepo := postgres.NewEventRepo(pool)
	orderRepo := postgres.NewOrderRepo(pool)
	ticketRepo := postgres.NewTicketRepo(pool)
	checkInRepo := postgres.NewCheckInRepo(pool)

	authUC := usecase.NewAuthUseCase(userRepo, jwtManager)
	eventUC := usecase.NewEventUseCase(eventRepo, userRepo)
	orderUC := usecase.NewOrderUseCase(orderRepo, ticketRepo)
	checkInUC := usecase.NewCheckInUseCase(eventRepo, checkInRepo)

	healthHandler := handler.NewHealthHandler(pool)
	authHandler := handler.NewAuthHandler(authUC)
	eventHandler := handler.NewEventHandler(eventUC)
	orderHandler := handler.NewOrderHandler(orderUC)
	checkInHandler := handler.NewCheckInHandler(checkInUC)

	router := deliveryhttp.NewRouter(deliveryhttp.RouterDeps{
		AppEnv:         cfg.AppEnv,
		AllowedOrigins: cfg.CORSAllowedOrigins,
		JWTManager:     jwtManager,
		HealthHandler:  healthHandler,
		AuthHandler:    authHandler,
		EventHandler:   eventHandler,
		OrderHandler:   orderHandler,
		CheckInHandler: checkInHandler,
	})

	server := &http.Server{
		Addr:              ":" + cfg.ServerPort,
		Handler:           router,
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		log.Printf("server listening on :%s (%s)", cfg.ServerPort, cfg.AppEnv)
		if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server error: %v", err)
		}
	}()

	<-ctx.Done()
	log.Println("shutting down server...")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := server.Shutdown(shutdownCtx); err != nil {
		log.Printf("forced shutdown: %v", err)
	}
}

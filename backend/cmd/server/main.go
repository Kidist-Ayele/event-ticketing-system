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
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/repository/postgres"
)

func main() {
	cfg := config.Load()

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
	healthHandler := handler.NewHealthHandler(pool)

	router := deliveryhttp.NewRouter(deliveryhttp.RouterDeps{
		AppEnv:         cfg.AppEnv,
		AllowedOrigins: cfg.CORSAllowedOrigins,
		HealthHandler:  healthHandler,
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

package config

import (
	"os"
	"strconv"
	"strings"
)

// Config holds runtime configuration loaded from environment variables.
type Config struct {
	AppEnv             string
	ServerPort         string
	DatabaseURL        string
	JWTSecret          string
	JWTTTLHours        int
	CORSAllowedOrigins []string
}

// Load reads environment variables and applies safe development defaults.
func Load() Config {
	ttlHours, err := strconv.Atoi(getEnv("JWT_TTL_HOURS", "24"))
	if err != nil || ttlHours <= 0 {
		ttlHours = 24
	}

	rawOrigins := getEnv("CORS_ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:5173")
	origins := make([]string, 0)
	for _, origin := range strings.Split(rawOrigins, ",") {
		trimmed := strings.TrimSpace(origin)
		if trimmed != "" {
			origins = append(origins, trimmed)
		}
	}

	return Config{
		AppEnv:             getEnv("APP_ENV", "development"),
		ServerPort:         getEnv("SERVER_PORT", "8080"),
		DatabaseURL:        getEnv("DATABASE_URL", "postgres://ticketing:ticketing_dev_password@localhost:5432/event_ticketing?sslmode=disable"),
		JWTSecret:          getEnv("JWT_SECRET", "change-me-to-a-long-random-secret-in-production"),
		JWTTTLHours:        ttlHours,
		CORSAllowedOrigins: origins,
	}
}

func getEnv(key, fallback string) string {
	if val := strings.TrimSpace(os.Getenv(key)); val != "" {
		return val
	}
	return fallback
}

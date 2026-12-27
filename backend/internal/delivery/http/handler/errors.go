package handler

import (
	"errors"
	"net/http"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/gin-gonic/gin"
)

// respondError maps domain sentinel errors to consistent HTTP status codes and JSON payloads.
func respondError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, domain.ErrInvalidInput):
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
	case errors.Is(err, domain.ErrInvalidCreds), errors.Is(err, domain.ErrUnauthorized):
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
	case errors.Is(err, domain.ErrForbidden):
		c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
	case errors.Is(err, domain.ErrNotFound):
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
	case errors.Is(err, domain.ErrEmailTaken),
		errors.Is(err, domain.ErrInsufficientStock),
		errors.Is(err, domain.ErrCapacityBelowSold),
		errors.Is(err, domain.ErrCannotUnpublishSold),
		errors.Is(err, domain.ErrEventNotPublished),
		errors.Is(err, domain.ErrEventStarted):
		c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
	default:
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal server error"})
	}
}

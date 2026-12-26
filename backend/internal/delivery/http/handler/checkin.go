package handler

import (
	"net/http"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/dto"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/middleware"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/usecase"
	"github.com/gin-gonic/gin"
)

type CheckInHandler struct {
	checkInUC *usecase.CheckInUseCase
}

func NewCheckInHandler(checkInUC *usecase.CheckInUseCase) *CheckInHandler {
	return &CheckInHandler{checkInUC: checkInUC}
}

func (h *CheckInHandler) ListAssignedEvents(c *gin.Context) {
	events, err := h.checkInUC.ListAssignedEvents(c.Request.Context(), middleware.GetUserID(c))
	if err != nil {
		respondError(c, err)
		return
	}

	// Least privilege: omit revenue_cents and organizer financials for door staff.
	items := make([]dto.StaffEventResponse, 0, len(events))
	for i := range events {
		e := &events[i]
		items = append(items, dto.StaffEventResponse{
			ID:             e.ID,
			Title:          e.Title,
			Category:       e.Category,
			Venue:          e.Venue,
			PosterURL:      e.PosterURL,
			StartsAt:       e.StartsAt,
			Capacity:       e.Capacity,
			SoldCount:      e.SoldCount,
			CheckedInCount: e.CheckedInCount,
			Status:         e.Status,
		})
	}
	c.JSON(http.StatusOK, gin.H{"events": items})
}

func (h *CheckInHandler) CheckIn(c *gin.Context) {
	var req dto.CheckInRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ticket code is required"})
		return
	}

	outcome, err := h.checkInUC.CheckIn(
		c.Request.Context(),
		c.Param("id"),
		middleware.GetUserID(c),
		req.Code,
	)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, dto.ToCheckInResponse(outcome))
}

func (h *CheckInHandler) ListStaffLogs(c *gin.Context) {
	logs, err := h.checkInUC.ListStaffEventLogs(c.Request.Context(), c.Param("id"), middleware.GetUserID(c), 50)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"check_ins": dto.ToCheckInLogResponses(logs)})
}

func (h *CheckInHandler) ListOrganizerLogs(c *gin.Context) {
	logs, err := h.checkInUC.ListOrganizerEventLogs(c.Request.Context(), c.Param("id"), middleware.GetUserID(c), 50)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"check_ins": dto.ToCheckInLogResponses(logs)})
}

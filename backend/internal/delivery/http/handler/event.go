package handler

import (
	"net/http"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/dto"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/middleware"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/usecase"
	"github.com/gin-gonic/gin"
)

type EventHandler struct {
	eventUC *usecase.EventUseCase
}

func NewEventHandler(eventUC *usecase.EventUseCase) *EventHandler {
	return &EventHandler{eventUC: eventUC}
}

// ListPublished returns published events for public browsing and search.
func (h *EventHandler) ListPublished(c *gin.Context) {
	filter := domain.EventFilter{
		Category: c.Query("category"),
		Query:    c.Query("q"),
	}
	events, err := h.eventUC.ListPublished(c.Request.Context(), filter)
	if err != nil {
		respondError(c, err)
		return
	}

	items := make([]dto.EventResponse, 0, len(events))
	for i := range events {
		items = append(items, dto.ToEventResponse(&events[i]))
	}
	c.JSON(http.StatusOK, gin.H{"events": items})
}

// GetPublished returns a single published event (404 for drafts).
func (h *EventHandler) GetPublished(c *gin.Context) {
	ev, err := h.eventUC.GetPublishedByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(http.StatusOK, dto.ToEventResponse(ev))
}

func (h *EventHandler) ListOrganizerEvents(c *gin.Context) {
	organizerID := middleware.GetUserID(c)
	events, err := h.eventUC.ListOrganizerEvents(c.Request.Context(), organizerID)
	if err != nil {
		respondError(c, err)
		return
	}

	items := make([]dto.EventStatsResponse, 0, len(events))
	for i := range events {
		items = append(items, dto.ToEventStatsResponse(&events[i]))
	}
	c.JSON(http.StatusOK, gin.H{"events": items})
}

func (h *EventHandler) CreateEvent(c *gin.Context) {
	var req dto.CreateEventRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "title, venue, starts_at (RFC3339), price_cents (>=0), and capacity (>0) are required"})
		return
	}

	ev, err := h.eventUC.CreateEvent(c.Request.Context(), middleware.GetUserID(c), usecase.CreateEventInput{
		Title:       req.Title,
		Description: req.Description,
		Category:    req.Category,
		Venue:       req.Venue,
		PosterURL:   req.PosterURL,
		StartsAt:    req.StartsAt,
		PriceCents:  *req.PriceCents,
		Currency:    req.Currency,
		Capacity:    req.Capacity,
	})
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusCreated, dto.ToEventResponse(ev))
}

func (h *EventHandler) GetOrganizerEvent(c *gin.Context) {
	detail, err := h.eventUC.GetOrganizerEventDetail(c.Request.Context(), middleware.GetUserID(c), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, dto.OrganizerEventDetailResponse{
		EventStatsResponse: dto.ToEventStatsResponse(&detail.Event),
		AssignedStaff:      dto.ToUserResponses(detail.AssignedStaff),
	})
}

func (h *EventHandler) UpdateEvent(c *gin.Context) {
	var req dto.UpdateEventRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid event update payload"})
		return
	}

	ev, err := h.eventUC.UpdateEvent(c.Request.Context(), middleware.GetUserID(c), c.Param("id"), usecase.UpdateEventInput{
		Title:       req.Title,
		Description: req.Description,
		Category:    req.Category,
		Venue:       req.Venue,
		PosterURL:   req.PosterURL,
		StartsAt:    req.StartsAt,
		PriceCents:  req.PriceCents,
		Capacity:    req.Capacity,
	})
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, dto.ToEventResponse(ev))
}

func (h *EventHandler) PublishEvent(c *gin.Context) {
	ev, err := h.eventUC.PublishEvent(c.Request.Context(), middleware.GetUserID(c), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, dto.ToEventResponse(ev))
}

func (h *EventHandler) UnpublishEvent(c *gin.Context) {
	ev, err := h.eventUC.UnpublishEvent(c.Request.Context(), middleware.GetUserID(c), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, dto.ToEventResponse(ev))
}

func (h *EventHandler) ListAvailableStaff(c *gin.Context) {
	staff, err := h.eventUC.ListAvailableStaff(c.Request.Context())
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"staff": dto.ToUserResponses(staff)})
}

func (h *EventHandler) AssignStaff(c *gin.Context) {
	var req dto.AssignStaffRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "staff_id is required"})
		return
	}

	staff, err := h.eventUC.AssignStaff(c.Request.Context(), middleware.GetUserID(c), c.Param("id"), req.StaffID)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"assigned_staff": dto.ToUserResponses(staff)})
}

func (h *EventHandler) RemoveStaff(c *gin.Context) {
	if err := h.eventUC.RemoveStaff(c.Request.Context(), middleware.GetUserID(c), c.Param("id"), c.Param("staffId")); err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"removed": true})
}

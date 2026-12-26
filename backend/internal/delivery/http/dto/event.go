package dto

import (
	"time"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
)

type CreateEventRequest struct {
	Title       string    `json:"title" binding:"required"`
	Description string    `json:"description"`
	Category    string    `json:"category"`
	Venue       string    `json:"venue" binding:"required"`
	PosterURL   string    `json:"poster_url"`
	StartsAt    time.Time `json:"starts_at" binding:"required"`
	PriceCents  *int      `json:"price_cents" binding:"required,gte=0"`
	Currency    string    `json:"currency"`
	Capacity    int       `json:"capacity" binding:"required,gt=0"`
}

type UpdateEventRequest struct {
	Title       *string    `json:"title"`
	Description *string    `json:"description"`
	Category    *string    `json:"category"`
	Venue       *string    `json:"venue"`
	PosterURL   *string    `json:"poster_url"`
	StartsAt    *time.Time `json:"starts_at"`
	PriceCents  *int       `json:"price_cents"`
	Capacity    *int       `json:"capacity"`
}

type AssignStaffRequest struct {
	StaffID string `json:"staff_id" binding:"required"`
}

type EventResponse struct {
	ID          string             `json:"id"`
	OrganizerID string             `json:"organizer_id"`
	Title       string             `json:"title"`
	Description string             `json:"description"`
	Category    string             `json:"category"`
	Venue       string             `json:"venue"`
	PosterURL   string             `json:"poster_url"`
	StartsAt    time.Time          `json:"starts_at"`
	PriceCents  int                `json:"price_cents"`
	Currency    string             `json:"currency"`
	Capacity    int                `json:"capacity"`
	SoldCount   int                `json:"sold_count"`
	Remaining   int                `json:"remaining"`
	Status      domain.EventStatus `json:"status"`
	CreatedAt   time.Time          `json:"created_at"`
	UpdatedAt   time.Time          `json:"updated_at"`
}

type EventStatsResponse struct {
	EventResponse
	CheckedInCount int `json:"checked_in_count"`
	RevenueCents   int `json:"revenue_cents"`
}

type OrganizerEventDetailResponse struct {
	EventStatsResponse
	AssignedStaff []UserResponse `json:"assigned_staff"`
}

func ToEventResponse(e *domain.Event) EventResponse {
	return EventResponse{
		ID:          e.ID,
		OrganizerID: e.OrganizerID,
		Title:       e.Title,
		Description: e.Description,
		Category:    e.Category,
		Venue:       e.Venue,
		PosterURL:   e.PosterURL,
		StartsAt:    e.StartsAt,
		PriceCents:  e.PriceCents,
		Currency:    e.Currency,
		Capacity:    e.Capacity,
		SoldCount:   e.SoldCount,
		Remaining:   e.Remaining(),
		Status:      e.Status,
		CreatedAt:   e.CreatedAt,
		UpdatedAt:   e.UpdatedAt,
	}
}

func ToEventStatsResponse(e *domain.EventWithStats) EventStatsResponse {
	return EventStatsResponse{
		EventResponse:  ToEventResponse(&e.Event),
		CheckedInCount: e.CheckedInCount,
		RevenueCents:   e.RevenueCents,
	}
}

func ToUserResponses(users []domain.User) []UserResponse {
	items := make([]UserResponse, 0, len(users))
	for i := range users {
		items = append(items, ToUserResponse(&users[i]))
	}
	return items
}

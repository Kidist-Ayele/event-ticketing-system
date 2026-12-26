package dto

import (
	"time"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
)

type PurchaseRequest struct {
	Quantity        int                      `json:"quantity" binding:"required,gte=1,lte=10"`
	SimulatePayment domain.PaymentSimulation `json:"simulate_payment" binding:"required"`
}

type OrderResponse struct {
	ID             string             `json:"id"`
	EventID        string             `json:"event_id"`
	AttendeeID     string             `json:"attendee_id"`
	Quantity       int                `json:"quantity"`
	UnitPriceCents int                `json:"unit_price_cents"`
	TotalCents     int                `json:"total_cents"`
	Status         domain.OrderStatus `json:"status"`
	FailureReason  *string            `json:"failure_reason,omitempty"`
	CreatedAt      time.Time          `json:"created_at"`
}

type OrderWithEventResponse struct {
	OrderResponse
	EventTitle    string    `json:"event_title"`
	EventVenue    string    `json:"event_venue"`
	EventStartsAt time.Time `json:"event_starts_at"`
	Currency      string    `json:"currency"`
}

type TicketResponse struct {
	ID          string              `json:"id"`
	OrderID     string              `json:"order_id"`
	EventID     string              `json:"event_id"`
	AttendeeID  string              `json:"attendee_id"`
	Code        string              `json:"code"`
	Status      domain.TicketStatus `json:"status"`
	CheckedInAt *time.Time          `json:"checked_in_at,omitempty"`
	CreatedAt   time.Time           `json:"created_at"`
}

type TicketWithEventResponse struct {
	TicketResponse
	EventTitle     string    `json:"event_title"`
	EventCategory  string    `json:"event_category"`
	EventVenue     string    `json:"event_venue"`
	EventPosterURL string    `json:"event_poster_url"`
	EventStartsAt  time.Time `json:"event_starts_at"`
	Currency       string    `json:"currency"`
	UnitPriceCents int       `json:"unit_price_cents"`
}

type PurchaseResponse struct {
	Order    OrderResponse    `json:"order"`
	Tickets  []TicketResponse `json:"tickets"`
	Replayed bool             `json:"replayed"`
}

func ToOrderResponse(o *domain.Order) OrderResponse {
	return OrderResponse{
		ID:             o.ID,
		EventID:        o.EventID,
		AttendeeID:     o.AttendeeID,
		Quantity:       o.Quantity,
		UnitPriceCents: o.UnitPriceCents,
		TotalCents:     o.TotalCents,
		Status:         o.Status,
		FailureReason:  o.FailureReason,
		CreatedAt:      o.CreatedAt,
	}
}

func ToTicketResponse(t *domain.Ticket) TicketResponse {
	return TicketResponse{
		ID:          t.ID,
		OrderID:     t.OrderID,
		EventID:     t.EventID,
		AttendeeID:  t.AttendeeID,
		Code:        t.Code,
		Status:      t.Status,
		CheckedInAt: t.CheckedInAt,
		CreatedAt:   t.CreatedAt,
	}
}

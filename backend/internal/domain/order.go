package domain

import (
	"context"
	"time"
)

type OrderStatus string

const (
	OrderStatusPaid   OrderStatus = "paid"
	OrderStatusFailed OrderStatus = "failed"
)

type PaymentSimulation string

const (
	PaymentSucceed PaymentSimulation = "succeed"
	PaymentFail    PaymentSimulation = "fail"
)

type Order struct {
	ID             string
	EventID        string
	AttendeeID     string
	Quantity       int
	UnitPriceCents int
	TotalCents     int
	Status         OrderStatus
	IdempotencyKey *string
	FailureReason  *string
	CreatedAt      time.Time
}

// OrderWithEvent enriches an order with public event info for attendee history views.
type OrderWithEvent struct {
	Order
	EventTitle    string
	EventVenue    string
	EventStartsAt time.Time
	Currency      string
}

type PurchaseResult struct {
	Order    Order
	Tickets  []Ticket
	Replayed bool
}

type OrderRepository interface {
	FindByIdempotencyKey(ctx context.Context, attendeeID, key string) (*Order, []Ticket, error)
	PurchaseTickets(ctx context.Context, eventID, attendeeID string, quantity int, idempotencyKey *string, codes []string) (*PurchaseResult, error)
	RecordFailedOrder(ctx context.Context, eventID, attendeeID string, quantity int, idempotencyKey *string, reason string) (*Order, error)
	ListByAttendee(ctx context.Context, attendeeID string) ([]OrderWithEvent, error)
}

package domain

import "time"

type OrderStatus string

const (
	OrderStatusPaid   OrderStatus = "paid"
	OrderStatusFailed OrderStatus = "failed"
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

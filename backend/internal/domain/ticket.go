package domain

import (
	"context"
	"time"
)

type TicketStatus string

const (
	TicketStatusValid     TicketStatus = "valid"
	TicketStatusCheckedIn TicketStatus = "checked_in"
	TicketStatusCancelled TicketStatus = "cancelled"
)

type Ticket struct {
	ID          string
	OrderID     string
	EventID     string
	AttendeeID  string
	Code        string
	Status      TicketStatus
	CheckedInAt *time.Time
	CheckedInBy *string
	CreatedAt   time.Time
}

// TicketWithEvent enriches a ticket with display details for the attendee wallet.
type TicketWithEvent struct {
	Ticket
	EventTitle     string
	EventCategory  string
	EventVenue     string
	EventPosterURL string
	EventStartsAt  time.Time
	Currency       string
	UnitPriceCents int
}

type TicketRepository interface {
	ListByAttendee(ctx context.Context, attendeeID string) ([]TicketWithEvent, error)
	GetByIDForAttendee(ctx context.Context, ticketID, attendeeID string) (*TicketWithEvent, error)
}

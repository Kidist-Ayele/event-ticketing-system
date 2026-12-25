package domain

import "time"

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

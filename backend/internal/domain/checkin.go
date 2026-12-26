package domain

import (
	"context"
	"time"
)

type CheckInDecision string

const (
	CheckInAdmitted CheckInDecision = "admitted"
	CheckInRefused  CheckInDecision = "refused"
)

type RefusalReason string

const (
	RefusalInvalidCode      RefusalReason = "invalid_code"
	RefusalWrongEvent       RefusalReason = "wrong_event"
	RefusalAlreadyCheckedIn RefusalReason = "already_checked_in"
	RefusalCancelled        RefusalReason = "cancelled"
)

type CheckInLog struct {
	ID            string
	EventID       string
	StaffID       string
	StaffName     string
	TicketID      *string
	AttemptedCode string
	Result        CheckInDecision
	Reason        string
	CreatedAt     time.Time
}

type CheckInOutcome struct {
	Decision        CheckInDecision
	Reason          string
	Message         string
	Code            string
	TicketID        *string
	AttendeeName    string
	CheckedInAt     *time.Time
	CheckedInByName string
}

type CheckInRepository interface {
	CheckInTicket(ctx context.Context, eventID, staffID, code string) (*CheckInOutcome, error)
	ListRecentLogs(ctx context.Context, eventID string, limit int) ([]CheckInLog, error)
}

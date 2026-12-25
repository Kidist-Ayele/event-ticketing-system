package domain

import "time"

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
	TicketID      *string
	AttemptedCode string
	Result        CheckInDecision
	Reason        string
	CreatedAt     time.Time
}

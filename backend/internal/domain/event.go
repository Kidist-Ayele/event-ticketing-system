package domain

import "time"

type EventStatus string

const (
	EventStatusDraft     EventStatus = "draft"
	EventStatusPublished EventStatus = "published"
)

type Event struct {
	ID          string
	OrganizerID string
	Title       string
	Description string
	Category    string
	Venue       string
	PosterURL   string
	StartsAt    time.Time
	PriceCents  int
	Currency    string
	Capacity    int
	SoldCount   int
	Status      EventStatus
	CreatedAt   time.Time
	UpdatedAt   time.Time
}

// Remaining returns the number of tickets currently available for sale.
func (e Event) Remaining() int {
	remaining := e.Capacity - e.SoldCount
	if remaining < 0 {
		return 0
	}
	return remaining
}

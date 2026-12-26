package domain

import (
	"context"
	"time"
)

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

// EventWithStats enriches an Event with live organizer metrics.
type EventWithStats struct {
	Event
	CheckedInCount int
	RevenueCents   int
}

// EventFilter filters public event listings.
type EventFilter struct {
	Category string
	Query    string
}

// EventRepository defines persistence operations for events and staff assignments.
type EventRepository interface {
	Create(ctx context.Context, event *Event) error
	ListPublished(ctx context.Context, filter EventFilter) ([]Event, error)
	GetPublishedByID(ctx context.Context, id string) (*Event, error)
	GetByID(ctx context.Context, id string) (*Event, error)
	ListByOrganizer(ctx context.Context, organizerID string) ([]EventWithStats, error)
	GetByIDWithStats(ctx context.Context, id string) (*EventWithStats, error)
	Update(ctx context.Context, event *Event) error
	Publish(ctx context.Context, id string) (*Event, error)
	Unpublish(ctx context.Context, id string) (*Event, error)
	AssignStaff(ctx context.Context, eventID, staffID string) error
	RemoveStaff(ctx context.Context, eventID, staffID string) error
	ListAssignedStaff(ctx context.Context, eventID string) ([]User, error)
	ListAssignedEventsForStaff(ctx context.Context, staffID string) ([]EventWithStats, error)
	IsStaffAssigned(ctx context.Context, eventID, staffID string) (bool, error)
}

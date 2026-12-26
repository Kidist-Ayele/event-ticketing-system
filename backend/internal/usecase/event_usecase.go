package usecase

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
)

type EventUseCase struct {
	events domain.EventRepository
	users  domain.UserRepository
}

type CreateEventInput struct {
	Title       string
	Description string
	Category    string
	Venue       string
	PosterURL   string
	StartsAt    time.Time
	PriceCents  int
	Currency    string
	Capacity    int
}

type UpdateEventInput struct {
	Title       *string
	Description *string
	Category    *string
	Venue       *string
	PosterURL   *string
	StartsAt    *time.Time
	PriceCents  *int
	Capacity    *int
}

type OrganizerEventDetail struct {
	Event         domain.EventWithStats
	AssignedStaff []domain.User
}

func NewEventUseCase(events domain.EventRepository, users domain.UserRepository) *EventUseCase {
	return &EventUseCase{
		events: events,
		users:  users,
	}
}

func (uc *EventUseCase) ListPublished(ctx context.Context, filter domain.EventFilter) ([]domain.Event, error) {
	return uc.events.ListPublished(ctx, filter)
}

func (uc *EventUseCase) GetPublishedByID(ctx context.Context, id string) (*domain.Event, error) {
	return uc.events.GetPublishedByID(ctx, id)
}

func (uc *EventUseCase) CreateEvent(ctx context.Context, organizerID string, input CreateEventInput) (*domain.Event, error) {
	title := strings.TrimSpace(input.Title)
	venue := strings.TrimSpace(input.Venue)
	category := strings.ToLower(strings.TrimSpace(input.Category))
	currency := strings.ToUpper(strings.TrimSpace(input.Currency))

	if title == "" {
		return nil, fmt.Errorf("%w: title is required", domain.ErrInvalidInput)
	}
	if venue == "" {
		return nil, fmt.Errorf("%w: venue is required", domain.ErrInvalidInput)
	}
	if input.StartsAt.IsZero() {
		return nil, fmt.Errorf("%w: starts_at is required", domain.ErrInvalidInput)
	}
	if input.PriceCents < 0 {
		return nil, fmt.Errorf("%w: price_cents must be >= 0", domain.ErrInvalidInput)
	}
	if input.Capacity <= 0 {
		return nil, fmt.Errorf("%w: capacity must be > 0", domain.ErrInvalidInput)
	}
	if category == "" {
		category = "general"
	}
	if currency == "" {
		currency = "ETB"
	}
	if len(currency) != 3 {
		return nil, fmt.Errorf("%w: currency must be a 3-letter ISO code", domain.ErrInvalidInput)
	}

	ev := &domain.Event{
		OrganizerID: organizerID,
		Title:       title,
		Description: strings.TrimSpace(input.Description),
		Category:    category,
		Venue:       venue,
		PosterURL:   strings.TrimSpace(input.PosterURL),
		StartsAt:    input.StartsAt,
		PriceCents:  input.PriceCents,
		Currency:    currency,
		Capacity:    input.Capacity,
		Status:      domain.EventStatusDraft,
	}

	if err := uc.events.Create(ctx, ev); err != nil {
		return nil, err
	}
	return ev, nil
}

func (uc *EventUseCase) ListOrganizerEvents(ctx context.Context, organizerID string) ([]domain.EventWithStats, error) {
	return uc.events.ListByOrganizer(ctx, organizerID)
}

func (uc *EventUseCase) GetOrganizerEventDetail(ctx context.Context, organizerID, eventID string) (*OrganizerEventDetail, error) {
	ev, err := uc.events.GetByIDWithStats(ctx, eventID)
	if err != nil {
		return nil, err
	}
	if ev.OrganizerID != organizerID {
		return nil, domain.ErrForbidden
	}

	staff, err := uc.events.ListAssignedStaff(ctx, eventID)
	if err != nil {
		return nil, err
	}

	return &OrganizerEventDetail{
		Event:         *ev,
		AssignedStaff: staff,
	}, nil
}

func (uc *EventUseCase) UpdateEvent(ctx context.Context, organizerID, eventID string, input UpdateEventInput) (*domain.Event, error) {
	ev, err := uc.events.GetByID(ctx, eventID)
	if err != nil {
		return nil, err
	}
	if ev.OrganizerID != organizerID {
		return nil, domain.ErrForbidden
	}

	if input.Title != nil {
		t := strings.TrimSpace(*input.Title)
		if t == "" {
			return nil, fmt.Errorf("%w: title cannot be empty", domain.ErrInvalidInput)
		}
		ev.Title = t
	}
	if input.Description != nil {
		ev.Description = strings.TrimSpace(*input.Description)
	}
	if input.Category != nil {
		c := strings.ToLower(strings.TrimSpace(*input.Category))
		if c != "" {
			ev.Category = c
		}
	}
	if input.Venue != nil {
		v := strings.TrimSpace(*input.Venue)
		if v == "" {
			return nil, fmt.Errorf("%w: venue cannot be empty", domain.ErrInvalidInput)
		}
		ev.Venue = v
	}
	if input.PosterURL != nil {
		ev.PosterURL = strings.TrimSpace(*input.PosterURL)
	}
	if input.StartsAt != nil {
		if input.StartsAt.IsZero() {
			return nil, fmt.Errorf("%w: starts_at cannot be empty", domain.ErrInvalidInput)
		}
		ev.StartsAt = *input.StartsAt
	}
	if input.PriceCents != nil {
		if *input.PriceCents < 0 {
			return nil, fmt.Errorf("%w: price_cents must be >= 0", domain.ErrInvalidInput)
		}
		ev.PriceCents = *input.PriceCents
	}
	if input.Capacity != nil {
		if *input.Capacity <= 0 {
			return nil, fmt.Errorf("%w: capacity must be > 0", domain.ErrInvalidInput)
		}
		ev.Capacity = *input.Capacity
	}

	if err := uc.events.Update(ctx, ev); err != nil {
		return nil, err
	}
	return ev, nil
}

func (uc *EventUseCase) PublishEvent(ctx context.Context, organizerID, eventID string) (*domain.Event, error) {
	ev, err := uc.events.GetByID(ctx, eventID)
	if err != nil {
		return nil, err
	}
	if ev.OrganizerID != organizerID {
		return nil, domain.ErrForbidden
	}
	if ev.Status == domain.EventStatusPublished {
		return ev, nil
	}
	return uc.events.Publish(ctx, eventID)
}

func (uc *EventUseCase) UnpublishEvent(ctx context.Context, organizerID, eventID string) (*domain.Event, error) {
	ev, err := uc.events.GetByID(ctx, eventID)
	if err != nil {
		return nil, err
	}
	if ev.OrganizerID != organizerID {
		return nil, domain.ErrForbidden
	}
	if ev.Status == domain.EventStatusDraft {
		return ev, nil
	}
	if ev.SoldCount > 0 {
		return nil, domain.ErrCannotUnpublishSold
	}
	return uc.events.Unpublish(ctx, eventID)
}

func (uc *EventUseCase) ListAvailableStaff(ctx context.Context) ([]domain.User, error) {
	return uc.users.ListByRole(ctx, domain.RoleStaff)
}

func (uc *EventUseCase) AssignStaff(ctx context.Context, organizerID, eventID, staffID string) ([]domain.User, error) {
	ev, err := uc.events.GetByID(ctx, eventID)
	if err != nil {
		return nil, err
	}
	if ev.OrganizerID != organizerID {
		return nil, domain.ErrForbidden
	}

	staffUser, err := uc.users.FindByID(ctx, staffID)
	if err != nil {
		return nil, err
	}
	if staffUser.Role != domain.RoleStaff {
		return nil, fmt.Errorf("%w: only users with role 'staff' can be assigned to an event", domain.ErrInvalidInput)
	}

	if err := uc.events.AssignStaff(ctx, eventID, staffID); err != nil {
		return nil, err
	}
	return uc.events.ListAssignedStaff(ctx, eventID)
}

func (uc *EventUseCase) RemoveStaff(ctx context.Context, organizerID, eventID, staffID string) error {
	ev, err := uc.events.GetByID(ctx, eventID)
	if err != nil {
		return err
	}
	if ev.OrganizerID != organizerID {
		return domain.ErrForbidden
	}
	return uc.events.RemoveStaff(ctx, eventID, staffID)
}

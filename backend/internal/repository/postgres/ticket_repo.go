package postgres

import (
	"context"
	"errors"
	"fmt"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type TicketRepo struct {
	db *pgxpool.Pool
}

func NewTicketRepo(db *pgxpool.Pool) *TicketRepo {
	return &TicketRepo{db: db}
}

func (r *TicketRepo) ListByAttendee(ctx context.Context, attendeeID string) ([]domain.TicketWithEvent, error) {
	const query = `
		SELECT t.id, t.order_id, t.event_id, t.attendee_id, t.code, t.status,
		       t.checked_in_at, t.checked_in_by, t.created_at,
		       e.title, e.category, e.venue, e.poster_url, e.starts_at, e.currency,
		       o.unit_price_cents
		FROM tickets t
		JOIN events e ON e.id = t.event_id
		JOIN orders o ON o.id = t.order_id
		WHERE t.attendee_id = $1
		ORDER BY t.created_at DESC
	`
	rows, err := r.db.Query(ctx, query, attendeeID)
	if err != nil {
		return nil, fmt.Errorf("list attendee tickets: %w", err)
	}
	defer rows.Close()

	items := make([]domain.TicketWithEvent, 0)
	for rows.Next() {
		var item domain.TicketWithEvent
		var status string
		if err := rows.Scan(
			&item.ID, &item.OrderID, &item.EventID, &item.AttendeeID, &item.Code,
			&status, &item.CheckedInAt, &item.CheckedInBy, &item.CreatedAt,
			&item.EventTitle, &item.EventCategory, &item.EventVenue,
			&item.EventPosterURL, &item.EventStartsAt, &item.Currency,
			&item.UnitPriceCents,
		); err != nil {
			return nil, fmt.Errorf("scan attendee ticket: %w", err)
		}
		item.Status = domain.TicketStatus(status)
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate attendee tickets: %w", err)
	}
	return items, nil
}

// GetByIDForAttendee scopes lookup by attendee_id so users can never view another person's ticket (Rule 3).
func (r *TicketRepo) GetByIDForAttendee(ctx context.Context, ticketID, attendeeID string) (*domain.TicketWithEvent, error) {
	const query = `
		SELECT t.id, t.order_id, t.event_id, t.attendee_id, t.code, t.status,
		       t.checked_in_at, t.checked_in_by, t.created_at,
		       e.title, e.category, e.venue, e.poster_url, e.starts_at, e.currency,
		       o.unit_price_cents
		FROM tickets t
		JOIN events e ON e.id = t.event_id
		JOIN orders o ON o.id = t.order_id
		WHERE t.id = $1 AND t.attendee_id = $2
	`
	var item domain.TicketWithEvent
	var status string
	err := r.db.QueryRow(ctx, query, ticketID, attendeeID).Scan(
		&item.ID, &item.OrderID, &item.EventID, &item.AttendeeID, &item.Code,
		&status, &item.CheckedInAt, &item.CheckedInBy, &item.CreatedAt,
		&item.EventTitle, &item.EventCategory, &item.EventVenue,
		&item.EventPosterURL, &item.EventStartsAt, &item.Currency,
		&item.UnitPriceCents,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) || isInvalidUUIDErr(err) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("get attendee ticket: %w", err)
	}
	item.Status = domain.TicketStatus(status)
	return &item, nil
}

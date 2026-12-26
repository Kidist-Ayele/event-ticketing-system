package postgres

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type EventRepo struct {
	db *pgxpool.Pool
}

func NewEventRepo(db *pgxpool.Pool) *EventRepo {
	return &EventRepo{db: db}
}

func isInvalidUUIDErr(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "22P02"
}

func isCheckViolationErr(err error, constraint string) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "23514" && pgErr.ConstraintName == constraint
}

func (r *EventRepo) Create(ctx context.Context, event *domain.Event) error {
	const query = `
		INSERT INTO events (
			organizer_id, title, description, category, venue, poster_url,
			starts_at, price_cents, currency, capacity, sold_count, status
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, 'draft')
		RETURNING id, sold_count, status, created_at, updated_at
	`
	var status string
	err := r.db.QueryRow(ctx, query,
		event.OrganizerID,
		event.Title,
		event.Description,
		event.Category,
		event.Venue,
		event.PosterURL,
		event.StartsAt,
		event.PriceCents,
		event.Currency,
		event.Capacity,
	).Scan(&event.ID, &event.SoldCount, &status, &event.CreatedAt, &event.UpdatedAt)
	if err != nil {
		return fmt.Errorf("insert event: %w", err)
	}
	event.Status = domain.EventStatus(status)
	return nil
}

func (r *EventRepo) ListPublished(ctx context.Context, filter domain.EventFilter) ([]domain.Event, error) {
	args := make([]any, 0, 2)
	clauses := []string{"status = 'published'"}

	if cat := strings.TrimSpace(filter.Category); cat != "" && !strings.EqualFold(cat, "all") {
		args = append(args, strings.ToLower(cat))
		clauses = append(clauses, fmt.Sprintf("lower(category) = $%d", len(args)))
	}
	if q := strings.TrimSpace(filter.Query); q != "" {
		args = append(args, "%"+q+"%")
		clauses = append(clauses, fmt.Sprintf("(title ILIKE $%d OR venue ILIKE $%d OR description ILIKE $%d)", len(args), len(args), len(args)))
	}

	query := fmt.Sprintf(`
		SELECT id, organizer_id, title, description, category, venue, poster_url,
		       starts_at, price_cents, currency, capacity, sold_count, status,
		       created_at, updated_at
		FROM events
		WHERE %s
		ORDER BY starts_at ASC
	`, strings.Join(clauses, " AND "))

	rows, err := r.db.Query(ctx, query, args...)
	if err != nil {
		return nil, fmt.Errorf("list published events: %w", err)
	}
	defer rows.Close()

	events := make([]domain.Event, 0)
	for rows.Next() {
		ev, err := scanEvent(rows)
		if err != nil {
			return nil, fmt.Errorf("scan published event: %w", err)
		}
		events = append(events, *ev)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate published events: %w", err)
	}
	return events, nil
}

func (r *EventRepo) GetPublishedByID(ctx context.Context, id string) (*domain.Event, error) {
	const query = `
		SELECT id, organizer_id, title, description, category, venue, poster_url,
		       starts_at, price_cents, currency, capacity, sold_count, status,
		       created_at, updated_at
		FROM events
		WHERE id = $1 AND status = 'published'
	`
	ev, err := scanEvent(r.db.QueryRow(ctx, query, id))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) || isInvalidUUIDErr(err) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("get published event: %w", err)
	}
	return ev, nil
}

func (r *EventRepo) GetByID(ctx context.Context, id string) (*domain.Event, error) {
	const query = `
		SELECT id, organizer_id, title, description, category, venue, poster_url,
		       starts_at, price_cents, currency, capacity, sold_count, status,
		       created_at, updated_at
		FROM events
		WHERE id = $1
	`
	ev, err := scanEvent(r.db.QueryRow(ctx, query, id))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) || isInvalidUUIDErr(err) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("get event by id: %w", err)
	}
	return ev, nil
}

func (r *EventRepo) ListByOrganizer(ctx context.Context, organizerID string) ([]domain.EventWithStats, error) {
	const query = `
		SELECT e.id, e.organizer_id, e.title, e.description, e.category, e.venue, e.poster_url,
		       e.starts_at, e.price_cents, e.currency, e.capacity, e.sold_count, e.status,
		       e.created_at, e.updated_at,
		       COALESCE(t.checked_in_count, 0) AS checked_in_count,
		       COALESCE(o.revenue_cents, 0)    AS revenue_cents
		FROM events e
		LEFT JOIN (
			SELECT event_id, COUNT(*)::int AS checked_in_count
			FROM tickets
			WHERE status = 'checked_in'
			GROUP BY event_id
		) t ON t.event_id = e.id
		LEFT JOIN (
			SELECT event_id, SUM(total_cents)::int AS revenue_cents
			FROM orders
			WHERE status = 'paid'
			GROUP BY event_id
		) o ON o.event_id = e.id
		WHERE e.organizer_id = $1
		ORDER BY e.created_at DESC
	`
	rows, err := r.db.Query(ctx, query, organizerID)
	if err != nil {
		return nil, fmt.Errorf("list organizer events: %w", err)
	}
	defer rows.Close()

	return scanEventsWithStats(rows)
}

func (r *EventRepo) GetByIDWithStats(ctx context.Context, id string) (*domain.EventWithStats, error) {
	const query = `
		SELECT e.id, e.organizer_id, e.title, e.description, e.category, e.venue, e.poster_url,
		       e.starts_at, e.price_cents, e.currency, e.capacity, e.sold_count, e.status,
		       e.created_at, e.updated_at,
		       COALESCE(t.checked_in_count, 0) AS checked_in_count,
		       COALESCE(o.revenue_cents, 0)    AS revenue_cents
		FROM events e
		LEFT JOIN (
			SELECT event_id, COUNT(*)::int AS checked_in_count
			FROM tickets
			WHERE status = 'checked_in'
			GROUP BY event_id
		) t ON t.event_id = e.id
		LEFT JOIN (
			SELECT event_id, SUM(total_cents)::int AS revenue_cents
			FROM orders
			WHERE status = 'paid'
			GROUP BY event_id
		) o ON o.event_id = e.id
		WHERE e.id = $1
	`
	ev, err := scanEventWithStats(r.db.QueryRow(ctx, query, id))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) || isInvalidUUIDErr(err) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("get event with stats: %w", err)
	}
	return ev, nil
}

func (r *EventRepo) Update(ctx context.Context, event *domain.Event) error {
	// Atomic check ensures capacity cannot be lowered below sold_count under concurrent purchases.
	const query = `
		UPDATE events
		SET title = $1,
		    description = $2,
		    category = $3,
		    venue = $4,
		    poster_url = $5,
		    starts_at = $6,
		    price_cents = $7,
		    capacity = $8,
		    updated_at = NOW()
		WHERE id = $9 AND sold_count <= $8
		RETURNING sold_count, status, updated_at
	`
	var status string
	err := r.db.QueryRow(ctx, query,
		event.Title,
		event.Description,
		event.Category,
		event.Venue,
		event.PosterURL,
		event.StartsAt,
		event.PriceCents,
		event.Capacity,
		event.ID,
	).Scan(&event.SoldCount, &status, &event.UpdatedAt)
	if err != nil {
		if isCheckViolationErr(err, "events_sold_within_capacity") {
			return domain.ErrCapacityBelowSold
		}
		if errors.Is(err, pgx.ErrNoRows) {
			// Distinguish between missing event vs capacity below current sold_count.
			existing, getErr := r.GetByID(ctx, event.ID)
			if getErr != nil {
				return getErr
			}
			if event.Capacity < existing.SoldCount {
				return domain.ErrCapacityBelowSold
			}
			return domain.ErrNotFound
		}
		if isInvalidUUIDErr(err) {
			return domain.ErrNotFound
		}
		return fmt.Errorf("update event: %w", err)
	}
	event.Status = domain.EventStatus(status)
	return nil
}

func (r *EventRepo) Publish(ctx context.Context, id string) (*domain.Event, error) {
	const query = `
		UPDATE events
		SET status = 'published', updated_at = NOW()
		WHERE id = $1
		RETURNING id, organizer_id, title, description, category, venue, poster_url,
		          starts_at, price_cents, currency, capacity, sold_count, status,
		          created_at, updated_at
	`
	ev, err := scanEvent(r.db.QueryRow(ctx, query, id))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) || isInvalidUUIDErr(err) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("publish event: %w", err)
	}
	return ev, nil
}

// Unpublish reverts an event back to draft atomically ONLY when zero tickets have been sold.
func (r *EventRepo) Unpublish(ctx context.Context, id string) (*domain.Event, error) {
	const query = `
		UPDATE events
		SET status = 'draft', updated_at = NOW()
		WHERE id = $1 AND sold_count = 0
		RETURNING id, organizer_id, title, description, category, venue, poster_url,
		          starts_at, price_cents, currency, capacity, sold_count, status,
		          created_at, updated_at
	`
	ev, err := scanEvent(r.db.QueryRow(ctx, query, id))
	if err != nil {
		if isInvalidUUIDErr(err) {
			return nil, domain.ErrNotFound
		}
		if errors.Is(err, pgx.ErrNoRows) {
			existing, getErr := r.GetByID(ctx, id)
			if getErr != nil {
				return nil, getErr
			}
			if existing.SoldCount > 0 {
				return nil, domain.ErrCannotUnpublishSold
			}
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("unpublish event: %w", err)
	}
	return ev, nil
}

func (r *EventRepo) AssignStaff(ctx context.Context, eventID, staffID string) error {
	const query = `
		INSERT INTO event_staff (event_id, user_id)
		VALUES ($1, $2)
		ON CONFLICT (event_id, user_id) DO NOTHING
	`
	if _, err := r.db.Exec(ctx, query, eventID, staffID); err != nil {
		if isInvalidUUIDErr(err) {
			return domain.ErrNotFound
		}
		return fmt.Errorf("assign staff: %w", err)
	}
	return nil
}

func (r *EventRepo) RemoveStaff(ctx context.Context, eventID, staffID string) error {
	const query = `DELETE FROM event_staff WHERE event_id = $1 AND user_id = $2`
	if _, err := r.db.Exec(ctx, query, eventID, staffID); err != nil {
		if isInvalidUUIDErr(err) {
			return domain.ErrNotFound
		}
		return fmt.Errorf("remove staff: %w", err)
	}
	return nil
}

func (r *EventRepo) ListAssignedStaff(ctx context.Context, eventID string) ([]domain.User, error) {
	const query = `
		SELECT u.id, u.name, u.email, u.role, u.created_at
		FROM event_staff es
		JOIN users u ON u.id = es.user_id
		WHERE es.event_id = $1
		ORDER BY u.name ASC, u.email ASC
	`
	rows, err := r.db.Query(ctx, query, eventID)
	if err != nil {
		if isInvalidUUIDErr(err) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("list assigned staff: %w", err)
	}
	defer rows.Close()

	staff := make([]domain.User, 0)
	for rows.Next() {
		var u domain.User
		var roleStr string
		if err := rows.Scan(&u.ID, &u.Name, &u.Email, &roleStr, &u.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan assigned staff: %w", err)
		}
		u.Role = domain.Role(roleStr)
		staff = append(staff, u)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate assigned staff: %w", err)
	}
	return staff, nil
}

func (r *EventRepo) ListAssignedEventsForStaff(ctx context.Context, staffID string) ([]domain.EventWithStats, error) {
	const query = `
		SELECT e.id, e.organizer_id, e.title, e.description, e.category, e.venue, e.poster_url,
		       e.starts_at, e.price_cents, e.currency, e.capacity, e.sold_count, e.status,
		       e.created_at, e.updated_at,
		       COALESCE(t.checked_in_count, 0) AS checked_in_count,
		       0                               AS revenue_cents
		FROM event_staff es
		JOIN events e ON e.id = es.event_id
		LEFT JOIN (
			SELECT event_id, COUNT(*)::int AS checked_in_count
			FROM tickets
			WHERE status = 'checked_in'
			GROUP BY event_id
		) t ON t.event_id = e.id
		WHERE es.user_id = $1
		ORDER BY e.starts_at ASC
	`
	rows, err := r.db.Query(ctx, query, staffID)
	if err != nil {
		return nil, fmt.Errorf("list assigned events for staff: %w", err)
	}
	defer rows.Close()

	return scanEventsWithStats(rows)
}

func (r *EventRepo) IsStaffAssigned(ctx context.Context, eventID, staffID string) (bool, error) {
	const query = `SELECT EXISTS (SELECT 1 FROM event_staff WHERE event_id = $1 AND user_id = $2)`
	var assigned bool
	if err := r.db.QueryRow(ctx, query, eventID, staffID).Scan(&assigned); err != nil {
		if isInvalidUUIDErr(err) {
			return false, nil
		}
		return false, fmt.Errorf("check staff assignment: %w", err)
	}
	return assigned, nil
}

type rowScanner interface {
	Scan(dest ...any) error
}

func scanEvent(row rowScanner) (*domain.Event, error) {
	var ev domain.Event
	var status string
	err := row.Scan(
		&ev.ID, &ev.OrganizerID, &ev.Title, &ev.Description, &ev.Category,
		&ev.Venue, &ev.PosterURL, &ev.StartsAt, &ev.PriceCents, &ev.Currency,
		&ev.Capacity, &ev.SoldCount, &status, &ev.CreatedAt, &ev.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	ev.Status = domain.EventStatus(status)
	return &ev, nil
}

func scanEventWithStats(row rowScanner) (*domain.EventWithStats, error) {
	var ev domain.EventWithStats
	var status string
	err := row.Scan(
		&ev.ID, &ev.OrganizerID, &ev.Title, &ev.Description, &ev.Category,
		&ev.Venue, &ev.PosterURL, &ev.StartsAt, &ev.PriceCents, &ev.Currency,
		&ev.Capacity, &ev.SoldCount, &status, &ev.CreatedAt, &ev.UpdatedAt,
		&ev.CheckedInCount, &ev.RevenueCents,
	)
	if err != nil {
		return nil, err
	}
	ev.Status = domain.EventStatus(status)
	return &ev, nil
}

func scanEventsWithStats(rows pgx.Rows) ([]domain.EventWithStats, error) {
	items := make([]domain.EventWithStats, 0)
	for rows.Next() {
		ev, err := scanEventWithStats(rows)
		if err != nil {
			return nil, fmt.Errorf("scan event with stats: %w", err)
		}
		items = append(items, *ev)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate events with stats: %w", err)
	}
	return items, nil
}

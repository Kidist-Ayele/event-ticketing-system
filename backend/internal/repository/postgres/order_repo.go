package postgres

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type OrderRepo struct {
	db *pgxpool.Pool
}

func NewOrderRepo(db *pgxpool.Pool) *OrderRepo {
	return &OrderRepo{db: db}
}

func isUniqueViolationErr(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "23505"
}

func (r *OrderRepo) FindByIdempotencyKey(ctx context.Context, attendeeID, key string) (*domain.Order, []domain.Ticket, error) {
	const orderQuery = `
		SELECT id, event_id, attendee_id, quantity, unit_price_cents, total_cents,
		       status, idempotency_key, failure_reason, created_at
		FROM orders
		WHERE attendee_id = $1 AND idempotency_key = $2
	`
	var o domain.Order
	var status string
	err := r.db.QueryRow(ctx, orderQuery, attendeeID, key).Scan(
		&o.ID, &o.EventID, &o.AttendeeID, &o.Quantity, &o.UnitPriceCents, &o.TotalCents,
		&status, &o.IdempotencyKey, &o.FailureReason, &o.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil, domain.ErrNotFound
		}
		return nil, nil, fmt.Errorf("find order by idempotency key: %w", err)
	}
	o.Status = domain.OrderStatus(status)

	tickets, err := listTicketsByOrder(ctx, r.db, o.ID)
	if err != nil {
		return nil, nil, err
	}
	return &o, tickets, nil
}

// PurchaseTickets atomically reserves inventory, creates a paid order, and issues QR tickets
// inside a single PostgreSQL transaction so concurrent buyers can never oversell an event.
func (r *OrderRepo) PurchaseTickets(
	ctx context.Context,
	eventID, attendeeID string,
	quantity int,
	idempotencyKey *string,
	codes []string,
) (*domain.PurchaseResult, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("begin purchase tx: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	// Step 1 (Rule 1): Single atomic conditional UPDATE locks the event row in PostgreSQL.
	// Concurrent buyers serialize on this row and re-check (sold_count + qty <= capacity).
	const reserveQuery = `
		UPDATE events
		SET sold_count = sold_count + $1, updated_at = NOW()
		WHERE id = $2
		  AND status = 'published'
		  AND starts_at > NOW()
		  AND sold_count + $1 <= capacity
		RETURNING price_cents
	`
	var unitPriceCents int
	err = tx.QueryRow(ctx, reserveQuery, quantity, eventID).Scan(&unitPriceCents)
	if err != nil {
		if isInvalidUUIDErr(err) {
			return nil, domain.ErrNotFound
		}
		if isCheckViolationErr(err, "events_sold_within_capacity") {
			return nil, domain.ErrInsufficientStock
		}
		if errors.Is(err, pgx.ErrNoRows) {
			// Inspect inside the same tx to return the exact reason.
			var status string
			var capacity, soldCount int
			var startsAt time.Time
			checkErr := tx.QueryRow(ctx,
				"SELECT status, capacity, sold_count, starts_at FROM events WHERE id = $1",
				eventID,
			).Scan(&status, &capacity, &soldCount, &startsAt)
			if checkErr != nil {
				if errors.Is(checkErr, pgx.ErrNoRows) {
					return nil, domain.ErrNotFound
				}
				return nil, fmt.Errorf("inspect event after failed reserve: %w", checkErr)
			}
			if domain.EventStatus(status) != domain.EventStatusPublished {
				return nil, domain.ErrEventNotPublished
			}
			if !startsAt.After(time.Now()) {
				return nil, domain.ErrEventStarted
			}
			return nil, domain.ErrInsufficientStock
		}
		return nil, fmt.Errorf("reserve event tickets: %w", err)
	}

	// Step 2: Create paid order using the server-side snapshotted price.
	totalCents := quantity * unitPriceCents
	const insertOrderQuery = `
		INSERT INTO orders (event_id, attendee_id, quantity, unit_price_cents, total_cents, status, idempotency_key)
		VALUES ($1, $2, $3, $4, $5, 'paid', $6)
		RETURNING id, event_id, attendee_id, quantity, unit_price_cents, total_cents,
		          status, idempotency_key, failure_reason, created_at
	`
	var order domain.Order
	var status string
	err = tx.QueryRow(ctx, insertOrderQuery,
		eventID, attendeeID, quantity, unitPriceCents, totalCents, idempotencyKey,
	).Scan(
		&order.ID, &order.EventID, &order.AttendeeID, &order.Quantity,
		&order.UnitPriceCents, &order.TotalCents, &status,
		&order.IdempotencyKey, &order.FailureReason, &order.CreatedAt,
	)
	if err != nil {
		// Concurrent duplicate retry with the same Idempotency-Key: roll back & replay winning order.
		if isUniqueViolationErr(err) && idempotencyKey != nil {
			_ = tx.Rollback(ctx)
			existing, tickets, findErr := r.FindByIdempotencyKey(ctx, attendeeID, *idempotencyKey)
			if findErr != nil {
				return nil, findErr
			}
			return &domain.PurchaseResult{
				Order:    *existing,
				Tickets:  tickets,
				Replayed: true,
			}, nil
		}
		return nil, fmt.Errorf("insert paid order: %w", err)
	}
	order.Status = domain.OrderStatus(status)

	// Step 3: Issue one unique QR ticket per quantity purchased.
	const insertTicketQuery = `
		INSERT INTO tickets (order_id, event_id, attendee_id, code, status)
		VALUES ($1, $2, $3, $4, 'valid')
		RETURNING id, order_id, event_id, attendee_id, code, status, checked_in_at, checked_in_by, created_at
	`
	tickets := make([]domain.Ticket, 0, len(codes))
	for _, code := range codes {
		var t domain.Ticket
		var tStatus string
		if err := tx.QueryRow(ctx, insertTicketQuery, order.ID, eventID, attendeeID, code).Scan(
			&t.ID, &t.OrderID, &t.EventID, &t.AttendeeID, &t.Code,
			&tStatus, &t.CheckedInAt, &t.CheckedInBy, &t.CreatedAt,
		); err != nil {
			return nil, fmt.Errorf("insert ticket: %w", err)
		}
		t.Status = domain.TicketStatus(tStatus)
		tickets = append(tickets, t)
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("commit purchase tx: %w", err)
	}

	return &domain.PurchaseResult{
		Order:   order,
		Tickets: tickets,
	}, nil
}

// RecordFailedOrder logs a declined simulated payment without consuming any inventory or issuing tickets.
func (r *OrderRepo) RecordFailedOrder(
	ctx context.Context,
	eventID, attendeeID string,
	quantity int,
	idempotencyKey *string,
	reason string,
) (*domain.Order, error) {
	var status string
	var unitPriceCents int
	var startsAt time.Time
	err := r.db.QueryRow(ctx, "SELECT status, price_cents, starts_at FROM events WHERE id = $1", eventID).
		Scan(&status, &unitPriceCents, &startsAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) || isInvalidUUIDErr(err) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("lookup event for failed order: %w", err)
	}
	if domain.EventStatus(status) != domain.EventStatusPublished {
		return nil, domain.ErrEventNotPublished
	}
	if !startsAt.After(time.Now()) {
		return nil, domain.ErrEventStarted
	}

	totalCents := quantity * unitPriceCents
	const query = `
		INSERT INTO orders (event_id, attendee_id, quantity, unit_price_cents, total_cents, status, idempotency_key, failure_reason)
		VALUES ($1, $2, $3, $4, $5, 'failed', $6, $7)
		RETURNING id, event_id, attendee_id, quantity, unit_price_cents, total_cents,
		          status, idempotency_key, failure_reason, created_at
	`
	var order domain.Order
	var orderStatus string
	err = r.db.QueryRow(ctx, query,
		eventID, attendeeID, quantity, unitPriceCents, totalCents, idempotencyKey, reason,
	).Scan(
		&order.ID, &order.EventID, &order.AttendeeID, &order.Quantity,
		&order.UnitPriceCents, &order.TotalCents, &orderStatus,
		&order.IdempotencyKey, &order.FailureReason, &order.CreatedAt,
	)
	if err != nil {
		if isUniqueViolationErr(err) && idempotencyKey != nil {
			existing, _, findErr := r.FindByIdempotencyKey(ctx, attendeeID, *idempotencyKey)
			if findErr != nil {
				return nil, findErr
			}
			return existing, nil
		}
		return nil, fmt.Errorf("insert failed order: %w", err)
	}
	order.Status = domain.OrderStatus(orderStatus)
	return &order, nil
}

func (r *OrderRepo) ListByAttendee(ctx context.Context, attendeeID string) ([]domain.OrderWithEvent, error) {
	const query = `
		SELECT o.id, o.event_id, o.attendee_id, o.quantity, o.unit_price_cents, o.total_cents,
		       o.status, o.idempotency_key, o.failure_reason, o.created_at,
		       e.title, e.venue, e.starts_at, e.currency
		FROM orders o
		JOIN events e ON e.id = o.event_id
		WHERE o.attendee_id = $1
		ORDER BY o.created_at DESC
	`
	rows, err := r.db.Query(ctx, query, attendeeID)
	if err != nil {
		return nil, fmt.Errorf("list attendee orders: %w", err)
	}
	defer rows.Close()

	items := make([]domain.OrderWithEvent, 0)
	for rows.Next() {
		var item domain.OrderWithEvent
		var status string
		if err := rows.Scan(
			&item.ID, &item.EventID, &item.AttendeeID, &item.Quantity,
			&item.UnitPriceCents, &item.TotalCents, &status,
			&item.IdempotencyKey, &item.FailureReason, &item.CreatedAt,
			&item.EventTitle, &item.EventVenue, &item.EventStartsAt, &item.Currency,
		); err != nil {
			return nil, fmt.Errorf("scan attendee order: %w", err)
		}
		item.Status = domain.OrderStatus(status)
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate attendee orders: %w", err)
	}
	return items, nil
}

func listTicketsByOrder(ctx context.Context, db *pgxpool.Pool, orderID string) ([]domain.Ticket, error) {
	const query = `
		SELECT id, order_id, event_id, attendee_id, code, status, checked_in_at, checked_in_by, created_at
		FROM tickets
		WHERE order_id = $1
		ORDER BY created_at ASC
	`
	rows, err := db.Query(ctx, query, orderID)
	if err != nil {
		return nil, fmt.Errorf("list tickets by order: %w", err)
	}
	defer rows.Close()

	tickets := make([]domain.Ticket, 0)
	for rows.Next() {
		var t domain.Ticket
		var status string
		if err := rows.Scan(
			&t.ID, &t.OrderID, &t.EventID, &t.AttendeeID, &t.Code,
			&status, &t.CheckedInAt, &t.CheckedInBy, &t.CreatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan order ticket: %w", err)
		}
		t.Status = domain.TicketStatus(status)
		tickets = append(tickets, t)
	}
	return tickets, rows.Err()
}

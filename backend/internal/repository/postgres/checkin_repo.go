package postgres

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type CheckInRepo struct {
	db *pgxpool.Pool
}

func NewCheckInRepo(db *pgxpool.Pool) *CheckInRepo {
	return &CheckInRepo{db: db}
}

// CheckInTicket atomically admits a valid ticket for the target event exactly once
// and always records the attempt (admitted or refused) in check_in_logs.
func (r *CheckInRepo) CheckInTicket(ctx context.Context, eventID, staffID, code string) (*domain.CheckInOutcome, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("begin check-in tx: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	// Rule 2: Single atomic conditional UPDATE ensures concurrent scans can only admit once.
	const admitQuery = `
		UPDATE tickets
		SET status = 'checked_in',
		    checked_in_at = NOW(),
		    checked_in_by = $1
		WHERE code = $2
		  AND event_id = $3
		  AND status = 'valid'
		RETURNING id, attendee_id, checked_in_at
	`
	var ticketID, attendeeID string
	var checkedInAt time.Time
	err = tx.QueryRow(ctx, admitQuery, staffID, code, eventID).Scan(&ticketID, &attendeeID, &checkedInAt)
	if err == nil {
		var attendeeName string
		_ = tx.QueryRow(ctx, "SELECT name FROM users WHERE id = $1", attendeeID).Scan(&attendeeName)

		if _, err := tx.Exec(ctx, `
			INSERT INTO check_in_logs (event_id, staff_id, ticket_id, attempted_code, result, reason)
			VALUES ($1, $2, $3, $4, 'admitted', 'admitted')
		`, eventID, staffID, ticketID, code); err != nil {
			return nil, fmt.Errorf("log admitted check-in: %w", err)
		}

		if err := tx.Commit(ctx); err != nil {
			return nil, fmt.Errorf("commit admitted check-in: %w", err)
		}

		return &domain.CheckInOutcome{
			Decision:     domain.CheckInAdmitted,
			Reason:       "admitted",
			Message:      "Valid ticket — admit attendee",
			Code:         code,
			TicketID:     &ticketID,
			AttendeeName: attendeeName,
			CheckedInAt:  &checkedInAt,
		}, nil
	}

	if !errors.Is(err, pgx.ErrNoRows) {
		if isInvalidUUIDErr(err) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("atomic check-in update: %w", err)
	}

	// 0 rows updated: inspect the ticket to report the exact refusal reason safely.
	const inspectQuery = `
		SELECT t.id, t.event_id, t.status, t.checked_in_at, COALESCE(u.name, '')
		FROM tickets t
		LEFT JOIN users u ON u.id = t.checked_in_by
		WHERE t.code = $1
	`
	var existingID, existingEventID, statusStr, checkedInByName string
	var existingCheckedInAt *time.Time
	inspectErr := tx.QueryRow(ctx, inspectQuery, code).Scan(
		&existingID, &existingEventID, &statusStr, &existingCheckedInAt, &checkedInByName,
	)

	outcome := &domain.CheckInOutcome{
		Decision: domain.CheckInRefused,
		Code:     code,
	}
	var logTicketID *string

	switch {
	case errors.Is(inspectErr, pgx.ErrNoRows):
		outcome.Reason = string(domain.RefusalInvalidCode)
		outcome.Message = "Ticket code not found"
	case inspectErr != nil:
		return nil, fmt.Errorf("inspect ticket for refusal reason: %w", inspectErr)
	case existingEventID != eventID:
		// Rule 3: Do not leak another event's metadata or ticket UUID on a wrong-event scan.
		outcome.Reason = string(domain.RefusalWrongEvent)
		outcome.Message = "This ticket is for a different event"
	case domain.TicketStatus(statusStr) == domain.TicketStatusCheckedIn:
		logTicketID = &existingID
		outcome.TicketID = &existingID
		outcome.Reason = string(domain.RefusalAlreadyCheckedIn)
		outcome.CheckedInAt = existingCheckedInAt
		outcome.CheckedInByName = checkedInByName
		if existingCheckedInAt != nil && checkedInByName != "" {
			outcome.Message = fmt.Sprintf("Already checked in at %s by %s",
				existingCheckedInAt.UTC().Format("15:04 UTC"), checkedInByName)
		} else if existingCheckedInAt != nil {
			outcome.Message = fmt.Sprintf("Already checked in at %s",
				existingCheckedInAt.UTC().Format("15:04 UTC"))
		} else {
			outcome.Message = "This ticket has already been checked in"
		}
	case domain.TicketStatus(statusStr) == domain.TicketStatusCancelled:
		logTicketID = &existingID
		outcome.TicketID = &existingID
		outcome.Reason = string(domain.RefusalCancelled)
		outcome.Message = "This ticket has been cancelled"
	default:
		outcome.Reason = string(domain.RefusalInvalidCode)
		outcome.Message = "Ticket cannot be used for entry"
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO check_in_logs (event_id, staff_id, ticket_id, attempted_code, result, reason)
		VALUES ($1, $2, $3, $4, 'refused', $5)
	`, eventID, staffID, logTicketID, code, outcome.Reason); err != nil {
		return nil, fmt.Errorf("log refused check-in: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("commit refused check-in: %w", err)
	}

	return outcome, nil
}

func (r *CheckInRepo) ListRecentLogs(ctx context.Context, eventID string, limit int) ([]domain.CheckInLog, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}
	const query = `
		SELECT l.id, l.event_id, l.staff_id, u.name, l.ticket_id,
		       l.attempted_code, l.result, l.reason, l.created_at
		FROM check_in_logs l
		JOIN users u ON u.id = l.staff_id
		WHERE l.event_id = $1
		ORDER BY l.created_at DESC
		LIMIT $2
	`
	rows, err := r.db.Query(ctx, query, eventID, limit)
	if err != nil {
		if isInvalidUUIDErr(err) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("list check-in logs: %w", err)
	}
	defer rows.Close()

	logs := make([]domain.CheckInLog, 0)
	for rows.Next() {
		var l domain.CheckInLog
		var result string
		if err := rows.Scan(
			&l.ID, &l.EventID, &l.StaffID, &l.StaffName, &l.TicketID,
			&l.AttemptedCode, &result, &l.Reason, &l.CreatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan check-in log: %w", err)
		}
		l.Result = domain.CheckInDecision(result)
		logs = append(logs, l)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate check-in logs: %w", err)
	}
	return logs, nil
}

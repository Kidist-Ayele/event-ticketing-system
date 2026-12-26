package usecase

import (
	"context"
	"fmt"
	"strings"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
)

type CheckInUseCase struct {
	events   domain.EventRepository
	checkIns domain.CheckInRepository
}

func NewCheckInUseCase(events domain.EventRepository, checkIns domain.CheckInRepository) *CheckInUseCase {
	return &CheckInUseCase{
		events:   events,
		checkIns: checkIns,
	}
}

func (uc *CheckInUseCase) ListAssignedEvents(ctx context.Context, staffID string) ([]domain.EventWithStats, error) {
	return uc.events.ListAssignedEventsForStaff(ctx, staffID)
}

func (uc *CheckInUseCase) CheckIn(ctx context.Context, eventID, staffID, rawCode string) (*domain.CheckInOutcome, error) {
	code := strings.ToUpper(strings.TrimSpace(rawCode))
	if code == "" {
		return nil, fmt.Errorf("%w: ticket code is required", domain.ErrInvalidInput)
	}

	// Rule 3: Door staff can only scan tickets for events explicitly assigned to them.
	assigned, err := uc.events.IsStaffAssigned(ctx, eventID, staffID)
	if err != nil {
		return nil, err
	}
	if !assigned {
		return nil, domain.ErrForbidden
	}

	return uc.checkIns.CheckInTicket(ctx, eventID, staffID, code)
}

func (uc *CheckInUseCase) ListStaffEventLogs(ctx context.Context, eventID, staffID string, limit int) ([]domain.CheckInLog, error) {
	assigned, err := uc.events.IsStaffAssigned(ctx, eventID, staffID)
	if err != nil {
		return nil, err
	}
	if !assigned {
		return nil, domain.ErrForbidden
	}
	return uc.checkIns.ListRecentLogs(ctx, eventID, limit)
}

func (uc *CheckInUseCase) ListOrganizerEventLogs(ctx context.Context, eventID, organizerID string, limit int) ([]domain.CheckInLog, error) {
	ev, err := uc.events.GetByID(ctx, eventID)
	if err != nil {
		return nil, err
	}
	if ev.OrganizerID != organizerID {
		return nil, domain.ErrForbidden
	}
	return uc.checkIns.ListRecentLogs(ctx, eventID, limit)
}

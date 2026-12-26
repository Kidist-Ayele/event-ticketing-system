package usecase

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/pkg/tokencode"
)

const maxTicketsPerOrder = 10

type OrderUseCase struct {
	orders  domain.OrderRepository
	tickets domain.TicketRepository
}

type PurchaseInput struct {
	EventID         string
	AttendeeID      string
	Quantity        int
	SimulatePayment domain.PaymentSimulation
	IdempotencyKey  string
}

func NewOrderUseCase(orders domain.OrderRepository, tickets domain.TicketRepository) *OrderUseCase {
	return &OrderUseCase{
		orders:  orders,
		tickets: tickets,
	}
}

func (uc *OrderUseCase) Purchase(ctx context.Context, input PurchaseInput) (*domain.PurchaseResult, error) {
	if input.Quantity < 1 || input.Quantity > maxTicketsPerOrder {
		return nil, fmt.Errorf("%w: quantity must be between 1 and %d", domain.ErrInvalidInput, maxTicketsPerOrder)
	}
	if input.SimulatePayment != domain.PaymentSucceed && input.SimulatePayment != domain.PaymentFail {
		return nil, fmt.Errorf("%w: simulate_payment must be 'succeed' or 'fail'", domain.ErrInvalidInput)
	}

	var idemKey *string
	if trimmed := strings.TrimSpace(input.IdempotencyKey); trimmed != "" {
		if len(trimmed) > 128 {
			return nil, fmt.Errorf("%w: idempotency key must be <= 128 characters", domain.ErrInvalidInput)
		}
		idemKey = &trimmed

		// Fast path: return previously processed order without touching event inventory.
		existing, tickets, err := uc.orders.FindByIdempotencyKey(ctx, input.AttendeeID, trimmed)
		if err == nil {
			return &domain.PurchaseResult{
				Order:    *existing,
				Tickets:  tickets,
				Replayed: true,
			}, nil
		}
		if !errors.Is(err, domain.ErrNotFound) {
			return nil, err
		}
	}

	if input.SimulatePayment == domain.PaymentFail {
		order, err := uc.orders.RecordFailedOrder(
			ctx,
			input.EventID,
			input.AttendeeID,
			input.Quantity,
			idemKey,
			"simulated payment declined",
		)
		if err != nil {
			return nil, err
		}
		return &domain.PurchaseResult{
			Order:   *order,
			Tickets: []domain.Ticket{},
		}, nil
	}

	codes := make([]string, input.Quantity)
	for i := range codes {
		code, err := tokencode.Generate()
		if err != nil {
			return nil, err
		}
		codes[i] = code
	}

	return uc.orders.PurchaseTickets(ctx, input.EventID, input.AttendeeID, input.Quantity, idemKey, codes)
}

func (uc *OrderUseCase) ListMyOrders(ctx context.Context, attendeeID string) ([]domain.OrderWithEvent, error) {
	return uc.orders.ListByAttendee(ctx, attendeeID)
}

func (uc *OrderUseCase) ListMyTickets(ctx context.Context, attendeeID string) ([]domain.TicketWithEvent, error) {
	return uc.tickets.ListByAttendee(ctx, attendeeID)
}

func (uc *OrderUseCase) GetMyTicket(ctx context.Context, ticketID, attendeeID string) (*domain.TicketWithEvent, error) {
	return uc.tickets.GetByIDForAttendee(ctx, ticketID, attendeeID)
}

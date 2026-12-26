package handler

import (
	"net/http"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/dto"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/middleware"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/usecase"
	"github.com/gin-gonic/gin"
)

type OrderHandler struct {
	orderUC *usecase.OrderUseCase
}

func NewOrderHandler(orderUC *usecase.OrderUseCase) *OrderHandler {
	return &OrderHandler{orderUC: orderUC}
}

func (h *OrderHandler) Purchase(c *gin.Context) {
	var req dto.PurchaseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "quantity (1-10) and simulate_payment ('succeed' or 'fail') are required"})
		return
	}

	result, err := h.orderUC.Purchase(c.Request.Context(), usecase.PurchaseInput{
		EventID:         c.Param("id"),
		AttendeeID:      middleware.GetUserID(c),
		Quantity:        req.Quantity,
		SimulatePayment: req.SimulatePayment,
		IdempotencyKey:  c.GetHeader("Idempotency-Key"),
	})
	if err != nil {
		respondError(c, err)
		return
	}

	tickets := make([]dto.TicketResponse, 0, len(result.Tickets))
	for i := range result.Tickets {
		tickets = append(tickets, dto.ToTicketResponse(&result.Tickets[i]))
	}

	resp := dto.PurchaseResponse{
		Order:    dto.ToOrderResponse(&result.Order),
		Tickets:  tickets,
		Replayed: result.Replayed,
	}

	if result.Order.Status == domain.OrderStatusFailed {
		c.JSON(http.StatusPaymentRequired, resp)
		return
	}
	if result.Replayed {
		c.JSON(http.StatusOK, resp)
		return
	}
	c.JSON(http.StatusCreated, resp)
}

func (h *OrderHandler) ListMyOrders(c *gin.Context) {
	orders, err := h.orderUC.ListMyOrders(c.Request.Context(), middleware.GetUserID(c))
	if err != nil {
		respondError(c, err)
		return
	}

	items := make([]dto.OrderWithEventResponse, 0, len(orders))
	for i := range orders {
		o := &orders[i]
		items = append(items, dto.OrderWithEventResponse{
			OrderResponse: dto.ToOrderResponse(&o.Order),
			EventTitle:    o.EventTitle,
			EventVenue:    o.EventVenue,
			EventStartsAt: o.EventStartsAt,
			Currency:      o.Currency,
		})
	}
	c.JSON(http.StatusOK, gin.H{"orders": items})
}

func (h *OrderHandler) ListMyTickets(c *gin.Context) {
	tickets, err := h.orderUC.ListMyTickets(c.Request.Context(), middleware.GetUserID(c))
	if err != nil {
		respondError(c, err)
		return
	}

	items := make([]dto.TicketWithEventResponse, 0, len(tickets))
	for i := range tickets {
		t := &tickets[i]
		items = append(items, dto.TicketWithEventResponse{
			TicketResponse: dto.ToTicketResponse(&t.Ticket),
			EventTitle:     t.EventTitle,
			EventCategory:  t.EventCategory,
			EventVenue:     t.EventVenue,
			EventPosterURL: t.EventPosterURL,
			EventStartsAt:  t.EventStartsAt,
			Currency:       t.Currency,
			UnitPriceCents: t.UnitPriceCents,
		})
	}
	c.JSON(http.StatusOK, gin.H{"tickets": items})
}

func (h *OrderHandler) GetMyTicket(c *gin.Context) {
	ticket, err := h.orderUC.GetMyTicket(c.Request.Context(), c.Param("id"), middleware.GetUserID(c))
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, dto.TicketWithEventResponse{
		TicketResponse: dto.ToTicketResponse(&ticket.Ticket),
		EventTitle:     ticket.EventTitle,
		EventCategory:  ticket.EventCategory,
		EventVenue:     ticket.EventVenue,
		EventPosterURL: ticket.EventPosterURL,
		EventStartsAt:  ticket.EventStartsAt,
		Currency:       ticket.Currency,
		UnitPriceCents: ticket.UnitPriceCents,
	})
}

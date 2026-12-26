package dto

import (
	"time"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
)

type CheckInRequest struct {
	Code string `json:"code" binding:"required"`
}

type CheckInResponse struct {
	Decision        domain.CheckInDecision `json:"decision"`
	Reason          string                 `json:"reason"`
	Message         string                 `json:"message"`
	Code            string                 `json:"code"`
	TicketID        *string                `json:"ticket_id,omitempty"`
	AttendeeName    string                 `json:"attendee_name,omitempty"`
	CheckedInAt     *time.Time             `json:"checked_in_at,omitempty"`
	CheckedInByName string                 `json:"checked_in_by_name,omitempty"`
}

type CheckInLogResponse struct {
	ID            string                 `json:"id"`
	EventID       string                 `json:"event_id"`
	StaffID       string                 `json:"staff_id"`
	StaffName     string                 `json:"staff_name"`
	TicketID      *string                `json:"ticket_id,omitempty"`
	AttemptedCode string                 `json:"attempted_code"`
	Result        domain.CheckInDecision `json:"result"`
	Reason        string                 `json:"reason"`
	CreatedAt     time.Time              `json:"created_at"`
}

type StaffEventResponse struct {
	ID             string             `json:"id"`
	Title          string             `json:"title"`
	Category       string             `json:"category"`
	Venue          string             `json:"venue"`
	PosterURL      string             `json:"poster_url"`
	StartsAt       time.Time          `json:"starts_at"`
	Capacity       int                `json:"capacity"`
	SoldCount      int                `json:"sold_count"`
	CheckedInCount int                `json:"checked_in_count"`
	Status         domain.EventStatus `json:"status"`
}

func ToCheckInResponse(o *domain.CheckInOutcome) CheckInResponse {
	return CheckInResponse{
		Decision:        o.Decision,
		Reason:          o.Reason,
		Message:         o.Message,
		Code:            o.Code,
		TicketID:        o.TicketID,
		AttendeeName:    o.AttendeeName,
		CheckedInAt:     o.CheckedInAt,
		CheckedInByName: o.CheckedInByName,
	}
}

func ToCheckInLogResponses(logs []domain.CheckInLog) []CheckInLogResponse {
	items := make([]CheckInLogResponse, 0, len(logs))
	for i := range logs {
		l := &logs[i]
		items = append(items, CheckInLogResponse{
			ID:            l.ID,
			EventID:       l.EventID,
			StaffID:       l.StaffID,
			StaffName:     l.StaffName,
			TicketID:      l.TicketID,
			AttemptedCode: l.AttemptedCode,
			Result:        l.Result,
			Reason:        l.Reason,
			CreatedAt:     l.CreatedAt,
		})
	}
	return items
}

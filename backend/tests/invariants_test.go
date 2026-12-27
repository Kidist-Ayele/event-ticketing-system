package tests

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	deliveryhttp "github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/dto"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/delivery/http/handler"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/pkg/jwt"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/repository/postgres"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/usecase"
	"github.com/jackc/pgx/v5/pgxpool"
)

type testEnv struct {
	pool   *pgxpool.Pool
	router http.Handler
	suffix string
	users  []string
	events []string
}

func setupTestEnv(t *testing.T) *testEnv {
	t.Helper()

	dbURL := os.Getenv("TEST_DATABASE_URL")
	if dbURL == "" {
		dbURL = os.Getenv("DATABASE_URL")
	}
	if dbURL == "" {
		dbURL = "postgres://ticketing:ticketing_dev_password@localhost:5432/event_ticketing?sslmode=disable"
	}

	ctx := context.Background()
	pool, err := postgres.NewPool(ctx, dbURL)
	if err != nil {
		t.Fatalf("connect test database (%s): %v", dbURL, err)
	}
	if err := postgres.RunMigrations(ctx, pool); err != nil {
		pool.Close()
		t.Fatalf("run migrations: %v", err)
	}

	jwtManager := jwt.NewManager("test-secret-key-for-invariants", 2*time.Hour)
	userRepo := postgres.NewUserRepo(pool)
	eventRepo := postgres.NewEventRepo(pool)
	orderRepo := postgres.NewOrderRepo(pool)
	ticketRepo := postgres.NewTicketRepo(pool)
	checkInRepo := postgres.NewCheckInRepo(pool)

	authUC := usecase.NewAuthUseCase(userRepo, jwtManager)
	eventUC := usecase.NewEventUseCase(eventRepo, userRepo)
	orderUC := usecase.NewOrderUseCase(orderRepo, ticketRepo)
	checkInUC := usecase.NewCheckInUseCase(eventRepo, checkInRepo)

	router := deliveryhttp.NewRouter(deliveryhttp.RouterDeps{
		AppEnv:         "production",
		AllowedOrigins: []string{"http://localhost:3000"},
		JWTManager:     jwtManager,
		HealthHandler:  handler.NewHealthHandler(pool),
		AuthHandler:    handler.NewAuthHandler(authUC),
		EventHandler:   handler.NewEventHandler(eventUC),
		OrderHandler:   handler.NewOrderHandler(orderUC),
		CheckInHandler: handler.NewCheckInHandler(checkInUC),
	})

	env := &testEnv{
		pool:   pool,
		router: router,
		suffix: fmt.Sprintf("%d", time.Now().UnixNano()),
	}

	t.Cleanup(func() {
		bg := context.Background()
		for _, eventID := range env.events {
			_, _ = pool.Exec(bg, "DELETE FROM check_in_logs WHERE event_id = $1", eventID)
			_, _ = pool.Exec(bg, "DELETE FROM tickets WHERE event_id = $1", eventID)
			_, _ = pool.Exec(bg, "DELETE FROM orders WHERE event_id = $1", eventID)
			_, _ = pool.Exec(bg, "DELETE FROM event_staff WHERE event_id = $1", eventID)
			_, _ = pool.Exec(bg, "DELETE FROM events WHERE id = $1", eventID)
		}
		for _, userID := range env.users {
			_, _ = pool.Exec(bg, "DELETE FROM users WHERE id = $1", userID)
		}
		pool.Close()
	})

	return env
}

func (e *testEnv) doJSON(method, path, token string, body any, headers ...[2]string) *httptest.ResponseRecorder {
	var reader *bytes.Reader
	if body != nil {
		raw, _ := json.Marshal(body)
		reader = bytes.NewReader(raw)
	} else {
		reader = bytes.NewReader(nil)
	}

	req := httptest.NewRequest(method, path, reader)
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	for _, h := range headers {
		req.Header.Set(h[0], h[1])
	}

	rec := httptest.NewRecorder()
	e.router.ServeHTTP(rec, req)
	return rec
}

func (e *testEnv) createUser(t *testing.T, label string, role domain.Role) (string, string) {
	t.Helper()
	email := fmt.Sprintf("%s.%s@test.et", strings.ToLower(label), e.suffix)
	rec := e.doJSON(http.MethodPost, "/api/v1/auth/register", "", map[string]string{
		"name":     label,
		"email":    email,
		"password": "Password123!",
		"role":     "organizer", // Deliberately attempt role spoofing on every registration.
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("register %s failed (%d): %s", label, rec.Code, rec.Body.String())
	}

	var resp dto.AuthResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode register response: %v", err)
	}
	if resp.User.Role != domain.RoleAttendee {
		t.Fatalf("expected spoofed registration role to be forced to attendee, got %s", resp.User.Role)
	}
	e.users = append(e.users, resp.User.ID)

	if role == domain.RoleAttendee {
		return resp.User.ID, resp.Token
	}

	// Promote directly in DB and log in so the JWT reflects the promoted role.
	if _, err := e.pool.Exec(context.Background(), "UPDATE users SET role = $1 WHERE id = $2", string(role), resp.User.ID); err != nil {
		t.Fatalf("promote user role: %v", err)
	}
	loginRec := e.doJSON(http.MethodPost, "/api/v1/auth/login", "", map[string]string{
		"email":    email,
		"password": "Password123!",
	})
	if loginRec.Code != http.StatusOK {
		t.Fatalf("login promoted user failed (%d): %s", loginRec.Code, loginRec.Body.String())
	}
	var loginResp dto.AuthResponse
	_ = json.Unmarshal(loginRec.Body.Bytes(), &loginResp)
	return loginResp.User.ID, loginResp.Token
}

func (e *testEnv) createEvent(t *testing.T, orgToken, title string, capacity, priceCents int, publish bool) string {
	t.Helper()
	rec := e.doJSON(http.MethodPost, "/api/v1/organizer/events", orgToken, map[string]any{
		"title":       title,
		"category":    "football",
		"venue":       "Hall 1",
		"starts_at":   time.Now().Add(48 * time.Hour).UTC().Format(time.RFC3339),
		"price_cents": priceCents,
		"capacity":    capacity,
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("create event failed (%d): %s", rec.Code, rec.Body.String())
	}
	var ev dto.EventResponse
	_ = json.Unmarshal(rec.Body.Bytes(), &ev)
	e.events = append(e.events, ev.ID)

	if publish {
		pubRec := e.doJSON(http.MethodPost, "/api/v1/organizer/events/"+ev.ID+"/publish", orgToken, nil)
		if pubRec.Code != http.StatusOK {
			t.Fatalf("publish event failed (%d): %s", pubRec.Code, pubRec.Body.String())
		}
	}
	return ev.ID
}

// Rule 1: Concurrent purchases must NEVER oversell an event.
func TestRule1_ConcurrentPurchaseNeverOversells(t *testing.T) {
	env := setupTestEnv(t)
	_, orgTok := env.createUser(t, "org-r1", domain.RoleOrganizer)
	eventID := env.createEvent(t, orgTok, "UCL Final", 5, 30000, true)

	const buyers = 25
	tokens := make([]string, buyers)
	for i := range buyers {
		_, tokens[i] = env.createUser(t, fmt.Sprintf("buyer-%d", i), domain.RoleAttendee)
	}

	var succeeded, conflicted, other int32
	start := make(chan struct{})
	var wg sync.WaitGroup

	for i := range buyers {
		wg.Add(1)
		go func(tok string) {
			defer wg.Done()
			<-start
			rec := env.doJSON(http.MethodPost, "/api/v1/events/"+eventID+"/orders", tok, map[string]any{
				"quantity":         1,
				"simulate_payment": "succeed",
			})
			switch rec.Code {
			case http.StatusCreated:
				atomic.AddInt32(&succeeded, 1)
			case http.StatusConflict:
				atomic.AddInt32(&conflicted, 1)
			default:
				atomic.AddInt32(&other, 1)
				t.Errorf("unexpected status %d: %s", rec.Code, rec.Body.String())
			}
		}(tokens[i])
	}

	close(start)
	wg.Wait()

	if succeeded != 5 || conflicted != 20 || other != 0 {
		t.Fatalf("expected 5 created, 20 conflicts, 0 other; got created=%d conflicts=%d other=%d", succeeded, conflicted, other)
	}

	var soldCount, paidOrders, ticketCount int
	ctx := context.Background()
	_ = env.pool.QueryRow(ctx, "SELECT sold_count FROM events WHERE id = $1", eventID).Scan(&soldCount)
	_ = env.pool.QueryRow(ctx, "SELECT COUNT(*) FROM orders WHERE event_id = $1 AND status = 'paid'", eventID).Scan(&paidOrders)
	_ = env.pool.QueryRow(ctx, "SELECT COUNT(*) FROM tickets WHERE event_id = $1", eventID).Scan(&ticketCount)

	if soldCount != 5 || paidOrders != 5 || ticketCount != 5 {
		t.Fatalf("DB mismatch: sold_count=%d paid_orders=%d tickets=%d (expected all 5)", soldCount, paidOrders, ticketCount)
	}
}

// Rule 1 (supporting): failed simulated payment leaves inventory intact, and concurrent idempotency retries sell once.
func TestRule1_FailedPaymentAndIdempotency(t *testing.T) {
	env := setupTestEnv(t)
	_, orgTok := env.createUser(t, "org-idem", domain.RoleOrganizer)
	_, attTok := env.createUser(t, "att-idem", domain.RoleAttendee)
	eventID := env.createEvent(t, orgTok, "Dune IMAX", 4, 40000, true)

	// Failed payment must not consume stock or issue tickets.
	failRec := env.doJSON(http.MethodPost, "/api/v1/events/"+eventID+"/orders", attTok, map[string]any{
		"quantity":         2,
		"simulate_payment": "fail",
	})
	if failRec.Code != http.StatusPaymentRequired {
		t.Fatalf("expected 402 for failed payment, got %d", failRec.Code)
	}
	var failResp dto.PurchaseResponse
	_ = json.Unmarshal(failRec.Body.Bytes(), &failResp)
	if len(failResp.Tickets) != 0 || failResp.Order.Status != domain.OrderStatusFailed {
		t.Fatalf("expected failed order with 0 tickets, got status=%s tickets=%d", failResp.Order.Status, len(failResp.Tickets))
	}

	// Fire 5 concurrent requests with the exact same Idempotency-Key.
	const retries = 5
	start := make(chan struct{})
	var wg sync.WaitGroup
	var okCount, errCount int32
	for range retries {
		wg.Add(1)
		go func() {
			defer wg.Done()
			<-start
			rec := env.doJSON(http.MethodPost, "/api/v1/events/"+eventID+"/orders", attTok, map[string]any{
				"quantity":         2,
				"simulate_payment": "succeed",
			}, [2]string{"Idempotency-Key", "same-key-" + env.suffix})
			if rec.Code == http.StatusCreated || rec.Code == http.StatusOK {
				atomic.AddInt32(&okCount, 1)
			} else {
				atomic.AddInt32(&errCount, 1)
				t.Errorf("unexpected idempotency retry status %d: %s", rec.Code, rec.Body.String())
			}
		}()
	}
	close(start)
	wg.Wait()

	if okCount != retries || errCount != 0 {
		t.Fatalf("expected all %d idempotent retries to succeed cleanly, got ok=%d err=%d", retries, okCount, errCount)
	}

	var soldCount, paidOrders, ticketCount int
	ctx := context.Background()
	_ = env.pool.QueryRow(ctx, "SELECT sold_count FROM events WHERE id = $1", eventID).Scan(&soldCount)
	_ = env.pool.QueryRow(ctx, "SELECT COUNT(*) FROM orders WHERE event_id = $1 AND status = 'paid'", eventID).Scan(&paidOrders)
	_ = env.pool.QueryRow(ctx, "SELECT COUNT(*) FROM tickets WHERE event_id = $1", eventID).Scan(&ticketCount)
	if soldCount != 2 || paidOrders != 1 || ticketCount != 2 {
		t.Fatalf("idempotency broken: sold_count=%d paid_orders=%d tickets=%d (expected 2, 1, 2)", soldCount, paidOrders, ticketCount)
	}
}

// Rule 2: Concurrent scans of the exact same ticket must admit ONLY ONCE.
func TestRule2_ConcurrentCheckInAdmitsOnlyOnce(t *testing.T) {
	env := setupTestEnv(t)
	_, orgTok := env.createUser(t, "org-r2", domain.RoleOrganizer)
	st1ID, st1Tok := env.createUser(t, "usher1-r2", domain.RoleStaff)
	st2ID, st2Tok := env.createUser(t, "usher2-r2", domain.RoleStaff)
	_, attTok := env.createUser(t, "att-r2", domain.RoleAttendee)

	eventID := env.createEvent(t, orgTok, "Derby Watch Party", 10, 25000, true)
	env.doJSON(http.MethodPost, "/api/v1/organizer/events/"+eventID+"/staff", orgTok, map[string]string{"staff_id": st1ID})
	env.doJSON(http.MethodPost, "/api/v1/organizer/events/"+eventID+"/staff", orgTok, map[string]string{"staff_id": st2ID})

	buyRec := env.doJSON(http.MethodPost, "/api/v1/events/"+eventID+"/orders", attTok, map[string]any{
		"quantity":         1,
		"simulate_payment": "succeed",
	})
	var buyResp dto.PurchaseResponse
	_ = json.Unmarshal(buyRec.Body.Bytes(), &buyResp)
	ticketCode := buyResp.Tickets[0].Code

	const scans = 10
	start := make(chan struct{})
	var wg sync.WaitGroup
	var admitted, alreadyUsed, other int32

	for i := range scans {
		wg.Add(1)
		tok := st1Tok
		if i%2 == 1 {
			tok = st2Tok
		}
		go func(staffTok string) {
			defer wg.Done()
			<-start
			rec := env.doJSON(http.MethodPost, "/api/v1/staff/events/"+eventID+"/check-in", staffTok, map[string]string{
				"code": ticketCode,
			})
			var resp dto.CheckInResponse
			if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
				atomic.AddInt32(&other, 1)
				return
			}
			switch {
			case resp.Decision == domain.CheckInAdmitted:
				atomic.AddInt32(&admitted, 1)
			case resp.Decision == domain.CheckInRefused && resp.Reason == string(domain.RefusalAlreadyCheckedIn):
				atomic.AddInt32(&alreadyUsed, 1)
			default:
				atomic.AddInt32(&other, 1)
				t.Errorf("unexpected scan response: %s", rec.Body.String())
			}
		}(tok)
	}

	close(start)
	wg.Wait()

	if admitted != 1 || alreadyUsed != scans-1 || other != 0 {
		t.Fatalf("expected 1 admitted, %d already_checked_in, 0 other; got admitted=%d already=%d other=%d", scans-1, admitted, alreadyUsed, other)
	}

	var logCount int
	_ = env.pool.QueryRow(context.Background(), "SELECT COUNT(*) FROM check_in_logs WHERE event_id = $1", eventID).Scan(&logCount)
	if logCount != scans {
		t.Fatalf("expected %d check-in logs, got %d", scans, logCount)
	}
}

// Rule 2 (supporting): verify exact refusal reasons (invalid, wrong_event, cancelled).
func TestRule2_RefusalReasons(t *testing.T) {
	env := setupTestEnv(t)
	_, orgTok := env.createUser(t, "org-ref", domain.RoleOrganizer)
	staffID, staffTok := env.createUser(t, "staff-ref", domain.RoleStaff)
	_, attTok := env.createUser(t, "att-ref", domain.RoleAttendee)

	evA := env.createEvent(t, orgTok, "Hall 1 Event", 10, 20000, true)
	evB := env.createEvent(t, orgTok, "Hall 2 Event", 10, 20000, true)
	env.doJSON(http.MethodPost, "/api/v1/organizer/events/"+evA+"/staff", orgTok, map[string]string{"staff_id": staffID})

	// Buy ticket for Event B and scan at Event A.
	buyB := env.doJSON(http.MethodPost, "/api/v1/events/"+evB+"/orders", attTok, map[string]any{"quantity": 1, "simulate_payment": "succeed"})
	var respB dto.PurchaseResponse
	_ = json.Unmarshal(buyB.Body.Bytes(), &respB)

	wrongRec := env.doJSON(http.MethodPost, "/api/v1/staff/events/"+evA+"/check-in", staffTok, map[string]string{"code": respB.Tickets[0].Code})
	var wrongResp dto.CheckInResponse
	_ = json.Unmarshal(wrongRec.Body.Bytes(), &wrongResp)
	if wrongResp.Decision != domain.CheckInRefused || wrongResp.Reason != string(domain.RefusalWrongEvent) || wrongResp.TicketID != nil {
		t.Fatalf("unexpected wrong_event response: %+v", wrongResp)
	}

	// Fake ticket code.
	fakeRec := env.doJSON(http.MethodPost, "/api/v1/staff/events/"+evA+"/check-in", staffTok, map[string]string{"code": "TKT-NOPE-NOPE-NOPE-NOPE"})
	var fakeResp dto.CheckInResponse
	_ = json.Unmarshal(fakeRec.Body.Bytes(), &fakeResp)
	if fakeResp.Decision != domain.CheckInRefused || fakeResp.Reason != string(domain.RefusalInvalidCode) {
		t.Fatalf("unexpected invalid_code response: %+v", fakeResp)
	}

	// Cancelled ticket.
	buyA := env.doJSON(http.MethodPost, "/api/v1/events/"+evA+"/orders", attTok, map[string]any{"quantity": 1, "simulate_payment": "succeed"})
	var respA dto.PurchaseResponse
	_ = json.Unmarshal(buyA.Body.Bytes(), &respA)
	_, _ = env.pool.Exec(context.Background(), "UPDATE tickets SET status = 'cancelled' WHERE id = $1", respA.Tickets[0].ID)

	cancelRec := env.doJSON(http.MethodPost, "/api/v1/staff/events/"+evA+"/check-in", staffTok, map[string]string{"code": respA.Tickets[0].Code})
	var cancelResp dto.CheckInResponse
	_ = json.Unmarshal(cancelRec.Body.Bytes(), &cancelResp)
	if cancelResp.Decision != domain.CheckInRefused || cancelResp.Reason != string(domain.RefusalCancelled) {
		t.Fatalf("unexpected cancelled response: %+v", cancelResp)
	}
}

// Rule 3: People can see and change only what they are allowed to.
func TestRule3_AuthorizationAndOwnershipIsolation(t *testing.T) {
	env := setupTestEnv(t)
	_, orgATok := env.createUser(t, "orgA-r3", domain.RoleOrganizer)
	_, orgBTok := env.createUser(t, "orgB-r3", domain.RoleOrganizer)
	staffID, staffTok := env.createUser(t, "staff-r3", domain.RoleStaff)
	_, attATok := env.createUser(t, "attA-r3", domain.RoleAttendee)
	_, attBTok := env.createUser(t, "attB-r3", domain.RoleAttendee)

	// Unauthenticated access denied.
	for _, path := range []string{"/api/v1/organizer/events", "/api/v1/me/tickets", "/api/v1/staff/events"} {
		if rec := env.doJSON(http.MethodGet, path, "", nil); rec.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401 on %s without token, got %d", path, rec.Code)
		}
	}

	// Attendee blocked from organizer and staff routes.
	if rec := env.doJSON(http.MethodPost, "/api/v1/organizer/events", attATok, map[string]any{"title": "X"}); rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for attendee creating event, got %d", rec.Code)
	}
	if rec := env.doJSON(http.MethodGet, "/api/v1/staff/events", attATok, nil); rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for attendee hitting staff endpoint, got %d", rec.Code)
	}

	// Draft event created by Org A is hidden from public browse.
	draftID := env.createEvent(t, orgATok, "Secret Draft", 10, 10000, false)
	if rec := env.doJSON(http.MethodGet, "/api/v1/events/"+draftID, "", nil); rec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for public GET draft, got %d", rec.Code)
	}

	// Org B cannot view, edit, publish, check logs, or assign staff to Org A's event.
	checks := []struct {
		method string
		path   string
		body   any
	}{
		{http.MethodGet, "/api/v1/organizer/events/" + draftID, nil},
		{http.MethodPatch, "/api/v1/organizer/events/" + draftID, map[string]any{"title": "Hacked"}},
		{http.MethodPost, "/api/v1/organizer/events/" + draftID + "/publish", nil},
		{http.MethodGet, "/api/v1/organizer/events/" + draftID + "/check-ins", nil},
		{http.MethodPost, "/api/v1/organizer/events/" + draftID + "/staff", map[string]string{"staff_id": staffID}},
	}
	for _, chk := range checks {
		if rec := env.doJSON(chk.method, chk.path, orgBTok, chk.body); rec.Code != http.StatusForbidden {
			t.Fatalf("expected 403 for Org B on %s %s, got %d", chk.method, chk.path, rec.Code)
		}
	}

	// Publish Org A event and let Att A buy a ticket.
	env.doJSON(http.MethodPost, "/api/v1/organizer/events/"+draftID+"/publish", orgATok, nil)
	buyRec := env.doJSON(http.MethodPost, "/api/v1/events/"+draftID+"/orders", attATok, map[string]any{"quantity": 1, "simulate_payment": "succeed"})
	var buyResp dto.PurchaseResponse
	_ = json.Unmarshal(buyRec.Body.Bytes(), &buyResp)
	tktID := buyResp.Tickets[0].ID

	// Att B cannot read Att A's ticket.
	if rec := env.doJSON(http.MethodGet, "/api/v1/me/tickets/"+tktID, attBTok, nil); rec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 when Att B reads Att A's ticket, got %d", rec.Code)
	}

	// Unassigned staff cannot check in or view logs for Org A's event.
	if rec := env.doJSON(http.MethodPost, "/api/v1/staff/events/"+draftID+"/check-in", staffTok, map[string]string{"code": buyResp.Tickets[0].Code}); rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for unassigned staff check-in, got %d", rec.Code)
	}
	if rec := env.doJSON(http.MethodGet, "/api/v1/staff/events/"+draftID+"/check-ins", staffTok, nil); rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for unassigned staff logs, got %d", rec.Code)
	}

	// Assign staff -> staff events list must NOT leak revenue_cents.
	env.doJSON(http.MethodPost, "/api/v1/organizer/events/"+draftID+"/staff", orgATok, map[string]string{"staff_id": staffID})
	staffEvRec := env.doJSON(http.MethodGet, "/api/v1/staff/events", staffTok, nil)
	if strings.Contains(staffEvRec.Body.String(), "revenue_cents") {
		t.Fatalf("staff events response leaked revenue_cents: %s", staffEvRec.Body.String())
	}

	// Unpublish must be rejected (409) once a ticket has been sold.
	if rec := env.doJSON(http.MethodPost, "/api/v1/organizer/events/"+draftID+"/unpublish", orgATok, nil); rec.Code != http.StatusConflict {
		t.Fatalf("expected 409 unpublishing event with sold tickets, got %d", rec.Code)
	}

	// Unpublish succeeds (200) for a published event with zero tickets sold.
	unsoldID := env.createEvent(t, orgATok, "Empty Screening", 20, 15000, true)
	if rec := env.doJSON(http.MethodPost, "/api/v1/organizer/events/"+unsoldID+"/unpublish", orgATok, nil); rec.Code != http.StatusOK {
		t.Fatalf("expected 200 unpublishing unsold event, got %d: %s", rec.Code, rec.Body.String())
	}
	if rec := env.doJSON(http.MethodGet, "/api/v1/events/"+unsoldID, "", nil); rec.Code != http.StatusNotFound {
		t.Fatalf("expected unpublished event to return 404 publicly, got %d", rec.Code)
	}
}

func TestRule1_PastEventCannotBePurchased(t *testing.T) {
	env := setupTestEnv(t)
	_, orgTok := env.createUser(t, "org-past", domain.RoleOrganizer)
	_, attTok := env.createUser(t, "att-past", domain.RoleAttendee)

	eventID := env.createEvent(t, orgTok, "Already Ended Screening", 20, 25000, true)
	if _, err := env.pool.Exec(context.Background(),
		"UPDATE events SET starts_at = NOW() - INTERVAL '2 hours' WHERE id = $1",
		eventID,
	); err != nil {
		t.Fatalf("move event to past: %v", err)
	}

	// Both succeed and fail payment attempts must be refused (409) without touching stock.
	for _, sim := range []string{"succeed", "fail"} {
		rec := env.doJSON(http.MethodPost, "/api/v1/events/"+eventID+"/orders", attTok, map[string]any{
			"quantity":         1,
			"simulate_payment": sim,
		})
		if rec.Code != http.StatusConflict {
			t.Fatalf("expected 409 for past event (%s), got %d: %s", sim, rec.Code, rec.Body.String())
		}
	}

	var soldCount int
	if err := env.pool.QueryRow(context.Background(), "SELECT sold_count FROM events WHERE id = $1", eventID).Scan(&soldCount); err != nil {
		t.Fatalf("query sold_count: %v", err)
	}
	if soldCount != 0 {
		t.Fatalf("expected sold_count to stay 0 for past event, got %d", soldCount)
	}
}

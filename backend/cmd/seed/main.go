package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"time"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/config"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/pkg/password"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/pkg/tokencode"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/repository/postgres"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const demoPassword = "Password123!"

type seedEvent struct {
	OrganizerKey string
	Title        string
	Description  string
	Category     string
	Venue        string
	DaysFromNow  int
	HourUTC      int
	PriceCents   int
	Capacity     int
	Status       domain.EventStatus
	StaffKeys    []string
}

func main() {
	cfg := config.Load()
	ctx := context.Background()

	pool, err := postgres.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("connect db: %v", err)
	}
	defer pool.Close()

	if err := postgres.RunMigrations(ctx, pool); err != nil {
		log.Fatalf("run migrations: %v", err)
	}

	hash, err := password.Hash(demoPassword)
	if err != nil {
		log.Fatalf("hash demo password: %v", err)
	}

	// 1. Seed users (idempotent by email).
	users := map[string]string{}
	userDefs := []struct {
		Key   string
		Name  string
		Email string
		Role  domain.Role
	}{
		{"org1", "Selam Bekele", "organizer@kinetix.et", domain.RoleOrganizer},
		{"org2", "Yonas Tadesse", "partner@kinetix.et", domain.RoleOrganizer},
		{"staff1", "Dawit Tesfaye", "usher1@kinetix.et", domain.RoleStaff},
		{"staff2", "Mekdes Alemu", "usher2@kinetix.et", domain.RoleStaff},
		{"att1", "Sara Girma", "attendee@kinetix.et", domain.RoleAttendee},
		{"att2", "Abebe Kebede", "abebe@kinetix.et", domain.RoleAttendee},
	}

	for _, u := range userDefs {
		id, err := upsertUser(ctx, pool, u.Name, u.Email, hash, u.Role)
		if err != nil {
			log.Fatalf("seed user %s: %v", u.Email, err)
		}
		users[u.Key] = id
	}

	// 2. Seed screenings (Cinema + Live Football Screenings, Addis Ababa / ETB).
	now := time.Now().UTC().Truncate(time.Hour)
	eventDefs := []seedEvent{
		{
			OrganizerKey: "org1",
			Title:        "UCL Night: Real Madrid vs Barcelona",
			Description:  "Live Champions League El Clasico on our 4K giant screen with stadium sound and halftime commentary.",
			Category:     "football",
			Venue:        "Hall 1 — Giant Screen",
			DaysFromNow:  2,
			HourUTC:      18,
			PriceCents:   35000,
			Capacity:     120,
			Status:       domain.EventStatusPublished,
			StaffKeys:    []string{"staff1"},
		},
		{
			OrganizerKey: "org1",
			Title:        "Dune: Part Two — IMAX Special",
			Description:  "Experience Arrakis in full IMAX clarity with booming Dolby Atmos audio.",
			Category:     "movies",
			Venue:        "IMAX Hall",
			DaysFromNow:  3,
			HourUTC:      16,
			PriceCents:   40000,
			Capacity:     80,
			Status:       domain.EventStatusPublished,
			StaffKeys:    []string{"staff1"},
		},
		{
			OrganizerKey: "org1",
			Title:        "Premier League: Arsenal vs Man City",
			Description:  "Title-race watch party! Limited lounge seating left — doors open 45 minutes before kickoff.",
			Category:     "football",
			Venue:        "Hall 1 — Giant Screen",
			DaysFromNow:  4,
			HourUTC:      15,
			PriceCents:   30000,
			Capacity:     6,
			Status:       domain.EventStatusPublished,
			StaffKeys:    []string{"staff1"},
		},
		{
			OrganizerKey: "org1",
			Title:        "Ethiopian Indie Short Films + Director Q&A",
			Description:  "Curated showcase of five emerging Addis filmmakers followed by an open audience Q&A.",
			Category:     "indie",
			Venue:        "Hall 2 — Lounge",
			DaysFromNow:  5,
			HourUTC:      17,
			PriceCents:   20000,
			Capacity:     40,
			Status:       domain.EventStatusPublished,
			StaffKeys:    []string{"staff2"},
		},
		{
			OrganizerKey: "org1",
			Title:        "Sci-Fi Trilogy Midnight Marathon",
			Description:  "Back-to-back classic sci-fi screening with coffee & popcorn breaks between films.",
			Category:     "marathon",
			Venue:        "Hall 2 — Lounge",
			DaysFromNow:  7,
			HourUTC:      19,
			PriceCents:   50000,
			Capacity:     50,
			Status:       domain.EventStatusPublished,
			StaffKeys:    []string{"staff2"},
		},
		{
			OrganizerKey: "org2",
			Title:        "Family Animated Matinee: Classic Adventure",
			Description:  "Weekend afternoon screening perfect for kids and families.",
			Category:     "family",
			Venue:        "Hall 3 — Studio",
			DaysFromNow:  6,
			HourUTC:      11,
			PriceCents:   15000,
			Capacity:     30,
			Status:       domain.EventStatusPublished,
			StaffKeys:    []string{"staff2"},
		},
		{
			OrganizerKey: "org1",
			Title:        "Secret Derby Watch Party (Draft)",
			Description:  "Unpublished draft event to demonstrate organizer-only visibility.",
			Category:     "football",
			Venue:        "Hall 1 — Giant Screen",
			DaysFromNow:  10,
			HourUTC:      18,
			PriceCents:   35000,
			Capacity:     100,
			Status:       domain.EventStatusDraft,
			StaffKeys:    []string{},
		},
	}

	events := map[string]string{}
	for _, ev := range eventDefs {
		startsAt := now.Add(time.Duration(ev.DaysFromNow)*24*time.Hour).Truncate(24*time.Hour).Add(time.Duration(ev.HourUTC) * time.Hour)
		id, err := upsertEvent(ctx, pool, users[ev.OrganizerKey], ev, startsAt)
		if err != nil {
			log.Fatalf("seed event %q: %v", ev.Title, err)
		}
		events[ev.Title] = id

		for _, staffKey := range ev.StaffKeys {
			if _, err := pool.Exec(ctx,
				"INSERT INTO event_staff (event_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
				id, users[staffKey],
			); err != nil {
				log.Fatalf("assign staff %s to %s: %v", staffKey, ev.Title, err)
			}
		}
	}

	// 3. Seed sample orders & tickets once so wallet and check-in demo flows work immediately.
	orderRepo := postgres.NewOrderRepo(pool)
	checkInRepo := postgres.NewCheckInRepo(pool)

	var existingOrders int
	if err := pool.QueryRow(ctx, "SELECT COUNT(*) FROM orders").Scan(&existingOrders); err != nil {
		log.Fatalf("count orders: %v", err)
	}

	if existingOrders == 0 {
		uclID := events["UCL Night: Real Madrid vs Barcelona"]
		duneID := events["Dune: Part Two — IMAX Special"]
		eplID := events["Premier League: Arsenal vs Man City"]
		indieID := events["Ethiopian Indie Short Films + Director Q&A"]

		// Sara buys 2 UCL tickets: 1 stays valid, 1 gets checked in by Dawit.
		codes, _ := genCodes(2)
		uclRes, err := orderRepo.PurchaseTickets(ctx, uclID, users["att1"], 2, nil, codes)
		if err != nil {
			log.Fatalf("seed Sara UCL order: %v", err)
		}
		if _, err := checkInRepo.CheckInTicket(ctx, uclID, users["staff1"], uclRes.Tickets[0].Code); err != nil {
			log.Fatalf("seed checked-in ticket: %v", err)
		}

		// Sara has 1 failed simulated payment on Dune.
		if _, err := orderRepo.RecordFailedOrder(ctx, duneID, users["att1"], 1, nil, "simulated payment declined"); err != nil {
			log.Fatalf("seed Sara failed order: %v", err)
		}

		// Abebe buys 2 Premier League tickets (leaving 4 left for low-stock urgency).
		codes2, _ := genCodes(2)
		if _, err := orderRepo.PurchaseTickets(ctx, eplID, users["att2"], 2, nil, codes2); err != nil {
			log.Fatalf("seed Abebe EPL order: %v", err)
		}

		// Abebe buys 1 Indie Film ticket (for Hall 2 wrong-event testing at Hall 1).
		codes3, _ := genCodes(1)
		if _, err := orderRepo.PurchaseTickets(ctx, indieID, users["att2"], 1, nil, codes3); err != nil {
			log.Fatalf("seed Abebe Indie order: %v", err)
		}

		log.Printf("sample orders seeded: Sara valid UCL ticket=%s, already-used=%s", uclRes.Tickets[1].Code, uclRes.Tickets[0].Code)
	} else {
		log.Println("orders already present — skipping sample order creation")
	}

	fmt.Println("\n=== Seed complete (password for all demo accounts: Password123!) ===")
	fmt.Println("Organizer 1 (Selam):  organizer@kinetix.et")
	fmt.Println("Organizer 2 (Yonas):  partner@kinetix.et")
	fmt.Println("Door Staff 1 (Dawit): usher1@kinetix.et  [Hall 1 & IMAX]")
	fmt.Println("Door Staff 2 (Mekdes):usher2@kinetix.et  [Hall 2 & Hall 3]")
	fmt.Println("Attendee 1 (Sara):    attendee@kinetix.et")
	fmt.Println("Attendee 2 (Abebe):   abebe@kinetix.et")
}

func upsertUser(ctx context.Context, pool *pgxpool.Pool, name, email, hash string, role domain.Role) (string, error) {
	var id string
	err := pool.QueryRow(ctx, "SELECT id FROM users WHERE email = $1", email).Scan(&id)
	if err == nil {
		return id, nil
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return "", err
	}
	err = pool.QueryRow(ctx, `
		INSERT INTO users (name, email, password_hash, role)
		VALUES ($1, $2, $3, $4)
		RETURNING id
	`, name, email, hash, string(role)).Scan(&id)
	return id, err
}

func upsertEvent(ctx context.Context, pool *pgxpool.Pool, organizerID string, ev seedEvent, startsAt time.Time) (string, error) {
	var id string
	err := pool.QueryRow(ctx,
		"SELECT id FROM events WHERE organizer_id = $1 AND title = $2",
		organizerID, ev.Title,
	).Scan(&id)
	if err == nil {
		return id, nil
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return "", err
	}
	err = pool.QueryRow(ctx, `
		INSERT INTO events (
			organizer_id, title, description, category, venue, poster_url,
			starts_at, price_cents, currency, capacity, sold_count, status
		)
		VALUES ($1, $2, $3, $4, $5, '', $6, $7, 'ETB', $8, 0, $9)
		RETURNING id
	`, organizerID, ev.Title, ev.Description, ev.Category, ev.Venue, startsAt, ev.PriceCents, ev.Capacity, string(ev.Status)).Scan(&id)
	return id, err
}

func genCodes(n int) ([]string, error) {
	codes := make([]string, n)
	for i := range codes {
		c, err := tokencode.Generate()
		if err != nil {
			return nil, err
		}
		codes[i] = c
	}
	return codes, nil
}

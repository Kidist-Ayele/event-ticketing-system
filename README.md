# REELORA — Event Ticketing System

Full-stack cinema and live-screenings ticketing platform built for the **Brothers IT PLC Full-Stack Developer Assessment**.

- **Backend:** Go (Gin) + Clean Architecture + `pgx/v5` (PostgreSQL)
- **Frontend:** React + TypeScript (Vite, feature-based architecture)
- **Database:** PostgreSQL 16
- **Packaging:** Docker Compose (single command)

---

## Live Demo
- **Frontend (Vercel):** https://reelora-event-ticketing.vercel.app
- **Backend API Health (Render):** https://reelora-backend.onrender.com/api/v1/health

*(Note: The backend runs on Render's free tier, so the first request after idle time may take ~30–50 seconds to wake up.)*

---

## Core Invariants (Guaranteed & Tested)
1. **Tickets are never oversold** — enforced atomically via a single PostgreSQL conditional `UPDATE` inside a transaction (`WHERE status = 'published' AND sold_count + $qty <= capacity`), backed by a database `CHECK (sold_count >= 0 AND sold_count <= capacity)` constraint.
2. **A ticket gets someone in only once** — enforced atomically via `UPDATE tickets SET status = 'checked_in', checked_in_at = NOW(), checked_in_by = $staff WHERE code = $code AND event_id = $event AND status = 'valid'`. Concurrent scans admit exactly one request and return clear refusal reasons (`already_checked_in`, `wrong_event`, `invalid_code`, `cancelled`).
3. **People can see and change only what they are allowed to** — enforced via JWT auth, role middleware (`attendee`, `organizer`, `staff`), object-level ownership (`organizer_id`, `attendee_id`), and per-event door staff assignments (`event_staff`).

---

## How to Run the Project

### Option A — Full Stack with Docker Compose (Recommended)
```bash
cp .env.example .env
docker compose up --build -d
docker compose exec backend ./seed
```
- **App (Frontend + API proxy):** `http://localhost:3000`
- **Backend API direct:** `http://localhost:8080/api/v1/health`

*(Database migrations run automatically inside a PostgreSQL advisory lock when the backend boots.)*

### Option B — Local Development
```bash
docker compose up -d db

# Terminal 1: Backend
cd backend && go run ./cmd/seed && go run ./cmd/server

# Terminal 2: Frontend
cd frontend && npm install && npm run dev
```
- Dev frontend: `http://localhost:5173` (proxies `/api` to `http://localhost:8080`)

---

## How to Run the Automated Tests
The test suite runs real HTTP requests through the Gin router against **real PostgreSQL** (including concurrent goroutine stress tests for overselling, idempotency retries, and double check-in):

```bash
docker compose up -d db
cd backend && go test -v -count=1 ./tests/...
```

Tests covered in `backend/tests/invariants_test.go`:
- `TestRule1_ConcurrentPurchaseNeverOversells` (25 simultaneous buyers competing for 5 seats → exactly 5 created, 20 rejected with `409`)
- `TestRule1_FailedPaymentAndIdempotency` (failed payment consumes 0 stock; 5 concurrent retries with the same `Idempotency-Key` sell once)
- `TestRule2_ConcurrentCheckInAdmitsOnlyOnce` (2 assigned ushers scanning 1 ticket across 10 simultaneous goroutines → 1 admitted, 9 `already_checked_in`)
- `TestRule2_RefusalReasons` (`wrong_event` without leaking ticket ID, `invalid_code`, `cancelled`)
- `TestRule3_AuthorizationAndOwnershipIsolation` (`401`, `403`, spoofed registration role blocked, draft privacy, cross-organizer isolation, cross-attendee ticket privacy, unassigned staff blocked, `revenue_cents` omitted from staff views)

---

## Sample Data & Test Logins
Password for all seeded demo accounts: **`Password123!`**

| Role | Name | Email | Scope |
| --- | --- | --- | --- |
| Organizer | Selam Bekele | `organizer@reelora.et` | Owns 6 screenings (5 published + 1 draft) |
| Organizer | Yonas Tadesse | `partner@reelora.et` | Owns 1 screening (cross-organizer isolation test) |
| Door Staff | Dawit Tesfaye | `usher1@reelora.et` | Assigned to Hall 1 (Football) & IMAX |
| Door Staff | Mekdes Alemu | `usher2@reelora.et` | Assigned to Hall 2 (Indie/Marathon) & Hall 3 |
| Attendee | Sara Girma | `attendee@reelora.et` | Owns 1 valid UCL pass, 1 checked-in UCL pass, 1 declined order |
| Attendee | Abebe Kebede | `abebe@reelora.et` | Owns 2 Premier League passes + 1 Indie Film pass |

---

## Project Structure & Where Things Live

```text
event-ticketing-system/
├── docker-compose.yml
├── backend/                     # Go + Gin (Clean Architecture)
│   ├── cmd/server/              # Composition root & HTTP server
│   ├── cmd/seed/                # Idempotent sample data seeder
│   ├── internal/
│   │   ├── domain/              # Pure entities, sentinel errors & repo interfaces
│   │   ├── usecase/             # Application rules (auth, events, orders, check-in)
│   │   ├── repository/postgres/ # pgxpool repos + embedded SQL migrations
│   │   ├── delivery/http/       # Gin router, middleware, handlers, DTOs
│   │   └── pkg/                 # password (bcrypt), jwt, tokencode (crypto/rand)
│   └── tests/                   # Real PostgreSQL invariant & concurrency tests
└── frontend/                    # React + TypeScript (Vite, feature-based)
    ├── public/images/           # All static cinema visuals (offline-safe)
    └── src/
        ├── app/                 # Router & providers
        ├── components/
        │   ├── ui/              # Reusable primitives (Button, Badge, Field, Modal, Toast)
        │   ├── layout/          # Navbar, SubPageHeader, Footer
        │   └── motion/          # Animated/3D components (ParallaxHero, TicketPass3D)
        ├── features/            # auth, landing, events, tickets, organizer, scanner
        ├── lib/                 # API client & formatters
        ├── styles/              # REELORA design tokens & base CSS
        └── types/               # TypeScript DTO interfaces
```

---

## Main Decisions & Why
1. **Go + Gin with Clean Architecture & raw `pgx/v5` SQL (no ORM):** Explicit SQL keeps transactions, row locking, and `CHECK` constraints completely transparent and easy to audit.
2. **Per-event door staff assignments (`event_staff`):** Tighter Rule 3 security — an usher assigned to Hall 1 cannot scan or inspect Hall 2 tickets, and receives a clean `wrong_event` refusal without leaking the other event's data.
3. **Simulated payment with `Idempotency-Key`:** Failed simulated payments record a `failed` order (`402`) without touching inventory. Retrying a request with the same `Idempotency-Key` (even concurrently) replays the winning order instead of double-selling.
4. **Integer minor units (`price_cents`):** Avoids floating-point rounding drift in financial calculations; order prices are snapshotted at purchase time so later price edits never rewrite history.
5. **Cryptographically random ticket codes (`TKT-XXXX-XXXX-XXXX-XXXX`):** Generated with `crypto/rand` (80 bits of entropy) — unguessable for QR codes and readable for manual entry at dark cinema entrances.
6. **Least-privilege API responses:** Registration always assigns `attendee`; drafts return `404` publicly; `wrong_event` omits `ticket_id` and other event details; staff event lists omit `revenue_cents`.
7. **HTTP `200 OK` with `{ decision: "admitted" | "refused" }` on check-in:** Scanning a bad/used ticket is a normal operational outcome of the scanner endpoint (logged in `check_in_logs`), not an unexpected server failure.
8. **Embedded SQL migrations with `pg_advisory_lock`:** SQL ships inside the Go binary and applies safely even if multiple replicas start simultaneously.
9. **Offline-safe assets & accessible 3D:** Cinema images live in `frontend/public/images/` (no flaky external URLs). 3D effects (`ParallaxHero`, `TicketPass3D`) use pure CSS/GPU transforms with `prefers-reduced-motion` fallbacks and flip to a flat, high-contrast white QR code for reliable scanning.

---

## What Is Unfinished
- No real payment gateway integration, webhooks, or refund/cancellation workflow.
- No email/SMS ticket delivery or PDF receipt export.
- No password reset, email verification, or refresh-token rotation (single HS256 JWT only).
- No organizer UI to create/manage new staff or organizer accounts (seeded for the demo).
- No HTTP rate limiting or server-side pagination/filtering for large datasets.
- No automated frontend unit/E2E tests (Playwright/Vitest) yet.
- Camera QR scanning requires HTTPS on mobile browsers outside `localhost`.

---

## Roadmap to Enterprise Production Standard

### Scenario 1 — One Week to Production-Ready (Prioritized)
1. **TLS/HTTPS, secrets management & security headers** *(mandatory for mobile camera QR scanning, JWT protection, and safe cookie/CORS posture).*
2. **Real payment gateway integration (Chapa / Telebirr / Stripe) + async webhook verification** *(replaces simulated payments with signed callbacks and pending/expired order holds).*
3. **Refresh-token rotation + password reset + HTTP rate limiting** *(protects login, checkout, and check-in endpoints from credential stuffing and abuse).*
4. **Structured JSON logging, health/readiness probes & automated DB backups** *(enables fast incident response and disaster recovery).*
5. **Core frontend E2E tests (Playwright) + CI pipeline** *(prevents regressions on checkout, QR display, and gate scanning across mobile & desktop).*
6. **CSV/PDF export & email ticket delivery** *(gives organizers reconciliation reports and attendees offline backup copies of their QR passes).*

### Scenario 2 — Three Months to Enterprise-Standard (Prioritized)
1. **Multi-tenant organizations, fine-grained RBAC & admin provisioning** *(supports multiple cinema chains and event promoters securely on one platform).*
2. **Seat maps, ticket tiers (VIP / Early Bird / Group) & timed reservation holds** *(supports assigned seating and checkout timers using Redis/DB leases).*
3. **Offline-resilient door scanner (PWA + IndexedDB sync queue)** *(keeps cinema gates moving during intermittent internet outages with conflict resolution).*
4. **Distributed observability (OpenTelemetry traces, Prometheus metrics, SLO alerting)** *(gives real-time visibility into p99 checkout latency and gate throughput).*
5. **Refunds, exchanges, promo codes & full financial ledger** *(handles real-world box-office operations with immutable double-entry accounting).*
6. **Horizontal scaling, read replicas, caching & load testing** *(handles massive flash-sale spikes like derby watch parties without degrading DB locks).*
7. **Full accessibility (WCAG AA) audit & multi-language support (Amharic / English)** *(broadens reach and meets enterprise compliance expectations).*

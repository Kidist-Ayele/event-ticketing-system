-- 001_init.sql
-- Initial schema for Event Ticketing System.
-- Core invariants are backed directly by PostgreSQL constraints as defense in depth.

CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name          TEXT NOT NULL CHECK (length(trim(name)) > 0),
    email         TEXT NOT NULL UNIQUE CHECK (email = lower(email) AND length(trim(email)) > 0),
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('attendee', 'organizer', 'staff')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE events (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organizer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title        TEXT NOT NULL CHECK (length(trim(title)) > 0),
    description  TEXT NOT NULL DEFAULT '',
    category     TEXT NOT NULL DEFAULT 'general',
    venue        TEXT NOT NULL CHECK (length(trim(venue)) > 0),
    poster_url   TEXT NOT NULL DEFAULT '',
    starts_at    TIMESTAMPTZ NOT NULL,
    price_cents  INTEGER NOT NULL CHECK (price_cents >= 0),
    currency     TEXT NOT NULL DEFAULT 'ETB' CHECK (length(currency) = 3),
    capacity     INTEGER NOT NULL CHECK (capacity > 0),
    sold_count   INTEGER NOT NULL DEFAULT 0,
    status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Rule 1 safety net: PostgreSQL itself refuses overselling even if app logic had a bug.
    CONSTRAINT events_sold_within_capacity CHECK (sold_count >= 0 AND sold_count <= capacity)
);

CREATE INDEX idx_events_status_starts_at ON events (status, starts_at);
CREATE INDEX idx_events_organizer_created_at ON events (organizer_id, created_at DESC);

-- Rule 3: Door staff (ushers) are explicitly assigned per event.
CREATE TABLE event_staff (
    event_id    UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (event_id, user_id)
);

CREATE INDEX idx_event_staff_user_id ON event_staff (user_id);

CREATE TABLE orders (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id        UUID NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
    attendee_id     UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    quantity        INTEGER NOT NULL CHECK (quantity > 0),
    unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
    total_cents     INTEGER NOT NULL CHECK (total_cents >= 0),
    status          TEXT NOT NULL CHECK (status IN ('paid', 'failed')),
    idempotency_key TEXT,
    failure_reason  TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT orders_total_matches CHECK (total_cents = quantity * unit_price_cents)
);

-- Prevents duplicate orders when a client retries the same request with an Idempotency-Key.
CREATE UNIQUE INDEX idx_orders_attendee_idempotency
    ON orders (attendee_id, idempotency_key)
    WHERE idempotency_key IS NOT NULL;

CREATE INDEX idx_orders_attendee_created_at ON orders (attendee_id, created_at DESC);
CREATE INDEX idx_orders_event_id ON orders (event_id);

CREATE TABLE tickets (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id      UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
    event_id      UUID NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
    attendee_id   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    code          TEXT NOT NULL UNIQUE CHECK (length(trim(code)) > 0),
    status        TEXT NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'checked_in', 'cancelled')),
    checked_in_at TIMESTAMPTZ,
    checked_in_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Rule 2 consistency: checked_in tickets always carry a timestamp, others never do.
    CONSTRAINT tickets_checked_in_timestamp_consistent CHECK (
        (status = 'checked_in' AND checked_in_at IS NOT NULL)
        OR (status <> 'checked_in' AND checked_in_at IS NULL)
    )
);

CREATE INDEX idx_tickets_attendee_created_at ON tickets (attendee_id, created_at DESC);
CREATE INDEX idx_tickets_event_status ON tickets (event_id, status);

CREATE TABLE check_in_logs (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id       UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    staff_id       UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    ticket_id      UUID REFERENCES tickets(id) ON DELETE SET NULL,
    attempted_code TEXT NOT NULL,
    result         TEXT NOT NULL CHECK (result IN ('admitted', 'refused')),
    reason         TEXT NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_check_in_logs_event_created_at ON check_in_logs (event_id, created_at DESC);

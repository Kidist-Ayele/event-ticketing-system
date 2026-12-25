# Event Ticketing System

Full-stack event ticketing application built with **Go (Gin)**, **React (TypeScript)**, **PostgreSQL**, and **Docker Compose**.

## Core Invariants
1. **Tickets are never oversold** — enforced via atomic PostgreSQL updates inside transactions and database `CHECK` constraints.
2. **A ticket gets someone in only once** — enforced via atomic conditional updates (`WHERE status = 'valid'`) with explicit refusal reasons.
3. **People can see and change only what they are allowed to** — enforced via authentication, role-based access control, object ownership, and per-event door staff assignments.

## Project Structure

```text
event-ticketing-system/
├── docker-compose.yml
├── .env.example
├── backend/                     # Go + Gin (Clean Architecture)
│   ├── cmd/
│   │   ├── server/              # Composition root & HTTP entrypoint
│   │   └── seed/                # Sample data seeder
│   ├── internal/
│   │   ├── config/              # Environment configuration
│   │   ├── domain/              # Core entities, sentinel errors & interfaces (framework-free)
│   │   ├── usecase/             # Application business rules
│   │   ├── repository/
│   │   │   └── postgres/        # PostgreSQL adapters & SQL migrations
│   │   ├── delivery/
│   │   │   └── http/            # Gin router, middleware, handlers, DTOs
│   │   └── pkg/                 # Shared helpers (password hashing, JWT, ticket codes)
│   └── tests/                   # Integration & concurrency tests
└── frontend/                    # React + TypeScript (Vite, feature-based)
    └── src/
        ├── app/                 # App shell, router & providers
        ├── assets/              # Static assets
        ├── components/ui/       # Reusable design-system primitives
        ├── features/            # Domain modules (auth, events, tickets, organizer, scanner)
        ├── hooks/               # Shared hooks
        ├── lib/                 # API client & helpers
        ├── styles/              # Design tokens & global styles
        └── types/               # Shared TypeScript types
```

## Quick Start (coming as features are implemented)
```bash
cp .env.example .env
docker compose up --build
```

> Status: Initial Clean Architecture backend and feature-based frontend scaffold complete. Database schema, auth, atomic ticketing, check-in, tests, and UI are being built step by step.

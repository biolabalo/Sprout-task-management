# Sprout Task Management Application

A full-stack Task Management Application built with **React**, **Node.js**, **Express.js**, **PostgreSQL**, and **Mocha**, following a clean layered backend architecture, parameterized SQL queries, accessible responsive UI patterns, and automated CI verification.

---

## Features

- **View & Filter Tasks**: Browse tasks sorted newest-first with real-time counts and status filtering (`All`, `Pending`, `In Progress`, `Completed`).
- **Create Tasks**: Create new tasks with a title, optional description, and initial status, backed by both client-side accessible validation and server-side + SQL constraint enforcement.
- **Update Task Status**: Change any task's workflow status inline via `PATCH /api/tasks/:id/status`, with loading feedback and graceful error recovery.
- **Accessible, Responsive UI**: Semantic landmarks, keyboard navigation, adaptive light/dark `color-scheme`, container-responsive cards, non-color status badges, and screen-reader announcements.
- **Automated Testing & CI**: Mocha + Chai + Supertest unit and real PostgreSQL integration test suites executed automatically via GitHub Actions on every push and pull request.

---

## Project Structure

```text
sprout-task-manager/
├── .github/workflows/ci.yml   # GitHub Actions CI (PostgreSQL service + Mocha tests + frontend build)
├── .env.example               # Root environment variable template
├── .gitignore
├── docker-compose.yml         # Optional one-command PostgreSQL container with schema + seed init
├── package.json               # Root convenience scripts
├── database/
│   ├── schema.sql             # PostgreSQL table definition, constraints, indexes, updated_at trigger
│   └── seed.sql               # Idempotent sample task records
├── server/
│   ├── .env.example           # Backend environment variable template
│   ├── .mocharc.json          # Mocha configuration
│   ├── src/
│   │   ├── app.js             # Express app factory
│   │   ├── server.js          # HTTP server entry point & graceful shutdown
│   │   ├── config/            # Environment parsing & PostgreSQL connection pool
│   │   ├── constants/         # Allowed statuses & validation limits
│   │   ├── controllers/       # HTTP request/response handlers
│   │   ├── errors/            # Structured AppError class
│   │   ├── middleware/        # Async handler, 404 & centralized error middleware
│   │   ├── repositories/      # Parameterized PostgreSQL queries
│   │   ├── routes/            # Express route definitions
│   │   ├── scripts/initDb.js  # Node helper to run schema.sql and seed.sql
│   │   ├── services/          # Business logic layer
│   │   └── validators/        # Request validation rules
│   └── test/
│       ├── unit/              # Validator & HTTP contract unit tests (no DB required)
│       └── integration/       # End-to-end API tests against real PostgreSQL
└── client/
    ├── .env.example           # Frontend environment variable template
    ├── index.html
    ├── vite.config.js         # Vite dev server with /api proxy
    └── src/
        ├── App.jsx
        ├── components/        # TaskForm, TaskList, TaskCard, StatusFilter, StatusBadge, AlertBanner
        ├── constants/
        ├── hooks/useTasks.js
        ├── services/taskApi.js
        ├── styles/            # Design tokens, base styles, responsive layout & dark mode
        └── utils/             # Date formatting & :user-invalid ARIA sync helper
```

---

## Prerequisites

- **Node.js** `>= 20.0.0` and **npm** `>= 10`
- **PostgreSQL** `>= 15` (local installation or Docker Desktop via `docker compose`)

---

## 1. Install Dependencies

From the repository root, install dependencies for both the backend and frontend:

```bash
npm run install:all
```

Or install each workspace individually:

```bash
cd server && npm install
cd ../client && npm install
```

---

## 2. Configure Environment Variables

Never commit real credentials or `.env` files. Copy the provided `.env.example` templates and supply your local PostgreSQL values:

```bash
# Backend configuration
cp server/.env.example server/.env

# Frontend configuration (optional: defaults to "/api" via Vite proxy)
cp client/.env.example client/.env
```

### Backend Variables (`server/.env`)

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | No | `development` | Runtime mode (`development`, `test`, `production`) |
| `PORT` | No | `4000` | Port for the Express API server |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Comma-separated list of allowed frontend origins |
| `DATABASE_URL` | Yes* | — | PostgreSQL connection string for the application database |
| `TEST_DATABASE_URL` | For integration tests | — | Dedicated PostgreSQL connection string for Mocha integration tests |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL` | *Alternative | `localhost` / `5432` | Individual PostgreSQL parameters used when `DATABASE_URL` is omitted |

### Frontend Variables (`client/.env`)

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `VITE_API_BASE_URL` | No | `/api` | Base URL for backend API requests (proxied to `http://localhost:4000` in dev) |

---

## 3. Set Up the Database

### Option A: Local PostgreSQL (`psql` or npm script)

1. Create the application and test databases:

```bash
createdb sprout_tasks
createdb sprout_tasks_test
```

2. Apply the schema and sample seed data using `psql`:

```bash
psql "$DATABASE_URL" -f database/schema.sql
psql "$DATABASE_URL" -f database/seed.sql
```

Or run the built-in Node setup script (reads `server/.env`):

```bash
# Create table, indexes, and updated_at trigger
npm run db:setup

# Create schema and insert idempotent sample records
npm run db:seed
```

### Option B: Docker Compose (Automatic Schema & Seed)

1. Create a root `.env` from `.env.example` and set a local `POSTGRES_PASSWORD`.
2. Start PostgreSQL (automatically runs `database/schema.sql` and `database/seed.sql` on first boot):

```bash
docker compose up -d
```

3. Create the separate test database if running integration tests against the container:

```bash
docker compose exec postgres createdb -U postgres sprout_tasks_test
```

---

## 4. Run the Applications

Open two terminals from the repository root:

### Start the Backend API (port `4000`)

```bash
npm run dev:server
```

Health check: `GET http://localhost:4000/api/health`

### Start the Frontend React App (port `5173`)

```bash
npm run dev:client
```

Open [http://localhost:5173](http://localhost:5173) in your browser. Vite proxies `/api/*` requests directly to `http://localhost:4000`.

### Build Frontend for Production

```bash
npm run build:client
```

---

## 5. Run the Automated Tests (Mocha)

The backend uses **Mocha**, **Chai**, and **Supertest** across two layers:

- **Unit Tests (`server/test/unit/`)**: Validate input validators, error mapping, and every HTTP endpoint contract using an in-memory repository (no database required).
- **PostgreSQL Integration Tests (`server/test/integration/`)**: Apply `database/schema.sql` automatically against `TEST_DATABASE_URL`, truncate between tests, and verify SQL persistence, status filtering, `CHECK` constraints, triggers, and HTTP responses end-to-end.

```bash
# Run unit tests only (works without a running PostgreSQL instance)
npm run test:unit

# Run PostgreSQL integration tests (requires TEST_DATABASE_URL or DATABASE_URL)
npm run test:integration

# Run the complete Mocha test suite (unit + PostgreSQL integration)
npm test
```

### Covered Scenarios

1. Retrieving all tasks (empty list, sorted newest-first, status query filtering, and per-status counts).
2. Creating a new task with valid data (defaults, trimming, `201 Created`, `Location` header, and SQL persistence).
3. Rejecting invalid or missing required data (missing/blank title, length limits, invalid status, malformed JSON, and PostgreSQL `CHECK` constraint verification).
4. Updating an existing task's status (`200 OK`, SQL persistence, and `updated_at` trigger execution).
5. Handling non-existent task IDs (`404 Not Found`) and malformed task IDs (`400 Bad Request`).

---

## REST API Reference

| Method | Endpoint | Description | Success Status |
| :--- | :--- | :--- | :---: |
| `GET` | `/api/health` | Verifies API and PostgreSQL connectivity | `200 OK` / `503` |
| `GET` | `/api/tasks` | Retrieve all tasks (optional `?status=Pending\|In Progress\|Completed`) | `200 OK` |
| `POST` | `/api/tasks` | Create a new task (`title` required; `description`, `status` optional) | `201 Created` |
| `PATCH` | `/api/tasks/:id/status` | Update an existing task's `status` | `200 OK` |

### Example: Create a Task

```bash
curl -X POST http://localhost:4000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Review API documentation","description":"Verify request and response examples","status":"Pending"}'
```

### Example: Update Task Status

```bash
curl -X PATCH http://localhost:4000/api/tasks/1/status \
  -H "Content-Type: application/json" \
  -d '{"status":"Completed"}'
```

---

## Continuous Integration (GitHub Actions)

The CI workflow in `.github/workflows/ci.yml` runs automatically on pushes and pull requests:

1. **`backend-tests`**: Starts an ephemeral `postgres:16-alpine` service container, installs backend dependencies with `npm ci`, and executes the complete Mocha unit + PostgreSQL integration test suite (`npm test`).
2. **`frontend-build`**: Installs frontend dependencies with `npm ci` and verifies the production Vite bundle compiles cleanly (`npm run build`).

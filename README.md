# Campus Event Hub

Event-first, multi-campus hub for Samsun University (Express + PostgreSQL + React/Bootstrap).

## Prerequisites

- Node.js (v24+) and npm
- PostgreSQL (running locally on port `5432`) with `psql` on `PATH`

## 1. Create the database

Open PowerShell and create the `campus_hub` database as the `postgres` user:

```powershell
psql -U postgres -c "CREATE DATABASE campus_hub;"
```

Verify that `campus_hub` exists:

```powershell
psql -U postgres -c "\l"
psql -U postgres -d campus_hub -c "SELECT current_database();"
```

## 2. Configure backend environment variables

Create `server/.env` (git-ignored — never commit this file) with your local PostgreSQL password:

```env
PORT=3000
DATABASE_URL=postgres://postgres:<your_password>@localhost:5432/campus_hub
```

## 3. Start the backend (`server/`)

```powershell
cd server
npm install
npm run dev
```

Express runs at `http://localhost:3000`. Verify the health route:

- `GET http://localhost:3000/api/health` → returns `{ "ok": true, "time": "..." }` from PostgreSQL.

## 4. Start the frontend (`client/`)

In a second terminal:

```powershell
cd client
npm install
npm run dev
```

Vite runs at `http://localhost:5173` and proxies all `/api/*` requests to `http://localhost:3000`. Open `http://localhost:5173` in your browser to see the live PostgreSQL timestamp.

## Project structure

- `server/` — Express ES-module API and `pg` connection pool
- `client/` — React (Vite) + `react-bootstrap` + `react-router-dom` frontend
- `schema.sql` — PostgreSQL schema (to be written)
- `PLAN.md`, `NOTES.md`, `QA_PREP.md`, `PARKING_LOT.md` — 20-day plan and study notes

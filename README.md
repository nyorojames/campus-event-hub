# Campus Event Hub

Event-first, multi-campus hub for Samsun University (Express MVC + PostgreSQL + React/Bootstrap).

## Prerequisites

- Node.js (v24+) and npm
- PostgreSQL (running locally on port `5432`) with `psql` on `PATH`

## 1. Create and initialize the database

Open PowerShell, create the `campus_hub` database, and apply `schema.sql`:

```powershell
psql -U postgres -c "CREATE DATABASE campus_hub;"
psql -U postgres -d campus_hub -f schema.sql
```

Verify that the 10 schema tables exist (the `session` table is auto-created by `connect-pg-simple` on first login/register):

```powershell
psql -U postgres -d campus_hub -c "\dt"
```

## 2. Configure backend environment variables

Create `server/.env` (git-ignored — never commit this file) with your local PostgreSQL password and a random session secret:

```env
PORT=3000
DATABASE_URL=postgres://postgres:<your_password>@localhost:5432/campus_hub
SESSION_SECRET=<your_random_secret>
```

You can generate a random 64-character `SESSION_SECRET` with Node:

```powershell
node -e "import('node:crypto').then(c => console.log(c.randomBytes(32).toString('hex')))"
```

## 3. Seed data and start the backend (`server/`)

```powershell
cd server
npm install
npm run seed
npm run dev
```

Express runs at `http://localhost:3000` with endpoints:
- `GET /api/health` → `{ "ok": true, "time": "..." }` from PostgreSQL
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/me` → current logged-in user or `{ "user": null }`

## 4. Start the frontend (`client/`)

In a second terminal:

```powershell
cd client
npm install
npm run dev
```

Vite runs at `http://localhost:5173` and proxies all `/api/*` requests to `http://localhost:3000`. Open `http://localhost:5173` in your browser to see the app.

## Project structure (MVC)

- `server/src/models/` — plain `pg` SQL queries (`healthModel.js`, `userModel.js`)
- `server/src/controllers/` — Express request/response handlers (`healthController.js`, `authController.js`)
- `server/src/routes/` — thin route mappings (`healthRoutes.js`, `authRoutes.js`)
- `server/src/middleware/` — session store (`session.js`) and request validators (`validators/authValidator.js`)
- `server/src/db/` — PostgreSQL connection pool (`pool.js`) and idempotent seed script (`seed.js`)
- `client/src/views/` — React page views (`HomeView.jsx`, `PlaceholderView.jsx`)
- `client/src/partials/` — shared layout components (`Navbar.jsx`, `Footer.jsx`)
- `schema.sql`, `ER_DIAGRAM.md` — PostgreSQL schema and entity-relationship diagram
- `PLAN.md`, `NOTES.md`, `QA_PREP.md`, `PARKING_LOT.md` — 20-day plan and study notes

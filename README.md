# Lendly — Community Resource Sharing (MVP)

Neighbors and students own items they use a few hours a year while peers nearby need them briefly. Lendly enables free peer-to-peer lending within a campus or residential community, prioritizing lender retention, trust visibility, zero double-bookings, and fast handover/return tracking.

## Setup & Run Locally
1. Copy `.env.example` to `.env` and fill in `DATABASE_URL` (Neon/Supabase Postgres) and `JWT_SECRET`.
2. Install dependencies:
   - `cd server && npm install`
   - `cd client && npm install`
3. Migrate and seed the database:
   - `cd server && npm run migrate && npm run seed`
4. Run tests: `cd server && npm test`
5. Start dev servers:
   - API: `cd server && npm run dev` (port 4000)
   - Web: `cd client && npm run dev` (port 5173, proxies `/api` to 4000)

## Environment Variables
- `DATABASE_URL`: PostgreSQL connection string (`sslmode=require` for managed DBs).
- `JWT_SECRET`: Random secret for signing httpOnly session cookies.
- `CLIENT_ORIGIN`: Allowed CORS origin (e.g. `http://localhost:5173` or deployed URL).
- `PORT`: Server port (default `4000`).

## Seeded Test Accounts (Password: `demo1234`)
- `aarav@campus.edu` (Hostel A — primary lender, has completed loans, 1 overdue loan, 1 pending request)
- `priya@campus.edu` (Hostel A — borrower with an overdue loan and items listed)
- `rohan@campus.edu` (Hostel B)
- `neha@greenres.org` (Green Residency)

## Deploy (Single Service or Split)
- **Single service (Render/Railway):** Build client (`cd client && npm install && npm run build`), then start server (`cd server && npm install && npm run migrate && npm run seed && npm start`). Express serves `client/dist` automatically when present.
- **Split (Vercel + Render):** Deploy `/client` on Vercel with `VITE_API_URL` pointing to the Render API, and set `CLIENT_ORIGIN` on Render to the Vercel URL.

## Decisions & Trade-offs
- **Modular monolith (`/server/src/modules`):** Clear boundaries (`auth`, `items`, `loans`, `reviews`, `users`) without microservice overhead; easy to split later.
- **Postgres & transactional overlap check:** `approveLoan` locks the item row (`SELECT ... FOR UPDATE`) inside a transaction and checks date overlaps against `approved`/`active` loans, preventing race-condition double-bookings.
- **UTC date convention:** All `DATE` comparisons (`todayUTC()`, overdue checks, request validation) use UTC `YYYY-MM-DD` consistently on the server.
- **Contact reveal instead of chat:** Phone numbers stay hidden until loan approval, eliminating chat infrastructure while keeping coordination fast.
- **No deposits, payments, or ID/KYC in v1:** Focuses on social trust (ratings, loan counts, condition notes, issue flags) for a fast campus pilot.
- **Open signup:** Any valid email can register; `community` scopes browse results by default.

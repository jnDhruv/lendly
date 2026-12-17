# Lendly

A peer-to-peer community resource sharing web application for borrowing and lending everyday items within a campus or residential community.
**Deployed URL:** Not yet deployed to a public host (verified locally against hosted Supabase PostgreSQL; see Section 11).

## 2. The Problem

Households and students own items they rarely use—such as a drill used under an hour a year, a camping tent, or a scientific calculator—while peers nearby need those exact items for a day or weekend. Without a local directory or structure, people default to buying new. The core barriers to peer-to-peer sharing are trust between strangers, fear of damage or loss, discovery of who owns what nearby, coordination hassle, double-booking on dates, and the cold-start problem of an empty catalog.

## 3. Who It Is For and How It Works

**Lenders** are item owners who want low effort, control over who borrows, and social recognition. **Borrowers** are peers who need an item briefly and want fast discovery and fair return records.
The model is pure peer-to-peer, free lending (no money moves through the platform), scoped by default to a user's community (e.g., `Hostel A`, `Green Residency`).

1. Lender lists an item in under a minute.
2. Borrower searches or filters and requests specific dates.
3. Lender reviews the borrower's trust card and approves or declines.
4. On approval, phone numbers are revealed to both parties to coordinate pickup.
5. Lender marks the item handed over (with optional condition note) and later returned (with optional condition note).
6. Both parties can leave a 1-to-5 star review after return.

## 4. Features Implemented

| Feature | What it does | Problem it addresses |
| --- | --- | --- |
| Auth & community scoping | Signup/login with email, password, phone, and community; browse defaults to user's community with an all-communities toggle | Discovery, cold start |
| Item listing & toggle | Create, edit, and activate/deactivate items with category, condition note, and image URL | Low-effort supply, inventory accuracy |
| Browse & search | Text search over title/description, category chips, availability badge (`Available` / `On loan`), 24-item pagination | Discovery |
| Borrow requests | Date picker (up to 14 days) and optional message; shows blocked dates on item detail | Coordination, double-booking |
| Lender approval | One-click approve/decline from dashboard with borrower's trust card | Trust between strangers, fear of loss |
| Overlap prevention | Rejects requests or approvals overlapping `approved`/`active` loans on the same item | Double-booking |
| Contact reveal | Phone numbers hidden until `approved`, `active`, or `returned`, then shown to both parties | Coordination hassle, privacy |
| Handover & return notes | Lender records state transitions with optional condition notes visible to both parties | Fear of damage, fairness at return |
| Issue reporting | Either party can flag a problem on `approved`, `active`, or `returned` loans with a note | Accountability, dispute record |
| Overdue highlighting | Computed red `Overdue` badge on both dashboards when `active` and `end_date < todayUTC` | Chasing returns |
| Reviews & trust card | 1-to-5 star reviews after return; average rating and completed loan count shown on items, requests, and profiles | Trust, recognition without money |
| Dashboard & profiles | Three-tab dashboard (`Requests for my items`, `My borrowings`, `My items`) and public profile pages | Workflow clarity |

## 5. Key Product Decisions and Trade-offs

| Decision | Reason |
| --- | --- |
| Pure peer-to-peer, free lending | Removes payment/escrow complexity so the core loan workflow ships in v1 |
| Contact reveal instead of chat | Real-time chat adds significant surface area; revealing phone numbers after approval solves coordination |
| No deposits, payments, or ID/KYC in v1 | Not feasible within the MVP time window; mitigated by lender approval, condition notes, and public reviews |
| Open signup with community field | Allows immediate onboarding without email-domain gating while scoping browse to a campus or society |
| Lender approves every request | Lenders are the scarce side of the marketplace; explicit approval reduces perceived risk |
| Reviews and ratings as trust signal | Provides social recognition for free lending and helps lenders vet strangers |
| Plain SQL with `pg` instead of an ORM | Zero ORM setup cost; keeps queries explicit and transaction locking straightforward |
| Modular monolith over microservices | Single deployable with clear module boundaries (`auth`, `items`, `loans`, `reviews`, `users`), easy to split later |

## 6. Architecture

```
[React + Vite + Tailwind Client]  --(cookie JWT / JSON)-->  [Express API (Modular Monolith)]  --(pg SQL)-->  [PostgreSQL]
```

| Module (`server/src/modules/`) | Responsibility |
| --- | --- |
| `auth` | Signup, login, logout, `/me`, bcrypt hashing, JWT httpOnly cookie |
| `items` | Item CRUD, text/category/community search, availability status, blocked dates |
| `loans` | Loan state machine, transactional overlap check, contact reveal, issue reporting, overdue flag |
| `reviews` | Post-return 1-to-5 star reviews, uniqueness enforcement |
| `users` | Public profile and aggregated trust stats (average rating, review count, completed loans) |

**Loan lifecycle (`loans/rules.js` & `loans/service.js`):**
`requested` -> `approved` (lender) -> `active` (lender: handover) -> `returned` (lender: return).
Side branches: `requested` -> `declined` (lender); `requested` or `approved` -> `cancelled` (borrower).

**Data model (`server/src/db/schema.sql`):**
- `users(id, name, email, password_hash, phone, community, created_at)`
- `items(id, owner_id -> users, title, category, description, condition_note, image_url, is_active, created_at)`
- `loans(id, item_id -> items, borrower_id -> users, start_date, end_date, status, request_message, handover_note, return_note, issue_note, issue_reported_by -> users, issue_reported_at, created_at, updated_at)`
- `reviews(id, loan_id -> loans, reviewer_id -> users, reviewee_id -> users, rating, comment, created_at, UNIQUE(loan_id, reviewer_id))`

**Concurrency-safe overlap check:**
Overlap is checked at request time and re-checked inside `approveLoan` (`server/src/modules/loans/service.js`) within a `BEGIN`/`COMMIT` transaction that locks the item row (`SELECT id FROM items WHERE id = $1 FOR UPDATE`) before checking:
```sql
SELECT id FROM loans WHERE item_id = $1 AND id <> $2 AND status IN ('approved','active')
  AND start_date <= $4::date AND end_date >= $3::date LIMIT 1
```

## 7. Engineering Quality

- **Validation (`middleware/validate.js`, `loans/rules.js`):** Server-side checks on email format, password length (>= 6), category allowlist, UTC `YYYY-MM-DD` dates, max 14-day loan, and 500-char limits on messages/notes/comments.
- **Authorisation:** Only the item owner can edit/deactivate items, approve, decline, mark handed over, or mark returned. Only the borrower can cancel. Only loan parties can view `/loans/:id` or report issues (`403` otherwise).
- **Privacy:** `password_hash`, `email`, and `phone` are excluded from `/items` and `/users/:id`. Phone numbers appear in `/loans/:id` and `/loans/mine` only when status is `approved`, `active`, or `returned`.
- **Auth & security:** Passwords hashed with `bcrypt` (10 rounds); JWT stored in an `httpOnly`, `sameSite` cookie; `express-rate-limit` (40 req/15 min) on `/auth/signup` and `/auth/login`; CORS restricted to `CLIENT_ORIGIN`; parameterised SQL throughout.
- **Error handling:** Centralized `AppError` and error middleware returning `{ error: "message" }` without stack traces in production.
- **Tests (`server/tests/loans.test.js`):** 7 unit tests via `node:test` covering date overlap, 14-day limit, role-based state transitions, overdue calculation, and contact reveal rules. Run with `cd server && npm test`.

## 8. Edge Cases Handled

- Own-item borrow requests rejected (`400`).
- Past start dates, `end_date < start_date`, and loans > 14 days rejected (`400`).
- Requests on inactive items rejected (`400`); deactivated items hidden from `/items`.
- Overlapping `approved`/`active` bookings rejected (`409`); duplicate overlapping `requested` loans by the same borrower rejected (`409`).
- Borrowers cannot cancel once status is `active` (`409`).
- Reviews blocked until `returned` (`409`) and limited to one per reviewer per loan (`UNIQUE` constraint -> `409`).
- Overdue status computed in UTC (`status === 'active' && end_date < todayUTC`) rather than stored.

## 9. User Experience

- **Mobile-first layout:** Responsive Tailwind grid and 44px minimum tap targets on navigation and action buttons.
- **One-click dashboard actions:** Approve, decline, handover, return, and cancel directly from dashboard cards.
- **Plain-language status:** Loan detail page explains current status, whose turn it is, and the next step.
- **Clear empty states & errors:** Browse empty state suggests resetting filters or switching to all communities; API errors surface inline.

## 10. Known Limitations and Future Work

**Deliberately out of scope in v1:** In-app chat, email/SMS/push notifications, deposits/payments, real ID/KYC verification, image file upload/storage, geolocation/maps, admin moderation tools, and multi-language support. Also not yet deployed to a public Render/Vercel URL (only PostgreSQL is hosted).

**Prioritised next steps (tied to trust and lender retention):**
1. **Return reminders (email/SMS):** Reduce overdue loans and lender follow-up effort.
2. **Photo-verified handover/return condition records:** Protect both parties in damage disputes.
3. **Institutional email-domain verification or ID badge:** Increase trust when lending higher-value items.
4. **Optional refundable deposits:** Enable lending of expensive electronics or tools without fear of loss.

## 11. Setup and Running

**Prerequisites:** Node.js 20+ (tested on v24.15.0) and a PostgreSQL database (hosted Neon/Supabase or local).

```bash
git clone <repo-url>
cd hopeful-faraday
cd server && npm install
cd ../client && npm install
```

**Environment variables (`.env.example`):**

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (SSL enabled for non-localhost hosts) |
| `JWT_SECRET` | Secret used to sign JWT session cookies |
| `CLIENT_ORIGIN` | Allowed CORS origin (e.g. `http://localhost:5173`) |
| `PORT` | Express server port (default `4000`) |

**Database, run locally, and tests:**
```bash
cp .env.example .env          # fill in DATABASE_URL and JWT_SECRET
cd server && npm run migrate  # creates tables and indexes
cd server && npm run seed     # loads 4 users, 13 items, 4 loans, 4 reviews
cd server && npm test         # runs 7 unit tests (node:test)
cd server && npm run dev      # starts API on http://localhost:4000
cd client && npm run dev      # starts Vite client on http://localhost:5173
```

**Seeded test accounts (password for all: `demo1234`):**
- `aarav@campus.edu` (`Hostel A`) — primary demo lender (has completed loans, 1 overdue loan, 1 pending request)
- `priya@campus.edu` (`Hostel A`) — demo borrower
- `rohan@campus.edu` (`Hostel B`), `neha@greenres.org` (`Green Residency`) — additional community users

**Deployment:** Hosted PostgreSQL runs on Supabase (Session Pooler URI). To deploy the app as a single service on Render/Railway, run `cd client && npm run build` and `cd server && npm start` (Express serves `client/dist` automatically when present), set the environment variables above, and run `npm run migrate && npm run seed` once.

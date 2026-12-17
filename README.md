# Lendly

Lendly is a community lending app. People lend items they rarely use, such as a drill, a tent or a calculator, to neighbours and peers who need them for a day or a weekend. It is peer-to-peer and free, and each community (a hostel, a campus, a residential society) sees its own listings by default.

**Live app:** [https://lendly-b4uf.onrender.com/](https://lendly-b4uf.onrender.com/)

## The problem

Most of us own things we barely use. A drill is used for less than an hour a year, while someone nearby needs exactly that for one afternoon. Buying is wasteful, and there is no easy, trusted way to find out who nearby owns one and how to borrow it.

Sharing between people who barely know each other runs into the same barriers:

- **Trust:** will they take care of it, and will it come back?
- **Fear of damage or loss:** one bad experience and the owner stops lending.
- **Discovery:** nobody knows who owns what nearby.
- **Coordination:** agreeing on dates, pickup and return takes effort.
- **Double-booking:** two people expecting the same item on the same days.
- **Empty catalogue:** nobody joins an app with nothing in it.

Lendly is built around these barriers.

## How it works

There are two kinds of users:

- **Lenders** own the items. They want low effort and control over who borrows.
- **Borrowers** need an item briefly. They want to find it fast and know what to expect.

1. The lender lists an item in under a minute.
2. The borrower searches or filters and requests specific dates.
3. The lender sees the borrower's rating and history, then approves or declines.
4. Once approved, phone numbers are revealed to both sides to arrange pickup.
5. The lender marks the item handed over and later returned, with optional condition notes.
6. Both sides leave a 1 to 5 star review.

## Features

| Feature | What it does | Barrier it addresses |
| --- | --- | --- |
| Sign up and community | Email, password, phone and community; browsing defaults to your own community, with a toggle for all | Discovery, empty catalogue |
| Item listings | Add, edit and switch items on or off, with category, condition note and photo link | Low-effort supply |
| Browse and search | Text search, category filters, "Available" or "On loan" badges, paged results | Discovery |
| Borrow requests | Pick dates (up to 14 days) and add a message; unavailable dates are shown on the item page | Coordination, double-booking |
| Lender approval | Approve or decline in one click, with the borrower's rating and history shown | Trust, fear of loss |
| No double-booking | Overlapping bookings on the same item are blocked | Double-booking |
| Contact reveal | Phone numbers stay hidden until a request is approved, then show to both sides | Coordination, privacy |
| Handover and return notes | Condition notes at handover and return, visible to both sides | Damage disputes, fairness |
| Issue reporting | Either side can flag a problem on a loan with a note | Accountability |
| Overdue highlighting | Late loans are marked "Overdue" on both dashboards | Chasing returns |
| Reviews and trust card | Ratings and completed-loan counts appear on items, requests and profiles | Trust, recognition without money |
| Dashboard and profiles | Tabs for requests on my items, my borrowings and my items; public profile pages | Clear workflow |

## Design decisions

| Decision | Why |
| --- | --- |
| Peer-to-peer, free lending | Keeps the focus on discovery, trust and a smooth loan flow instead of payments |
| Lender approves every request | Lenders are the scarcer side; control over who borrows keeps them lending |
| Phone numbers revealed only after approval | Solves coordination without building chat, and protects privacy until both sides commit |
| Ratings and reviews as the trust signal | Gives recognition for free lending and helps lenders judge strangers |
| Community-scoped browsing | Items are nearby and people share a context, which helps trust |
| Condition notes instead of deposits | Creates a shared record at handover and return without handling money |

## Architecture

```mermaid
flowchart LR
    U[Browser<br/>React + Tailwind] -->|JSON over HTTPS<br/>session cookie| API

    subgraph API[Express API]
        direction TB
        A[auth]
        I[items]
        L[loans]
        R[reviews]
        P[users]
    end

    API -->|SQL| DB[(PostgreSQL)]
```

The API is a single deployable app split into five modules.

| Module | Responsibility |
| --- | --- |
| `auth` | Sign up, login, logout, current user |
| `items` | Listings, search, availability and blocked dates |
| `loans` | The loan lifecycle, overlap checks, contact reveal, issue reports |
| `reviews` | Reviews after return, one per person per loan |
| `users` | Public profiles and trust stats (average rating, completed loans) |

### Loan lifecycle

```mermaid
stateDiagram-v2
    [*] --> Requested: borrower requests
    Requested --> Approved: lender approves
    Requested --> Declined: lender declines
    Requested --> Cancelled: borrower cancels
    Approved --> Cancelled: borrower cancels
    Approved --> Active: lender marks handed over
    Active --> Returned: lender marks returned
    Returned --> [*]: both sides review
```

An approval re-checks for overlapping bookings inside a database transaction, so two lenders' requests can never both be approved for the same dates. An active loan past its end date is shown as overdue.

### Data model

```mermaid
erDiagram
    USERS ||--o{ ITEMS : owns
    USERS ||--o{ LOANS : borrows
    ITEMS ||--o{ LOANS : "is lent in"
    LOANS ||--o{ REVIEWS : receives
    USERS ||--o{ REVIEWS : writes
```

### Database schema

```sql
CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  phone         TEXT NOT NULL,
  community     TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE items (
  id             SERIAL PRIMARY KEY,
  owner_id       INT NOT NULL REFERENCES users(id),
  title          TEXT NOT NULL,
  category       TEXT NOT NULL,
  description    TEXT,
  condition_note TEXT,
  image_url      TEXT,
  is_active      BOOLEAN DEFAULT true,
  created_at     TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE loans (
  id                SERIAL PRIMARY KEY,
  item_id           INT NOT NULL REFERENCES items(id),
  borrower_id       INT NOT NULL REFERENCES users(id),
  start_date        DATE NOT NULL,
  end_date          DATE NOT NULL,
  status            TEXT NOT NULL CHECK (status IN
                      ('requested','approved','active','returned','declined','cancelled')),
  request_message   TEXT,
  handover_note     TEXT,
  return_note       TEXT,
  issue_note        TEXT,
  issue_reported_by INT REFERENCES users(id),
  issue_reported_at TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE reviews (
  id          SERIAL PRIMARY KEY,
  loan_id     INT NOT NULL REFERENCES loans(id),
  reviewer_id INT NOT NULL REFERENCES users(id),
  reviewee_id INT NOT NULL REFERENCES users(id),
  rating      INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  created_at  TIMESTAMPTZ DEFAULT now(),
  UNIQUE (loan_id, reviewer_id)
);

CREATE INDEX idx_items_owner     ON items(owner_id);
CREATE INDEX idx_items_category  ON items(category);
CREATE INDEX idx_loans_item      ON loans(item_id, status);
CREATE INDEX idx_loans_borrower  ON loans(borrower_id);
CREATE INDEX idx_reviews_reviewee ON reviews(reviewee_id);
```

Average ratings and completed-loan counts are calculated from these tables when needed, not stored. The full schema lives in `server/src/db/schema.sql`.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, Tailwind CSS 4, Vite 6 |
| Backend | Node.js, Express 4 (modular monolith), `pg` (plain SQL) |
| Auth & Security | `bcrypt`, `jsonwebtoken` (httpOnly cookie), `cookie-parser`, `cors`, `express-rate-limit` |
| Database | PostgreSQL (hosted on Supabase via Session Pooler) |
| Testing | Built-in `node:test` and `node:assert/strict` |
| Deployment | Single-service Node + static SPA on Render |

## Trust and safety

- Lenders approve every request and see the borrower's history first.
- Contact details stay private until approval.
- Only the people in a loan can see it or act on it.
- Condition notes and issue reports stay on the loan record for both sides.

## Rules the app enforces

- You cannot borrow your own item or an inactive one.
- Dates must be today or later, in order, and no longer than 14 days.
- Overlapping bookings on the same item are rejected.
- A loan cannot be cancelled once it is active.
- Reviews open only after return, one per person per loan.

## Not included yet

In-app chat, notifications, deposits, ID verification, photo uploads and maps are not part of this version.

Planned next, in priority order:

1. **Return reminders** by email or SMS, to cut overdue loans.
2. **Photo condition records** at handover and return, to settle damage questions.
3. **Verified badges** through institutional email or ID, for higher-value items.
4. **Optional deposits** for expensive items.

## Setup and running

**Prerequisites:** Node.js 20 or newer and a PostgreSQL database (hosted, such as Neon or Supabase, or local).

```bash
git clone https://github.com/jnDhruv/lendly
cd lendly
cd server && npm install
cd ../client && npm install
```

**Environment variables** (copy `.env.example` to `.env`):

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign session cookies |
| `CLIENT_ORIGIN` | Allowed front-end origin, e.g. `http://localhost:5173` |
| `PORT` | API port (default `4000`) |

**Database, run and test:**

```bash
cd server && npm run migrate   # create tables and indexes
cd server && npm run seed      # load sample users, items, loans and reviews
cd server && npm run dev       # API on http://localhost:4000
cd client && npm run dev       # app on http://localhost:5173
cd server && npm test          # run the tests
```

**Sample accounts** (password for all: `demo1234`):

- `aarav@campus.edu` (Hostel A): lender with completed loans, one overdue loan and one pending request
- `priya@campus.edu` (Hostel A): borrower
- `rohan@campus.edu` (Hostel B) and `neha@greenres.org` (Green Residency): other community members

**Deployment:** build the client with `cd client && npm run build`, then run `cd server && npm start`. Express serves `client/dist` when it is present. Set the environment variables above and run `npm run migrate && npm run seed` once.
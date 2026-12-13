# Eventra

A full-stack Event Ticket Booking System built as a TDD kata
(Node.js, Express 5, TypeScript, PostgreSQL, Prisma, React, Tailwind).

Browse concerts, conferences, sport and theatre, book and cancel tickets, and (for admins) manage
events and seats.

**Live demo:** <https://eventra-azure-beta.vercel.app/> (the API runs on a free plan and can take about
a minute to wake on the first request).

![Eventra landing page](docs/screenshots/landing.jpg)

## Running the backend

Requires Node 24 and Docker Desktop.

```powershell
Copy-Item .env.example .env   # then fill in the passwords and JWT_SECRET
docker compose up -d
cd backend
npm ci
npm run db:generate
npm run db:migrate:deploy
npm run seed:admin
npm run dev                   # http://localhost:3000
```

Docker starts PostgreSQL 17 on `127.0.0.1:5432` with two databases, `eventra_dev` and
`eventra_test`. `npm test` runs the suite against `eventra_test`, which it wipes.

## API

All routes except health, register and login need `Authorization: Bearer <token>`.

| Method and path                  | Who           | Notes                                                                            |
| -------------------------------- | ------------- | -------------------------------------------------------------------------------- |
| `GET /api/health`                | anyone        |                                                                                  |
| `POST /api/auth/register`        | anyone        | `name`, `email`, `password`                                                      |
| `POST /api/auth/login`           | anyone        | returns a one-hour token                                                         |
| `GET /api/events`                | signed in     | upcoming events, soonest first                                                   |
| `GET /api/events/search`         | signed in     | `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`                |
| `POST /api/events`               | admin         | `code`, `name`, `venue`, `category`, `startsAt`, `priceInPaise`, `totalCapacity` |
| `PUT /api/events/:id`            | admin         | the same fields without `totalCapacity`                                          |
| `DELETE /api/events/:id`         | admin         | only without booking records                                                     |
| `POST /api/events/:id/add-seats` | admin         | `{ "seats": 50 }`                                                                |
| `POST /api/events/:id/book`      | signed in     | `{ "tickets": 2 }`                                                               |
| `GET /api/bookings/me`           | signed in     | newest first                                                                     |
| `POST /api/bookings/:id/cancel`  | booking owner | before the event starts                                                          |

Errors are always `{ "error": { "code", "message", "details"? } }`.

## Design decisions

- Money is whole paise (INR). Times are stored in UTC and need a time zone on input.
- A booking keeps the price it was made at; later price changes do not affect it.
- Booking, cancellation, add-seats, update and delete lock the event row
  (`SELECT ... FOR UPDATE`), so seats cannot be oversold and checks cannot go stale.
- An event's date cannot change while it has confirmed bookings, and an event with any booking
  record cannot be deleted.
- Admins are created only by the seed script; registration always creates regular users.
- Browsing and search require login, as the assessment lists all event endpoints as protected.
- Tokens are stateless, so they cannot be revoked before their one-hour expiry. There is no rate
  limiting on login.

## Running the frontend

With the backend running:

```powershell
cd frontend
npm ci
npm run dev                   # http://localhost:5173
```

The dev server forwards `/api` to `http://localhost:3000` (set `API_URL` to change it). Log in as
the admin with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from your `.env`. For sample events, run
`npm run seed:demo` in `backend`. Photography is loaded from [Unsplash](https://unsplash.com/license),
so images need an internet connection.

The session token is kept in `localStorage`. That survives reloads but would be readable by an
injected script; the one-hour expiry limits the exposure.

The public landing page is at `/`; signed-in visitors browse and book at `/events`. The landing
page's featured events are illustrative content, not records in the database.

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for Vercel, Render and Neon.

## Screenshots

| Events                                           | Booking                                         |
| ------------------------------------------------ | ----------------------------------------------- |
| ![Events](docs/screenshots/events.jpg)           | ![Booking dialog](docs/screenshots/booking.jpg) |
| ![Event grid](docs/screenshots/events-grid.jpg)  | ![Login](docs/screenshots/login.jpg)            |
| ![My bookings](docs/screenshots/my-bookings.jpg) | ![Admin](docs/screenshots/admin.jpg)            |
| ![New event](docs/screenshots/admin-form.jpg)    | ![Registration](docs/screenshots/register.jpg)  |

| Mobile: landing                                                                           | Mobile: events                                                                     | Mobile: bookings                                                                       |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/mobile-landing.jpg" width="240" alt="Landing page on a phone"> | <img src="docs/screenshots/mobile-events.jpg" width="240" alt="Events on a phone"> | <img src="docs/screenshots/mobile-bookings.jpg" width="240" alt="Bookings on a phone"> |

| Mobile: admin                                                                              | Mobile: sign in                                                                         | Mobile: registration                                                                            |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/mobile-admin.jpg" width="240" alt="Admin dashboard on a phone"> | <img src="docs/screenshots/mobile-login.jpg" width="240" alt="Sign-in page on a phone"> | <img src="docs/screenshots/mobile-register.jpg" width="240" alt="Registration page on a phone"> |

## Test report

Run on 13 December 2026 with `npm test` in each folder.

| Suite                                           | Test files | Tests | Result   |
| ----------------------------------------------- | ---------- | ----- | -------- |
| Backend (unit and integration, real PostgreSQL) | 22         | 405   | all pass |
| Frontend (React Testing Library)                | 6          | 43    | all pass |

Backend coverage (`npm run test:coverage`): 97.2% statements, 95.1% branches, 100% functions.

The user and admin journeys were also run in a real browser against the built app and API,
including phone and tablet viewports. An automated accessibility audit (axe-core) of each screen
and dialog in that run reported no violations; it does not replace testing with a screen reader.

## My AI Usage

**Tools:** Claude Code (Anthropic) and Google Stitch. Commits Claude Code helped with carry a
`Co-authored-by` trailer. Stitch generated the landing and sign-in page designs and their images, which Claude
Code then rebuilt as React components, replacing claims the app does not support.

**How it was used:**

- **Planning:** reviewing the proposed stack and design. I set the business rules and constraints.
- **Backend:** writing failing tests and then the implementation. I approved the early stages one by
  one, then let it work through events and bookings with less supervision.
- **Frontend:** building the interface from tests, then rebuilding the Stitch design and restyling
  every page to match it.
- **Checking:** driving the built app in a headless browser, which found bugs the tests had missed,
  and running accessibility audits and secret scans of the history.
- **Delivery:** the deployment configuration, the database setup script and this documentation.

**My reflection:** _to be written before submission._

Raw session histories are in [`prompts/`](prompts/), with what was redacted listed in
[`prompts/REDACTIONS.md`](prompts/REDACTIONS.md).

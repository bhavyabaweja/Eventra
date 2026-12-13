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

I built Eventra using Claude Code (Anthropic's coding agent, model Sonnet 5.5) as a pair programmer and Google Stitch through its MCP connection for UI design. Claude-assisted commits carry a `Co-Authored-By: Claude Sonnet 5.5` trailer, and the Claude Code conversation history is available in the [prompts/](prompts/) directory.

### How I used AI

- **Plan first, then build.** I discussed the technology stack, architecture, database schema and business rules before implementation. Key decisions included PostgreSQL with Docker, storing monetary values as integer paise, separate development and test databases, and dedicated operations for managing seat inventory.
- **Red, then green.** I asked for failing tests before implementing functionality and maintained separate Red and Green checkpoints. Refactoring was done wherever it provided meaningful improvements.
- **Concurrency and data integrity.** Claude helped implement and test simultaneous ticket bookings, duplicate registrations and double cancellations using database transactions, row-level locking and database constraints.
- **Review and debugging.** I used Claude to identify security issues, edge cases, inadequate test assertions, navigation bugs and accessibility concerns. Several issues were discovered and fixed during these reviews.
- **Design to code.** Stitch generated the landing and login page designs, which Claude implemented using React and Tailwind CSS. The remaining screens were styled consistently while preserving existing functionality. Unsupported features and misleading claims from the generated designs were removed.
- **Deployment.** Claude prepared the configuration for Vercel, Render and Neon. I configured the hosting services, resolved connectivity issues and manually verified the live application.

### What I did not delegate

- **Decisions:** I approved architectural choices, business rules, feature scope and the application's visual direction.
- **Deployment:** I personally configured the hosting platforms and production environment variables.
- **Verification:** I reviewed test results, explored the application and manually verified the deployed functionality.
- **Project direction:** I decided when to prioritize functionality, improve the design and finalize the application.

### What I checked, because AI can be confidently wrong

- Tests should fail for the expected reason before implementation. Some initially passed without exercising the intended behaviour, so their assertions were strengthened.
- Operations involving ticket availability, pricing and cancellation need database-level guarantees, not just application-level validation.
- Generated designs must be checked against actual application capabilities.
- Automated accessibility checks cannot replace every aspect of manual testing.
- Git history and exported conversations must be scanned for credentials and sensitive information before publication.

### My reflection

Working on Eventra taught me that AI-assisted development is not simply about generating code faster. It requires breaking down problems, defining expected behaviour, reviewing suggestions and verifying the results.

Following TDD helped me understand the importance of testing business rules before implementation. Working on concurrency and database constraints also gave me a better understanding of how applications maintain data integrity when multiple users perform operations simultaneously.

AI made the development process significantly faster, but the mistakes encountered along the way reinforced the importance of questioning its output. My biggest takeaway is that AI can be an effective pair programmer, but understanding the implementation and taking responsibility for the final product remain essential.

# Eventra

A full-stack Event Ticket Booking System built as a TDD kata
(Node.js, Express 5, TypeScript, PostgreSQL, Prisma, React, Tailwind).

> Work in progress. This README will be completed with setup instructions,
> screenshots and a test report as the project develops.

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

## My AI Usage

_To be written before submission. It must cover which AI tools were used,
how they were used, and a reflection on their impact on the workflow.
Raw, unedited chat exports belong in [`prompts/`](prompts/)._

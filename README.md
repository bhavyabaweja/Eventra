# Eventra

A full-stack Event Ticket Booking System built as a TDD kata
(Node.js, Express 5, TypeScript, PostgreSQL, Prisma, React, Tailwind).

> Work in progress. This README will be completed with setup instructions,
> screenshots and a test report as the project develops.

## Local database

Requires Docker Desktop.

```powershell
Copy-Item .env.example .env   # then set POSTGRES_PASSWORD in .env
docker compose up -d
```

This starts PostgreSQL 17 on `127.0.0.1:5432` with two databases:
`eventra_dev` and `eventra_test`.

## My AI Usage

_To be written before submission. It must cover which AI tools were used,
how they were used, and a reflection on their impact on the workflow.
Raw, unedited chat exports belong in [`prompts/`](prompts/)._

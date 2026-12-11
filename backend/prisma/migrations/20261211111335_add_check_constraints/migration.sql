-- Hand-written: Prisma cannot express CHECK constraints.
-- These are the database-level safety net behind the service layer's validation.
-- Limits keep price * tickets (max 10^14) inside JavaScript's safe-integer range (~9 * 10^15).

-- Users: emails are stored trimmed and lower-case, so uniqueness is effectively case-insensitive.
ALTER TABLE "users"
  ADD CONSTRAINT "users_email_normalised_check"
  CHECK ("email" = lower(btrim("email")));

-- Events
-- Codes are stored trimmed and upper-case, so "abc-1" and "ABC-1" cannot coexist.
ALTER TABLE "events"
  ADD CONSTRAINT "events_code_normalised_check"
  CHECK ("code" <> '' AND "code" = upper(btrim("code")));

-- Ticket price: 0 to Rs 10,00,000, in paise.
ALTER TABLE "events"
  ADD CONSTRAINT "events_price_range_check"
  CHECK ("price_in_paise" BETWEEN 0 AND 100000000);

ALTER TABLE "events"
  ADD CONSTRAINT "events_capacity_range_check"
  CHECK ("total_capacity" BETWEEN 1 AND 1000000);

-- Never oversell, and never report more free seats than the event holds.
ALTER TABLE "events"
  ADD CONSTRAINT "events_seats_within_capacity_check"
  CHECK ("seats_available" BETWEEN 0 AND "total_capacity");

-- Bookings
ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_tickets_range_check"
  CHECK ("tickets" BETWEEN 1 AND 1000000);

ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_unit_price_range_check"
  CHECK ("price_per_ticket_in_paise" BETWEEN 0 AND 100000000);

-- The stored total must always equal the price snapshot times the ticket count.
ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_total_matches_unit_price_check"
  CHECK ("total_price_in_paise" = "price_per_ticket_in_paise"::bigint * "tickets"::bigint);

-- A booking has a cancellation time if and only if it is cancelled.
ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_cancelled_at_matches_status_check"
  CHECK (("status" = 'CANCELLED') = ("cancelled_at" IS NOT NULL));

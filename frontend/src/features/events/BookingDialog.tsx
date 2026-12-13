import { useState } from 'react';
import { Link } from 'react-router';
import type { Event } from '../../api/types';
import { useAuth } from '../../auth/auth-context';
import { Modal } from '../../components/Modal';
import { ErrorNotice } from '../../components/states';
import { formatDateTime, formatPrice, hasStarted } from '../../lib/format';

interface BookingDialogProps {
  event: Event;
  onClose: () => void;
  /** Seats have changed, or the server says our picture of them is out of date. */
  onChanged: () => void;
}

export function BookingDialog({ event, onClose, onChanged }: BookingDialogProps) {
  const { request } = useAuth();
  const [wanted, setWanted] = useState(1);
  const [booked, setBooked] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  // Never more than are left, even if that number drops while the dialog is open
  const tickets = Math.max(1, Math.min(wanted, event.seatsAvailable));
  const unavailable = event.seatsAvailable === 0 || hasStarted(event.startsAt);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await request(`/events/${event.id}/book`, { method: 'POST', body: { tickets } });
      setBooked(tickets);
    } catch (failure) {
      setError(failure);
    }
    setBusy(false);
    onChanged();
  }

  return (
    <Modal title="Book tickets" eyebrow="Reserve your seats" onClose={onClose}>
      <div>
        <p className="font-display text-2xl font-semibold">{event.name}</p>
        <p className="text-muted text-sm">
          {event.venue} · {formatDateTime(event.startsAt)}
        </p>
      </div>
      {booked !== null ? (
        <>
          <div role="status" className="notice-success">
            <p className="font-display text-2xl font-semibold">You’re going!</p>
            <p>
              {booked} {booked === 1 ? 'ticket is' : 'tickets are'} confirmed.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/bookings" className="btn-primary">
              View my bookings
            </Link>
            <button type="button" className="btn-outline" onClick={onClose}>
              Keep browsing
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="border-line flex items-center justify-between gap-4 border-y border-dashed py-4">
            <label className="flex flex-col gap-1 text-sm font-bold" htmlFor="tickets">
              Tickets
              <span className="text-muted font-normal">{event.seatsAvailable} seats left</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn-outline size-11 !px-0 text-lg"
                onClick={() => setWanted(tickets - 1)}
                disabled={tickets <= 1}
                aria-label="Fewer tickets"
              >
                −
              </button>
              <input
                id="tickets"
                aria-label="Tickets"
                type="number"
                min={1}
                max={event.seatsAvailable}
                value={tickets}
                onChange={(change) => setWanted(Math.trunc(Number(change.target.value)) || 1)}
                className="field font-code !w-20 text-center !text-lg"
              />
              <button
                type="button"
                className="btn-outline size-11 !px-0 text-lg"
                onClick={() => setWanted(tickets + 1)}
                disabled={tickets >= event.seatsAvailable}
                aria-label="More tickets"
              >
                +
              </button>
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-muted text-sm">
              {tickets} × {formatPrice(event.priceInPaise)}
            </span>
            <span
              key={tickets}
              data-testid="total"
              className="font-code animate-rise text-3xl font-semibold tabular-nums"
            >
              {formatPrice(tickets * event.priceInPaise)}
            </span>
          </div>
          {!!error && <ErrorNotice error={error} />}
          <button
            type="button"
            className="btn-primary"
            disabled={busy || unavailable}
            onClick={() => void confirm()}
          >
            {busy ? 'Booking…' : 'Confirm booking'}
          </button>
        </>
      )}
    </Modal>
  );
}

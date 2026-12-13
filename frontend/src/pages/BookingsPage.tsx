import { useCallback, useId, useState } from 'react';
import { Link } from 'react-router';
import type { Booking } from '../api/types';
import { useAuth } from '../auth/auth-context';
import { CONTAINER } from '../components/layout-classes';
import { PageHero } from '../components/PageHero';
import { Photo } from '../components/Photo';
import { EmptyState, ErrorNotice, LoadFailed, Skeletons } from '../components/states';
import { formatDateTime, formatPrice, hasStarted } from '../lib/format';
import { eventPhoto } from '../lib/photos';
import { useResource } from '../lib/useResource';

function BookingTicket({ booking, onCancelled }: { booking: Booking; onCancelled: () => void }) {
  const { request } = useAuth();
  const titleId = useId();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const cancelled = booking.status === 'CANCELLED';
  const cancellable = !cancelled && !hasStarted(booking.event.startsAt);

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      await request(`/bookings/${booking.id}/cancel`, { method: 'POST' });
      onCancelled();
    } catch (failure) {
      setError(failure);
    }
    setBusy(false);
    setAsking(false);
  }

  return (
    <article
      aria-labelledby={titleId}
      className={`group card animate-rise flex flex-col overflow-hidden sm:flex-row ${cancelled ? '' : 'card-hover'}`}
    >
      <Photo
        src={eventPhoto(booking.event, 500)}
        className={`h-44 *:transition-transform *:duration-700 group-hover:*:scale-105 sm:h-auto sm:w-60 sm:shrink-0 ${cancelled ? 'opacity-50 grayscale' : ''}`}
      />
      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 id={titleId} className="text-[28px] leading-[34px]">
            {booking.event.name}
          </h2>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              cancelled ? 'bg-line text-muted' : 'bg-violet-soft text-violet-dark'
            }`}
          >
            {cancelled ? 'Cancelled' : 'Confirmed'}
          </span>
        </div>
        <p className="font-code text-violet-dark text-xs uppercase tabular-nums">
          {formatDateTime(booking.event.startsAt)}
        </p>
        <p className="text-muted text-[15px]">{booking.event.venue}</p>
        <p className="text-muted mt-auto text-xs">Booked on {formatDateTime(booking.bookedAt)}</p>
        {!!error && <ErrorNotice error={error} />}
      </div>
      <div className="border-line bg-paper/60 flex flex-col justify-center gap-3 border-t-2 border-dashed p-6 sm:w-56 sm:border-t-0 sm:border-l-2">
        <div>
          <p className="text-muted font-code text-xs uppercase">
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </p>
          <p className="font-code text-2xl font-semibold tabular-nums">
            {formatPrice(booking.totalPriceInPaise)}
          </p>
        </div>
        {cancellable && !asking && (
          <button type="button" className="btn-outline" onClick={() => setAsking(true)}>
            Cancel booking
          </button>
        )}
        {cancellable && asking && (
          <div className="animate-rise flex flex-col gap-2">
            <p className="text-sm font-medium">Release these seats?</p>
            <button
              type="button"
              className="btn-danger"
              disabled={busy}
              onClick={() => void cancel()}
            >
              Yes, cancel
            </button>
            <button type="button" className="btn-outline" onClick={() => setAsking(false)}>
              Keep tickets
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export function BookingsPage() {
  const { request } = useAuth();
  const [cancelledOne, setCancelledOne] = useState(false);
  const load = useCallback(
    async () => (await request<{ bookings: Booking[] }>('/bookings/me')).bookings,
    [request],
  );
  const { data: bookings, error, loading, reload } = useResource(load);

  return (
    <>
      <PageHero
        eyebrow="Your tickets"
        title="My bookings"
        description="Every seat you’ve reserved, with its date, venue and total."
      />
      <div className={`${CONTAINER} -mt-12 pb-24`}>
        <div className="relative mx-auto flex max-w-4xl flex-col gap-5">
          {cancelledOne && (
            <p role="status" className="notice-success">
              Booking cancelled
            </p>
          )}
          {loading ? (
            <Skeletons label="Loading your bookings" count={3} />
          ) : error ? (
            <LoadFailed error={error} onRetry={reload} />
          ) : bookings?.length === 0 ? (
            <EmptyState title="No bookings yet">
              <p>Your tickets will appear here.</p>
              <Link to="/events" className="btn-primary">
                Explore events
              </Link>
            </EmptyState>
          ) : (
            <div className="flex flex-col gap-5">
              {bookings?.map((booking) => (
                <BookingTicket
                  key={booking.id}
                  booking={booking}
                  onCancelled={() => {
                    setCancelledOne(true);
                    reload();
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

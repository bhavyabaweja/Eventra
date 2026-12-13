import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { Event } from '../api/types';
import { useAuth } from '../auth/auth-context';
import { Photo } from '../components/Photo';
import { EmptyState, LoadFailed, Skeletons } from '../components/states';
import { BookingDialog } from '../features/events/BookingDialog';
import { EventCard } from '../features/events/EventCard';
import { EventFilters } from '../features/events/EventFilters';
import { eventsPath } from '../features/events/query';
import { HERO_PHOTO, photoUrl } from '../lib/photos';
import { useResource } from '../lib/useResource';

export function EventsPage() {
  const { request } = useAuth();
  const [filters, setFilters] = useSearchParams();
  const [bookingId, setBookingId] = useState<string | null>(null);

  const path = eventsPath(filters);
  const load = useCallback(
    async () => (await request<{ events: Event[] }>(path)).events,
    [request, path],
  );
  const { data: events, error, loading, reload } = useResource(load);
  const booking = events?.find((event) => event.id === bookingId);
  const filtered = filters.size > 0;

  return (
    <>
      <section className="bg-ink relative overflow-hidden text-white">
        <Photo src={photoUrl(HERO_PHOTO, 1600)} className="absolute inset-0 opacity-50" />
        <div className="from-ink via-ink/80 absolute inset-0 bg-gradient-to-r to-transparent" />
        <div className="relative mx-auto max-w-6xl px-4 pt-16 pb-24 sm:px-6 sm:pt-24 sm:pb-32">
          <p className="eyebrow !text-lilac">Discover what’s on</p>
          <h1 className="mt-4 max-w-2xl text-5xl leading-[1.02] font-extrabold sm:text-7xl">
            Find your next night out.
          </h1>
          <p className="mt-5 max-w-md text-lg text-white/75">
            Live music, big ideas, match days and opening nights. Pick your seats in seconds.
          </p>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 pb-20 sm:px-6">
        <div className="relative -mt-12">
          <EventFilters values={filters} onSearch={setFilters} />
        </div>

        <section aria-labelledby="upcoming" className="flex flex-col gap-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="upcoming" className="text-3xl font-bold">
              {filtered ? 'Search results' : 'Upcoming events'}
            </h2>
            {events && (
              <p className="text-muted text-sm">
                {events.length} {events.length === 1 ? 'event' : 'events'}
              </p>
            )}
          </div>
          {loading ? (
            <Skeletons label="Loading events" />
          ) : error ? (
            <LoadFailed error={error} onRetry={reload} />
          ) : events?.length === 0 ? (
            <EmptyState title={filtered ? 'No events match your search' : 'No upcoming events yet'}>
              <p>{filtered ? 'Try widening the dates or price.' : 'Check back soon.'}</p>
            </EmptyState>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events?.map((event) => (
                <EventCard key={event.id} event={event} onBook={() => setBookingId(event.id)} />
              ))}
            </div>
          )}
        </section>
      </div>

      {booking && (
        <BookingDialog event={booking} onClose={() => setBookingId(null)} onChanged={reload} />
      )}
    </>
  );
}

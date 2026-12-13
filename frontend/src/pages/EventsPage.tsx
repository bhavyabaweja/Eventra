import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { Event } from '../api/types';
import { useAuth } from '../auth/auth-context';
import heroImage from '../assets/landing/hero-concert.jpg';
import { CONTAINER } from '../components/layout-classes';
import { PageHero } from '../components/PageHero';
import { EmptyState, LoadFailed, Skeletons } from '../components/states';
import { BookingDialog } from '../features/events/BookingDialog';
import { EventCard } from '../features/events/EventCard';
import { EventFilters } from '../features/events/EventFilters';
import { eventsPath } from '../features/events/query';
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
      <PageHero
        eyebrow="Discover what’s on"
        title={
          <>
            Find your next <em className="text-lilac font-normal">night out.</em>
          </>
        }
        description="Live music, big ideas, match days and opening nights. Pick your seats in seconds."
        image={heroImage}
      />

      <div className={`${CONTAINER} flex flex-col gap-12 pb-24`}>
        <div className="animate-rise relative -mt-12">
          <EventFilters values={filters} onSearch={setFilters} />
        </div>

        <section aria-labelledby="upcoming" className="flex flex-col gap-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="upcoming" className="text-3xl md:text-[40px]">
              {filtered ? 'Search results' : 'Upcoming events'}
            </h2>
            {events && (
              <p className="text-muted font-code text-xs uppercase">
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
              {events?.map((event, index) => (
                <div
                  key={event.id}
                  className="animate-rise flex *:w-full"
                  style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
                >
                  <EventCard event={event} onBook={() => setBookingId(event.id)} />
                </div>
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

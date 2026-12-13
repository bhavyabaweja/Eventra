import { useCallback, useState } from 'react';
import { CATEGORY_LABELS, type Event } from '../api/types';
import { useAuth } from '../auth/auth-context';
import { CONTAINER } from '../components/layout-classes';
import { PageHero } from '../components/PageHero';
import { Photo } from '../components/Photo';
import { EmptyState, LoadFailed, Skeletons } from '../components/states';
import { BoxOfficeSummary } from '../features/admin/BoxOfficeSummary';
import { EventForm } from '../features/admin/EventForm';
import { AddSeats, DeleteEvent } from '../features/admin/SeatsAndDelete';
import { SeatMeter } from '../features/admin/SeatMeter';
import { formatDateTime, formatPrice } from '../lib/format';
import { eventPhoto } from '../lib/photos';
import { useResource } from '../lib/useResource';

type Action = { kind: 'create' } | { kind: 'edit' | 'seats' | 'delete'; event: Event };

export function AdminPage() {
  const { request } = useAuth();
  const load = useCallback(
    async () => (await request<{ events: Event[] }>('/events')).events,
    [request],
  );
  const { data: events, error, loading, reload } = useResource(load);
  const [action, setAction] = useState<Action | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const open = (next: Action) => {
    setSuccess(null);
    setAction(next);
  };
  const dialog = {
    onClose: () => setAction(null),
    onSaved: (message: string) => {
      setAction(null);
      setSuccess(message);
      reload();
    },
  };

  return (
    <>
      <PageHero
        eyebrow="Box office"
        title="Manage events"
        description="Your upcoming line-up at a glance: how it’s selling and what needs attention."
        action={
          <button
            type="button"
            className="btn-primary px-8 py-4"
            onClick={() => open({ kind: 'create' })}
          >
            New event
          </button>
        }
      />
      <div className={`${CONTAINER} relative -mt-14 flex flex-col gap-8 pb-24`}>
        {!!events?.length && <BoxOfficeSummary events={events} />}
        {success && (
          <p role="status" className="notice-success">
            {success}
          </p>
        )}

        {loading ? (
          <Skeletons label="Loading events" count={3} />
        ) : error ? (
          <LoadFailed error={error} onRetry={reload} />
        ) : events?.length === 0 ? (
          <EmptyState title="No upcoming events yet">
            <p>Create the first one.</p>
          </EmptyState>
        ) : (
          <div className="flex flex-col gap-4">
            {events?.map((event, index) => (
              <article
                key={event.id}
                aria-label={event.name}
                style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
                className="group card card-hover animate-rise grid overflow-hidden md:grid-cols-[13rem_1fr] xl:grid-cols-[13rem_1fr_19rem_auto] xl:items-center"
              >
                <Photo
                  src={eventPhoto(event, 500)}
                  className={`h-40 *:transition-transform *:duration-700 group-hover:*:scale-105 md:row-span-3 md:h-full xl:row-span-1 ${event.seatsAvailable === 0 ? 'grayscale' : ''}`}
                />
                <div className="flex min-w-0 flex-col gap-1 p-5">
                  <p className="font-code text-violet-dark text-xs uppercase tabular-nums">
                    {CATEGORY_LABELS[event.category]} · {formatDateTime(event.startsAt)}
                  </p>
                  <h2 className="text-[26px] leading-8">{event.name}</h2>
                  <p className="text-muted text-[15px]">
                    {event.venue} · <span className="font-code text-xs">{event.code}</span>
                  </p>
                </div>
                <div className="flex flex-col gap-2 px-5 pb-4 xl:pb-0">
                  <p className="text-sm">
                    <span className="font-code font-semibold">
                      {formatPrice(event.priceInPaise)}
                    </span>{' '}
                    · {event.seatsAvailable} of {event.totalCapacity} seats available
                  </p>
                  <SeatMeter event={event} />
                </div>
                <div className="flex flex-wrap gap-2 px-5 pb-5 xl:py-5">
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => open({ kind: 'edit', event })}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => open({ kind: 'seats', event })}
                  >
                    Add seats
                  </button>
                  <button
                    type="button"
                    className="btn-outline !text-red-700 hover:!border-red-700"
                    onClick={() => open({ kind: 'delete', event })}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {action?.kind === 'create' && <EventForm {...dialog} />}
      {action?.kind === 'edit' && <EventForm event={action.event} {...dialog} />}
      {action?.kind === 'seats' && <AddSeats event={action.event} {...dialog} />}
      {action?.kind === 'delete' && <DeleteEvent event={action.event} {...dialog} />}
    </>
  );
}

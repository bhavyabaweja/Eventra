import { useCallback, useState } from 'react';
import type { Event } from '../api/types';
import { useAuth } from '../auth/auth-context';
import { PageHeading } from '../components/Layout';
import { Photo } from '../components/Photo';
import { EmptyState, LoadFailed, Skeletons } from '../components/states';
import { EventForm } from '../features/admin/EventForm';
import { AddSeats, DeleteEvent } from '../features/admin/SeatsAndDelete';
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
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeading eyebrow="Box office" title="Manage events" />
        <button type="button" className="btn-primary" onClick={() => open({ kind: 'create' })}>
          New event
        </button>
      </div>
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
        <div className="flex flex-col gap-3">
          {events?.map((event) => (
            <article
              key={event.id}
              aria-label={event.name}
              className="border-line flex flex-col gap-4 rounded-3xl border bg-white p-3 md:flex-row md:items-center"
            >
              <Photo
                src={eventPhoto(event, 300)}
                className="h-32 shrink-0 rounded-2xl md:size-24"
              />
              <div className="min-w-0 flex-1 px-1">
                <h2 className="truncate text-xl font-bold">{event.name}</h2>
                <p className="text-muted text-sm">
                  {event.code} · {event.venue} · {formatDateTime(event.startsAt)}
                </p>
                <p className="mt-1 text-sm font-medium">
                  {formatPrice(event.priceInPaise)} · {event.seatsAvailable} of{' '}
                  {event.totalCapacity} seats available
                </p>
              </div>
              <div className="flex flex-wrap gap-2 px-1 pb-1 md:pr-3 md:pb-0">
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
                  className="btn-outline !text-red-700"
                  onClick={() => open({ kind: 'delete', event })}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {action?.kind === 'create' && <EventForm {...dialog} />}
      {action?.kind === 'edit' && <EventForm event={action.event} {...dialog} />}
      {action?.kind === 'seats' && <AddSeats event={action.event} {...dialog} />}
      {action?.kind === 'delete' && <DeleteEvent event={action.event} {...dialog} />}
    </div>
  );
}

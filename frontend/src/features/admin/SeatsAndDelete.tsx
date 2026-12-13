import { useState, type FormEvent } from 'react';
import type { Event } from '../../api/types';
import { useAuth } from '../../auth/auth-context';
import { Modal } from '../../components/Modal';
import { ErrorNotice } from '../../components/states';

interface ActionProps {
  event: Event;
  onClose: () => void;
  onSaved: (message: string) => void;
}

/** Runs one admin request, keeping the dialog open with the reason if the server refuses. */
function useAction(onSaved: (message: string) => void) {
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onSaved(message);
    } catch (failure) {
      setError(failure);
      setBusy(false);
    }
  }

  return { error, busy, run };
}

export function AddSeats({ event, onClose, onSaved }: ActionProps) {
  const { request } = useAuth();
  const { error, busy, run } = useAction(onSaved);

  function submit(submitted: FormEvent<HTMLFormElement>) {
    submitted.preventDefault();
    const seats = Number(new FormData(submitted.currentTarget).get('seats'));
    void run(
      () => request(`/events/${event.id}/add-seats`, { method: 'POST', body: { seats } }),
      'Seats added',
    );
  }

  return (
    <Modal title="Add seats" eyebrow="Box office" onClose={onClose}>
      <p className="text-muted">
        {event.name} has {event.seatsAvailable} of {event.totalCapacity} seats available.
      </p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="label">
          Seats to add
          <input name="seats" type="number" min="1" max="1000000" className="field" required />
        </label>
        {!!error && <ErrorNotice error={error} />}
        <button type="submit" className="btn-primary" disabled={busy}>
          Add seats
        </button>
      </form>
    </Modal>
  );
}

export function DeleteEvent({ event, onClose, onSaved }: ActionProps) {
  const { request } = useAuth();
  const { error, busy, run } = useAction(onSaved);

  return (
    <Modal title="Delete event" eyebrow="Box office" onClose={onClose}>
      <p>
        Permanently delete <strong>{event.name}</strong>? This cannot be undone.
      </p>
      {!!error && <ErrorNotice error={error} />}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-danger"
          disabled={busy}
          onClick={() =>
            void run(() => request(`/events/${event.id}`, { method: 'DELETE' }), 'Event deleted')
          }
        >
          Delete event
        </button>
        <button type="button" className="btn-outline" onClick={onClose}>
          Keep it
        </button>
      </div>
    </Modal>
  );
}

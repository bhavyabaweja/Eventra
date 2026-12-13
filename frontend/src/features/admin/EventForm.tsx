import { useState, type FormEvent } from 'react';
import { CATEGORIES, CATEGORY_LABELS, type Event } from '../../api/types';
import { useAuth } from '../../auth/auth-context';
import { Modal } from '../../components/Modal';
import { ErrorNotice } from '../../components/states';
import { rupeesToPaise, toLocalInput } from '../../lib/format';

interface EventFormProps {
  /** The event being edited; absent when creating. */
  event?: Event;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function EventForm({ event, onClose, onSaved }: EventFormProps) {
  const { request } = useAuth();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const originalStart = event ? toLocalInput(event.startsAt) : '';

  async function submit(submitted: FormEvent<HTMLFormElement>) {
    submitted.preventDefault();
    const form = new FormData(submitted.currentTarget);
    const value = (name: string) => form.get(name) as string;
    const start = value('startsAt');
    const body = {
      code: value('code'),
      name: value('name'),
      venue: value('venue'),
      category: value('category'),
      // The input drops seconds. Sending the original when untouched means an edit to some
      // other field is never mistaken for a change of date.
      startsAt: event && start === originalStart ? event.startsAt : new Date(start).toISOString(),
      priceInPaise: rupeesToPaise(value('price')),
      ...(!event && { totalCapacity: Number(value('totalCapacity')) }),
    };
    setBusy(true);
    setError(null);
    try {
      await request(event ? `/events/${event.id}` : '/events', {
        method: event ? 'PUT' : 'POST',
        body,
      });
      onSaved(event ? 'Event updated' : 'Event created');
    } catch (failure) {
      setError(failure);
      setBusy(false);
    }
  }

  return (
    <Modal title={event ? 'Edit event' : 'New event'} eyebrow="Box office" onClose={onClose}>
      <form onSubmit={(submitted) => void submit(submitted)} className="grid grid-cols-2 gap-4">
        <label className="label col-span-2 sm:col-span-1">
          Event code
          <input name="code" className="field" required maxLength={50} defaultValue={event?.code} />
        </label>
        <label className="label col-span-2 sm:col-span-1">
          Category
          <select name="category" className="field" defaultValue={event?.category ?? 'CONCERT'}>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </label>
        <label className="label col-span-2">
          Name
          <input
            name="name"
            className="field"
            required
            maxLength={200}
            defaultValue={event?.name}
          />
        </label>
        <label className="label col-span-2">
          Venue
          <input
            name="venue"
            className="field"
            required
            maxLength={200}
            defaultValue={event?.venue}
          />
        </label>
        <label className="label col-span-2">
          Date and time
          <input
            name="startsAt"
            type="datetime-local"
            className="field"
            required
            defaultValue={originalStart}
          />
        </label>
        <label className="label">
          Ticket price (₹)
          <input
            name="price"
            type="number"
            min="0"
            max="1000000"
            step="0.01"
            className="field"
            required
            defaultValue={event && event.priceInPaise / 100}
          />
        </label>
        {!event && (
          <label className="label">
            Total seats
            <input
              name="totalCapacity"
              type="number"
              min="1"
              max="1000000"
              className="field"
              required
            />
          </label>
        )}
        <div className="col-span-2 flex flex-col gap-3">
          {!!error && <ErrorNotice error={error} />}
          <button type="submit" className="btn-primary" disabled={busy}>
            Save event
          </button>
        </div>
      </form>
    </Modal>
  );
}

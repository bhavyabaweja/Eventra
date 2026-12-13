import { useId } from 'react';
import { CATEGORY_LABELS, type Event } from '../../api/types';
import { Photo } from '../../components/Photo';
import { dayAndMonth, formatDateTime, formatPrice, hasStarted } from '../../lib/format';
import { eventPhoto } from '../../lib/photos';

export function EventCard({ event, onBook }: { event: Event; onBook: () => void }) {
  const titleId = useId();
  const { day, month } = dayAndMonth(event.startsAt);
  const started = hasStarted(event.startsAt);
  const soldOut = event.seatsAvailable === 0;
  const scarce = !soldOut && event.seatsAvailable <= 10;

  return (
    <article
      aria-labelledby={titleId}
      className="group border-line flex flex-col overflow-hidden rounded-3xl border bg-white transition-shadow hover:shadow-xl hover:shadow-black/10"
    >
      <div className="relative">
        <Photo src={eventPhoto(event)} className={`aspect-[4/3] ${soldOut ? 'grayscale' : ''}`} />
        <p className="bg-paper absolute top-3 left-3 flex w-14 flex-col items-center rounded-2xl py-2 leading-none">
          <span className="font-display text-2xl font-extrabold">{day}</span>
          <span className="text-muted mt-1 text-xs font-semibold uppercase">{month}</span>
        </p>
        <p className="bg-ink/80 absolute right-3 bottom-3 rounded-full px-3 py-1 text-xs font-semibold text-white backdrop-blur">
          {CATEGORY_LABELS[event.category]}
        </p>
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-col gap-1">
          <h3 id={titleId} className="text-xl leading-tight font-bold">
            {event.name}
          </h3>
          <p className="text-muted text-sm">{event.venue}</p>
          <p className="text-muted text-sm">{formatDateTime(event.startsAt)}</p>
        </div>
        <div className="border-line mt-auto flex items-end justify-between gap-3 border-t border-dashed pt-4">
          <div>
            <p className="font-display text-xl font-bold">
              {event.priceInPaise === 0 ? 'Free' : formatPrice(event.priceInPaise)}
            </p>
            <p className={`text-xs font-medium ${scarce ? 'text-red-700' : 'text-muted'}`}>
              {soldOut ? 'No seats left' : `${event.seatsAvailable} seats left`}
            </p>
          </div>
          <button
            type="button"
            className="btn-primary"
            disabled={soldOut || started}
            onClick={onBook}
          >
            {started ? 'Started' : soldOut ? 'Sold out' : 'Book tickets'}
          </button>
        </div>
      </div>
    </article>
  );
}

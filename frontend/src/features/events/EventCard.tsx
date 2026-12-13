import { useId } from 'react';
import { CATEGORY_LABELS, type Event } from '../../api/types';
import { Photo } from '../../components/Photo';
import { formatDateTime, formatPrice, hasStarted } from '../../lib/format';
import { eventPhoto } from '../../lib/photos';

export function EventCard({ event, onBook }: { event: Event; onBook: () => void }) {
  const titleId = useId();
  const started = hasStarted(event.startsAt);
  const soldOut = event.seatsAvailable === 0;
  const scarce = !soldOut && event.seatsAvailable <= 10;

  return (
    <article
      aria-labelledby={titleId}
      className="group card card-hover flex flex-col overflow-hidden"
    >
      <div className="relative overflow-hidden">
        <Photo
          src={eventPhoto(event)}
          className={`aspect-[16/10] *:transition-transform *:duration-700 group-hover:*:scale-105 ${soldOut ? 'grayscale' : ''}`}
        />
        <p className="border-ink-line bg-ink/80 font-code text-paper absolute top-4 left-4 rounded-full border px-4 py-1 text-xs uppercase backdrop-blur-md">
          {CATEGORY_LABELS[event.category]}
        </p>
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex flex-col gap-1 p-6 pb-4">
          <p className="font-code text-violet-dark text-xs uppercase tabular-nums">
            {formatDateTime(event.startsAt)}
          </p>
          <h3 id={titleId} className="text-[26px] leading-8">
            {event.name}
          </h3>
          <p className="text-muted text-[15px]">{event.venue}</p>
        </div>
        <div className="border-line mt-auto flex items-center justify-between gap-3 border-t px-6 pt-4 pb-6">
          <div>
            <p className="font-code text-xl font-semibold tabular-nums">
              {event.priceInPaise === 0 ? 'Free' : formatPrice(event.priceInPaise)}
            </p>
            <p
              className={`text-xs font-medium ${scarce ? 'font-bold text-red-700' : 'text-muted'}`}
            >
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

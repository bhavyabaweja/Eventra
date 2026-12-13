import type { Event } from '../../api/types';

/** How much of an event's capacity has gone. The exact counts are written beside it. */
export function SeatMeter({ event }: { event: Event }) {
  const taken = event.totalCapacity - event.seatsAvailable;
  const share = taken / event.totalCapacity;
  const percent = Math.round(share * 100);

  return (
    <div className="flex items-center gap-3">
      <div
        role="meter"
        aria-label={`${event.name}: seats taken`}
        aria-valuemin={0}
        aria-valuemax={event.totalCapacity}
        aria-valuenow={taken}
        aria-valuetext={`${taken} of ${event.totalCapacity} seats taken`}
        className="bg-violet-soft h-2 flex-1 overflow-hidden rounded-full"
      >
        <div
          className="bg-violet h-full rounded-full transition-[width] duration-700"
          style={{ width: `${share * 100}%` }}
        />
      </div>
      <span className="text-muted font-code w-20 text-right text-xs">
        {event.seatsAvailable === 0 ? 'Sold out' : `${percent}% sold`}
      </span>
    </div>
  );
}

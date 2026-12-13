import type { Event } from '../../api/types';

const count = new Intl.NumberFormat('en-IN');

/** Totals for the events on screen. The API lists upcoming events only, so these do too. */
export function BoxOfficeSummary({ events }: { events: Event[] }) {
  const sum = (value: (event: Event) => number) =>
    events.reduce((total, event) => total + value(event), 0);

  const figures = [
    { label: 'Events listed', value: events.length },
    { label: 'Seats available', value: sum((event) => event.seatsAvailable) },
    { label: 'Seats taken', value: sum((event) => event.totalCapacity - event.seatsAvailable) },
    { label: 'Sold out', value: events.filter((event) => event.seatsAvailable === 0).length },
  ];

  return (
    <section aria-label="Box office summary">
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {figures.map(({ label, value }, index) => (
          <div
            key={label}
            style={{ animationDelay: `${index * 70}ms` }}
            className="card animate-rise shadow-ink/10 flex flex-col gap-1 p-5 shadow-xl"
          >
            <dt className="text-muted font-code text-xs uppercase">{label}</dt>
            <dd className="font-display text-4xl font-semibold">{count.format(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

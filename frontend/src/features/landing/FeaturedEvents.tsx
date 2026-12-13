import { Link } from 'react-router';
import concert from '../../assets/landing/featured-concert.jpg';
import football from '../../assets/landing/featured-football.jpg';
import summit from '../../assets/landing/featured-summit.jpg';
import theatre from '../../assets/landing/featured-theatre.jpg';
import { Icon } from '../../components/icons';
import { CONTAINER } from '../../components/layout-classes';
import { Cta, Kicker, Reveal } from './ui';

/** Illustrative only: these are not records in the database. */
const FEATURED = [
  {
    title: 'Silhouettes: An Acoustic Evening',
    tag: 'Concert · Mumbai',
    when: '18 Jan 2027 · 19:30 IST',
    venue: 'Jio World Garden, Bandra Kurla Complex, Mumbai',
    priceLabel: 'Starting from',
    price: '₹2,499',
    action: 'Reserve Seats',
    lead: true,
    span: 'md:col-span-7',
    image: concert,
    alt: 'Open-air concert with a crowd under strings of lights',
  },
  {
    title: 'India Design & Tech Summit',
    tag: 'Conference · Bengaluru',
    when: '06 Feb 2027 · 09:00 IST',
    venue: 'Bangalore International Centre, Domlur',
    priceLabel: 'Day pass',
    price: '₹4,999',
    action: 'Reserve Pass',
    lead: false,
    span: 'md:col-span-5',
    image: summit,
    alt: 'Speaker presenting to a conference audience',
  },
  {
    title: 'Harbour City vs Garden City',
    tag: 'Sports · Mumbai',
    when: '14 Feb 2027 · 20:00 IST',
    venue: 'Mumbai Football Arena, Andheri West',
    priceLabel: 'Stand seating',
    price: '₹899',
    action: 'Reserve Seats',
    lead: false,
    span: 'md:col-span-5',
    image: football,
    alt: 'Football match under floodlights',
  },
  {
    title: 'The Last Monsoon: An Evening Play',
    tag: 'Theatre · Mumbai',
    when: '22 Feb 2027 · 19:00 IST',
    venue: 'Prithvi Theatre, Juhu, Mumbai',
    priceLabel: 'Gallery & stalls',
    price: '₹1,200',
    action: 'Reserve Seats',
    lead: true,
    span: 'md:col-span-7',
    image: theatre,
    alt: 'Two actors on a warmly lit stage',
  },
];

function FeatureCard({ event }: { event: (typeof FEATURED)[number] }) {
  return (
    <article className="group border-line hover:border-violet-dark flex h-full flex-col overflow-hidden rounded-lg border bg-white transition duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:shadow-ink/10 motion-reduce:transform-none">
      <div
        className={`relative overflow-hidden ${event.lead ? 'aspect-[16/10]' : 'aspect-[16/10] md:aspect-[4/3]'}`}
      >
        <img
          src={event.image}
          alt={event.alt}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <p className="border-ink-line bg-ink/80 font-code text-paper absolute top-4 left-4 rounded-full border px-4 py-1 text-xs uppercase backdrop-blur-md">
          {event.tag}
        </p>
      </div>
      <div className="flex flex-col gap-1 p-6 pb-4">
        <p className="font-code text-violet-dark text-xs uppercase tabular-nums">{event.when}</p>
        <h3
          className={
            event.lead
              ? 'text-[26px] leading-8 md:text-4xl md:leading-[42px]'
              : 'text-[28px] leading-[34px]'
          }
        >
          {event.title}
        </h3>
        <p className="text-muted text-[15px]">{event.venue}</p>
      </div>
      <div className="border-line mt-auto flex items-center justify-between gap-3 border-t px-6 pt-4 pb-6">
        <div className="font-code">
          <p className="text-muted text-xs">{event.priceLabel}</p>
          <p className="text-xl font-semibold tabular-nums">{event.price}</p>
        </div>
        <Cta to="/events" variant={event.lead ? 'solid' : 'outline'} arrow={event.lead}>
          {event.action}
        </Cta>
      </div>
    </article>
  );
}

export function FeaturedEvents() {
  return (
    <section
      id="featured"
      aria-label="Featured experiences"
      className="border-line scroll-mt-20 border-b py-16 md:py-24"
    >
      <div className={CONTAINER}>
        <Reveal className="mb-12 grid items-end gap-6 md:mb-16 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Kicker>Featured Experiences</Kicker>
            <h2 className="text-3xl leading-[1.12] text-balance md:text-[52px]">
              This season’s most sought-after rooms, stages, and stadiums.
            </h2>
          </div>
          <div className="flex flex-col items-start gap-4 lg:col-span-5 lg:items-end">
            <p className="text-muted max-w-md text-[15px] text-pretty lg:text-right">
              Illustrative highlights of the season. Sign in to see what you can book right now,
              with live seat counts and INR pricing.
            </p>
            <Link
              to="/events"
              className="group text-violet-dark inline-flex items-center gap-1 text-sm font-bold underline-offset-4 hover:underline"
            >
              See all events
              <Icon
                name="arrow"
                className="size-4 transition-transform group-hover:translate-x-1"
              />
            </Link>
          </div>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-12">
          {FEATURED.map((event, index) => (
            <Reveal key={event.title} delay={(index % 2) * 100} className={event.span}>
              <FeatureCard event={event} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

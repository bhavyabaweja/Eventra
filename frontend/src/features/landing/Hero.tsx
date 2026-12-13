import { useEffect, useRef } from 'react';
import heroConcert from '../../assets/landing/hero-concert.jpg';
import heroPerformer from '../../assets/landing/hero-performer.jpg';
import { CONTAINER } from '../../components/layout-classes';
import { Cta } from './ui';

const FACTS = [
  { value: '4 Worlds', label: 'Concert to theatre' },
  { value: 'Live', label: 'Seat counts' },
  { value: '₹ Upfront', label: 'Total before you book' },
];

/** Drifts the two hero images at slightly different speeds while scrolling. */
function useParallax() {
  const main = useRef<HTMLImageElement>(null);
  const inset = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const onScroll = () => {
      const y = Math.min(window.scrollY, 900);
      // The main image is slightly scaled so that moving it never exposes an edge
      if (main.current)
        main.current.style.transform = `translate3d(0, ${y * 0.04}px, 0) scale(1.1)`;
      if (inset.current) inset.current.style.transform = `translate3d(0, ${y * -0.06}px, 0)`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return { mainRef: main, insetRef: inset };
}

const enter = (delay: number) => ({ animationDelay: `${delay}ms` });

export function Hero() {
  const { mainRef, insetRef } = useParallax();

  return (
    <section
      aria-labelledby="hero-title"
      className="on-dark border-ink-line bg-ink from-ink via-ink-1 to-plum/40 text-paper overflow-hidden border-b bg-gradient-to-br"
    >
      <div
        className={`${CONTAINER} grid items-center gap-8 pt-12 pb-16 md:pt-20 md:pb-24 lg:grid-cols-12 lg:gap-12`}
      >
        <div className="flex flex-col items-start gap-6 lg:col-span-7">
          <p
            style={enter(0)}
            className="animate-rise border-ink-line bg-ink-2/70 font-code text-smoke flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs tracking-wider uppercase"
          >
            <span className="bg-lilac size-2 animate-pulse rounded-full" />
            India Live Season 2027
          </p>
          <h1
            id="hero-title"
            style={enter(80)}
            className="animate-rise text-4xl leading-[1.1] text-balance sm:text-5xl md:text-7xl md:leading-[1.06]"
          >
            Discover experiences. <em className="text-lilac font-normal">Make memories.</em>
          </h1>
          <p
            style={enter(160)}
            className="animate-rise text-smoke max-w-prose text-lg leading-7 text-pretty"
          >
            From arena concerts in Mumbai and design summits in Bengaluru to floodlit derbies and
            intimate black-box theatre. Find your next live moment and book your seats in a few
            clicks.
          </p>
          <div style={enter(240)} className="animate-rise flex flex-wrap items-center gap-4 pt-2">
            <Cta to="/events" size="large" arrow>
              Explore Events
            </Cta>
            <a
              href="#featured"
              className="border-ink-line hover:border-lilac hover:bg-ink-3 inline-flex items-center rounded-full border px-6 py-4 text-sm font-bold tracking-wide transition duration-200 hover:-translate-y-0.5 motion-reduce:transform-none"
            >
              View Featured Lineup
            </a>
          </div>
          <dl
            style={enter(320)}
            className="animate-rise border-ink-line mt-4 grid w-full max-w-lg grid-cols-3 gap-4 border-t pt-6"
          >
            {FACTS.map(({ value, label }) => (
              <div key={label} className="flex flex-col-reverse justify-end">
                <dt className="font-code text-smoke text-xs leading-4">{label}</dt>
                <dd className="font-display text-2xl font-semibold sm:text-[28px]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div
          style={enter(200)}
          className="animate-rise relative pb-12 md:pr-8 md:pb-16 lg:col-span-5"
        >
          <div className="border-ink-line bg-ink-2 relative aspect-[4/5] overflow-hidden rounded-lg border">
            <img
              ref={mainRef}
              src={heroConcert}
              alt="Outdoor concert at night under warm and violet stage lights"
              className="h-full w-full scale-110 object-cover"
            />
            <div className="from-ink/80 absolute inset-0 bg-gradient-to-t to-transparent" />
          </div>
          <div
            ref={insetRef}
            className="border-ink-line bg-ink-3 absolute -right-2 -bottom-2 hidden aspect-[3/4] w-44 overflow-hidden rounded-lg border shadow-2xl sm:block md:right-0 md:w-52"
          >
            <img
              src={heroPerformer}
              alt="Performer lit by a spotlight on a dark stage"
              className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
            />
          </div>
          <div className="border-ink-line bg-ink/80 absolute right-4 bottom-16 left-4 flex items-center justify-between gap-4 rounded-lg border p-4 backdrop-blur-md sm:right-auto sm:bottom-6 sm:max-w-xs md:bottom-8">
            <div>
              <p className="font-code text-lilac text-xs uppercase">Illustrative · Mumbai</p>
              <p className="font-bold">Echoes at Mahalaxmi</p>
            </div>
            <p className="font-code text-sm tabular-nums">₹1,999</p>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useState } from 'react';
import { Icon, type IconName } from '../../components/icons';
import { CONTAINER } from '../../components/layout-classes';
import { Cta, Kicker, Reveal } from './ui';

const CATEGORIES: { name: string; icon: IconName; summary: string; spotlight: string }[] = [
  {
    name: 'Concerts',
    icon: 'music',
    summary: 'Arena tours, indie acoustic sets, and late-night electronic showcases.',
    spotlight: 'From stadium singalongs to intimate acoustic nights, find your next set.',
  },
  {
    name: 'Conferences',
    icon: 'podium',
    summary: 'Design symposiums, founder summits, and creative leadership forums.',
    spotlight: 'Design, technology and leadership gatherings worth clearing a day for.',
  },
  {
    name: 'Sports',
    icon: 'stadium',
    summary: 'Floodlit football derbies, T20 night fixtures, and championship finals.',
    spotlight: 'Feel the roar: derbies, night fixtures and finals from the stands.',
  },
  {
    name: 'Theatre',
    icon: 'theatre',
    summary: 'Contemporary plays, literary festivals, and intimate comedy specials.',
    spotlight: 'Stories told a few rows away, from new writing to the classics.',
  },
];

export function Categories() {
  const [selected, setSelected] = useState(CATEGORIES[0]!);

  return (
    <section
      id="categories"
      aria-label="Categories"
      className="on-dark border-ink-line bg-ink text-paper scroll-mt-20 border-b py-16 md:py-24"
    >
      <div className={CONTAINER}>
        <Reveal className="mb-12 grid items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Kicker>Curated Categories</Kicker>
            <h2 className="text-3xl leading-[1.12] text-balance md:text-[52px]">
              Four worlds of live culture.
            </h2>
          </div>
          <p className="text-smoke text-[15px] text-pretty lg:col-span-5 lg:text-right">
            Choose a discipline to preview what it brings to the stage.
          </p>
        </Reveal>

        <Reveal className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((category) => {
            const active = category === selected;
            return (
              <button
                key={category.name}
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(category)}
                className={`group hover:border-lilac cursor-pointer rounded-lg border p-6 text-left transition duration-300 ease-out hover:-translate-y-1 motion-reduce:transform-none ${active ? 'border-lilac bg-ink-3' : 'border-ink-line bg-ink-2'}`}
              >
                <Icon
                  name={category.icon}
                  className={`mb-8 size-7 transition duration-300 group-hover:scale-110 ${active ? 'text-lilac' : 'text-smoke group-hover:text-lilac'}`}
                />
                <h3 className="mb-1 text-[28px] leading-[34px]">{category.name}</h3>
                <p className="text-smoke text-[15px]">{category.summary}</p>
              </button>
            );
          })}
        </Reveal>

        <Reveal className="border-ink-line bg-ink-1 flex flex-col items-start justify-between gap-6 rounded-lg border p-6 md:flex-row md:items-center md:p-8">
          {/* Re-keyed so the new text animates in */}
          <div key={selected.name} className="animate-rise" aria-live="polite">
            <Kicker>{selected.name}</Kicker>
            <p className="font-display text-2xl font-semibold md:text-[28px] md:leading-[34px]">
              {selected.spotlight}
            </p>
          </div>
          <Cta to="/events" arrow>
            Explore {selected.name}
          </Cta>
        </Reveal>
      </div>
    </section>
  );
}

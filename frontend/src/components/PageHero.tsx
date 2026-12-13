import type { ReactNode } from 'react';
import { CONTAINER } from './layout-classes';

interface PageHeroProps {
  eyebrow: string;
  title: ReactNode;
  description: string;
  /** A photograph behind the heading. */
  image?: string;
  action?: ReactNode;
}

/** The dark opening band of each signed-in page. Content below it may overlap it. */
export function PageHero({ eyebrow, title, description, image, action }: PageHeroProps) {
  return (
    <section className="on-dark bg-ink from-ink via-ink-1 to-plum/50 text-paper relative overflow-hidden bg-gradient-to-br">
      {image && (
        <>
          <img src={image} alt="" className="absolute inset-0 size-full object-cover opacity-45" />
          <div className="from-ink via-ink/80 absolute inset-0 bg-gradient-to-r to-transparent" />
        </>
      )}
      <div
        className={`${CONTAINER} animate-rise relative flex flex-wrap items-end justify-between gap-6 pt-12 pb-24 md:pt-16 md:pb-28`}
      >
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="text-4xl leading-[1.1] text-balance md:text-6xl">{title}</h1>
          <p className="text-smoke max-w-lg text-lg leading-7 text-pretty">{description}</p>
        </div>
        {action}
      </div>
    </section>
  );
}

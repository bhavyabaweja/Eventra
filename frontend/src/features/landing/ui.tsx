import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from './icons';

/** The width and gutters every section shares. */
export const CONTAINER = 'mx-auto max-w-7xl px-6 md:px-8';

const VARIANTS = {
  solid: 'bg-electric text-white hover:bg-electric-deep hover:shadow-lg hover:shadow-electric/30',
  ghost: 'border border-night-line text-cream hover:border-lavender hover:bg-night-3',
  outline: 'border border-cream-line text-night hover:border-electric hover:text-electric',
};

const SIZES = { small: 'px-6 py-2.5', medium: 'px-6 py-4', large: 'px-8 py-4' };

export function Cta({
  to,
  children,
  variant = 'solid',
  size = 'small',
  arrow = false,
  className = '',
}: {
  to: string;
  children: ReactNode;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  arrow?: boolean;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={`group/cta inline-flex items-center justify-center gap-2 rounded-full text-sm font-bold tracking-wide whitespace-nowrap transition duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    >
      {children}
      {arrow && (
        <Icon
          name="arrow"
          className="size-4 transition-transform duration-200 group-hover/cta:translate-x-1"
        />
      )}
    </Link>
  );
}

export function Kicker({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <p
      className={`font-code mb-2 text-xs font-medium tracking-wider uppercase ${dark ? 'text-lavender' : 'text-electric-deep'}`}
    >
      {children}
    </p>
  );
}

/** Fades its content up the first time it scrolls into view. */
export function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Without IntersectionObserver there is nothing to wait for, so start visible
  const [visible, setVisible] = useState(() => !('IntersectionObserver' in window));

  useEffect(() => {
    if (visible || !ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setVisible(true);
      },
      { threshold: 0.12 },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition duration-700 ease-out motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${visible ? '' : 'translate-y-6 opacity-0'} ${className}`}
    >
      {children}
    </div>
  );
}

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../components/icons';

const VARIANTS = { solid: 'btn-primary', ghost: 'btn-ghost', outline: 'btn-outline' };

const SIZES = { small: '', large: 'px-8 py-4' };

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
    <Link to={to} className={`group/cta ${VARIANTS[variant]} ${SIZES[size]} ${className}`}>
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

export function Kicker({ children }: { children: ReactNode }) {
  return <p className="eyebrow mb-2">{children}</p>;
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

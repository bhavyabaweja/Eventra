import { Link } from 'react-router';
import { Icon } from './icons';

/** The wordmark used on every page. It takes the colour of the text around it. */
export function Logo({ to = '/', className = '' }: { to?: string; className?: string }) {
  return (
    <Link to={to} className={`group inline-flex items-center gap-2 ${className}`}>
      <span className="bg-violet flex size-8 items-center justify-center rounded transition-transform duration-200 group-hover:scale-110">
        <Icon name="brand" className="size-[18px] text-white" />
      </span>
      <span className="font-display text-[28px] leading-none font-semibold">Eventra</span>
    </Link>
  );
}

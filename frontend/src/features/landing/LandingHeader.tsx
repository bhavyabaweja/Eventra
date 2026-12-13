import { useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../components/icons';
import { CONTAINER, HEADER } from '../../components/layout-classes';
import { Logo } from '../../components/Logo';
import { Cta } from './ui';

const SECTIONS = [
  { href: '#featured', label: 'Featured' },
  { href: '#categories', label: 'Categories' },
  { href: '#how-it-works', label: 'How It Works' },
];

const linkClass = 'text-sm font-bold tracking-wide text-smoke transition-colors hover:text-paper';

function AuthActions({ signedIn, className = '' }: { signedIn: boolean; className?: string }) {
  return (
    <div className={`items-center gap-4 ${className}`}>
      {signedIn ? (
        <Cta to="/events" className="flex-1">
          Go to events
        </Cta>
      ) : (
        <>
          <Cta to="/login" variant="ghost" className="flex-1">
            Login
          </Cta>
          <Cta to="/register" className="flex-1">
            Get Started
          </Cta>
        </>
      )}
    </div>
  );
}

export function LandingHeader({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const exploreLink = (
    <Link
      to="/events"
      className="text-lilac hover:text-paper inline-flex items-center gap-1 text-sm font-bold tracking-wide transition-colors"
    >
      Explore Events
      {!signedIn && <Icon name="lock" />}
    </Link>
  );

  return (
    <header className={HEADER}>
      <div className={`${CONTAINER} flex h-20 items-center justify-between gap-4`}>
        <Logo />

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {SECTIONS.map(({ href, label }) => (
            <a key={href} href={href} className={linkClass}>
              {label}
            </a>
          ))}
          {exploreLink}
        </nav>

        <AuthActions signedIn={signedIn} className="hidden md:flex" />

        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="border-ink-line hover:bg-ink-3 flex size-11 cursor-pointer items-center justify-center rounded-full border md:hidden"
        >
          <Icon name={open ? 'close' : 'menu'} className="size-5" />
        </button>
      </div>

      {open && (
        <nav
          aria-label="Mobile"
          className="border-ink-line bg-ink animate-rise flex flex-col gap-4 border-t px-6 py-6 md:hidden"
        >
          {SECTIONS.map(({ href, label }) => (
            <a key={href} href={href} className={linkClass} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
          {exploreLink}
          <AuthActions signedIn={signedIn} className="border-ink-line flex border-t pt-4" />
        </nav>
      )}
    </header>
  );
}

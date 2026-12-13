import { Link } from 'react-router';
import { CONTAINER } from '../../components/layout-classes';
import { Logo } from '../../components/Logo';
import { Cta, Kicker, Reveal } from './ui';

export function ClosingCta({ signedIn }: { signedIn: boolean }) {
  return (
    <section
      aria-label="Join Eventra"
      className="on-dark border-ink-line bg-ink text-paper border-b py-16 md:py-24"
    >
      <Reveal className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 text-center md:px-8">
        <Kicker>Join Eventra</Kicker>
        <h2 className="text-4xl leading-[1.1] text-balance md:text-7xl md:leading-[1.06]">
          Your next unforgettable evening starts with{' '}
          <em className="text-lilac font-normal">one seat.</em>
        </h2>
        <p className="text-smoke max-w-xl text-lg leading-7 text-pretty">
          {signedIn
            ? 'You’re signed in. Browse what’s on and book your seats.'
            : 'Create your free Eventra account to browse the full catalogue and book your seats.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          {signedIn ? (
            <Cta to="/events" size="large" arrow>
              Browse Events
            </Cta>
          ) : (
            <>
              <Cta to="/register" size="large" arrow>
                Get Started Free
              </Cta>
              <Cta to="/login" variant="ghost" size="large">
                Log In to Book
              </Cta>
            </>
          )}
        </div>
      </Reveal>
    </section>
  );
}

const CITIES = ['Mumbai', 'Bengaluru', 'New Delhi'];

const footerLink = 'transition-colors hover:text-lilac';

export function LandingFooter({ signedIn }: { signedIn: boolean }) {
  const platform = [
    { to: '/events', label: 'Browse events' },
    ...(signedIn
      ? [{ to: '/bookings', label: 'My bookings' }]
      : [
          { to: '/login', label: 'Member login' },
          { to: '/register', label: 'Create account' },
        ]),
  ];

  return (
    <footer className="on-dark bg-ink-deep text-paper py-12">
      <div className={CONTAINER}>
        <div className="border-ink-line grid gap-8 border-b pb-10 md:grid-cols-12">
          <div className="flex flex-col gap-2 md:col-span-5">
            <Logo className="self-start" />
            <p className="text-smoke max-w-sm text-[15px] text-balance">
              Discover experiences. Make memories. Live concerts, conferences, sports and theatre
              across India.
            </p>
          </div>
          <div className="flex flex-col gap-2 md:col-span-3">
            <p className="font-code text-smoke text-xs uppercase">Cities</p>
            <ul className="flex flex-col gap-1 text-[15px]">
              {CITIES.map((city) => (
                <li key={city}>
                  <Link to="/events" className={footerLink}>
                    {city}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2 md:col-span-4">
            <p className="font-code text-smoke text-xs uppercase">Platform</p>
            <ul className="flex flex-col gap-1 text-[15px]">
              {platform.map(({ to, label }) => (
                <li key={label}>
                  <Link to={to} className={footerLink}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="font-code text-smoke pt-6 text-xs">
          © 2027 Eventra · A portfolio project. Featured events and imagery are illustrative.
        </p>
      </div>
    </footer>
  );
}

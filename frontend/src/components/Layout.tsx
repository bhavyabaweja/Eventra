import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { CONTAINER, HEADER } from './layout-classes';
import { Logo } from './Logo';
import { SkipLink } from './SkipLink';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `relative py-2 text-sm font-bold tracking-wide whitespace-nowrap transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:bg-lilac after:transition-transform after:duration-300 ${
    isActive ? 'text-paper' : 'text-smoke after:scale-x-0 hover:text-paper hover:after:scale-x-100'
  }`;

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <header className={HEADER}>
        <div
          className={`${CONTAINER} flex flex-wrap items-center justify-between gap-x-6 py-3 md:h-20 md:py-0`}
        >
          <Logo />
          <nav aria-label="Main" className="order-3 flex w-full gap-7 pt-2 md:order-2 md:w-auto">
            <NavLink to="/events" className={navClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navClass}>
              My bookings
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navClass}>
                Admin
              </NavLink>
            )}
          </nav>
          <div className="order-2 flex items-center gap-4 md:order-3">
            <span className="text-smoke hidden text-sm lg:inline">{user?.name}</span>
            <button type="button" onClick={logout} className="btn-ghost">
              Log out
            </button>
          </div>
        </div>
      </header>
      <main id="content" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <footer className="on-dark bg-ink-deep text-smoke py-8">
        <div className={`${CONTAINER} flex flex-wrap items-center justify-between gap-4`}>
          <Logo className="text-paper" />
          <p className="font-code text-xs">
            Event photography from{' '}
            <a
              className="hover:text-lilac underline"
              href="https://unsplash.com"
              target="_blank"
              rel="noreferrer"
            >
              Unsplash
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

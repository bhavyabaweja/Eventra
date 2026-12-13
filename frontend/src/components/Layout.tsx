import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/auth-context';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3 py-2 text-sm font-medium whitespace-nowrap ${
    isActive ? 'bg-white/10 text-white' : 'text-white/70 hover:text-white'
  }`;

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-ink sticky top-0 z-20 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
          <Link to="/" className="font-display text-2xl font-extrabold tracking-tight">
            eventra<span className="text-lilac">.</span>
          </Link>
          <nav aria-label="Main" className="order-3 flex w-full gap-1 sm:order-2 sm:w-auto">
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
          <div className="order-2 flex items-center gap-3 sm:order-3">
            <span className="hidden text-sm text-white/60 md:inline">{user?.name}</span>
            <button
              type="button"
              onClick={logout}
              className="btn border border-white/20 hover:border-white"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-line text-muted border-t px-4 py-8 text-center text-sm">
        Eventra · Photography from{' '}
        <a className="underline" href="https://unsplash.com" target="_blank" rel="noreferrer">
          Unsplash
        </a>
      </footer>
    </div>
  );
}

/** The heading band shared by the pages that sit below the header. */
export function PageHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="text-4xl font-extrabold sm:text-5xl">{title}</h1>
    </div>
  );
}

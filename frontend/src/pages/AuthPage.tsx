import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/auth-context';
import heroImage from '../assets/landing/hero-concert.jpg';
import { Logo } from '../components/Logo';
import { ErrorNotice } from '../components/states';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, notice, login, register } = useAuth();
  const location = useLocation();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const registering = mode === 'register';

  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from ?? '/events'} replace />;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => form.get(name) as string;
    setBusy(true);
    setError(null);
    try {
      if (registering) await register(value('name'), value('email'), value('password'));
      else await login(value('email'), value('password'));
    } catch (failure) {
      setError(failure);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="on-dark bg-ink text-paper relative hidden overflow-hidden lg:block">
        <img
          src={heroImage}
          alt=""
          className="absolute inset-0 size-full object-cover opacity-60"
        />
        <div className="from-ink via-ink/40 relative flex h-full flex-col justify-between bg-gradient-to-t to-ink/60 p-12">
          <Logo className="self-start" />
          <p className="font-display animate-rise text-5xl leading-[1.15] font-semibold">
            Discover experiences. <em className="text-lilac block font-normal">Make memories.</em>
          </p>
        </div>
      </aside>
      <main className="flex items-center justify-center px-6 py-12">
        <div className="animate-rise flex w-full max-w-sm flex-col gap-6">
          <Logo className="self-start lg:hidden" />
          <div className="flex flex-col gap-2">
            <p className="eyebrow">{registering ? 'Join Eventra' : 'Member access'}</p>
            <h1 className="text-5xl leading-[1.1]">
              {registering ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="text-muted">Concerts, conferences, sport and theatre in one place.</p>
          </div>
          {notice && !error && (
            <p role="status" className="notice-error">
              {notice}
            </p>
          )}
          {!!error && <ErrorNotice error={error} />}
          {/* A new key per mode clears the fields when switching between the two forms */}
          <form key={mode} onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
            {registering && (
              <label className="label">
                Name
                <input name="name" className="field" autoComplete="name" required maxLength={100} />
              </label>
            )}
            <label className="label">
              Email
              <input name="email" type="email" className="field" autoComplete="email" required />
            </label>
            <label className="label">
              Password
              <input
                name="password"
                type="password"
                className="field"
                autoComplete={registering ? 'new-password' : 'current-password'}
                minLength={registering ? 8 : undefined}
                required
              />
            </label>
            <button type="submit" className="btn-primary mt-2" disabled={busy}>
              {registering ? 'Create account' : 'Log in'}
            </button>
          </form>
          <p className="text-muted text-sm">
            {registering ? 'Already have an account? ' : 'New to Eventra? '}
            <Link
              to={registering ? '/login' : '/register'}
              className="text-violet-dark font-bold underline underline-offset-4"
            >
              {registering ? 'Log in instead' : 'Create an account'}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

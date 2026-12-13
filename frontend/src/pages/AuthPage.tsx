import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { Photo } from '../components/Photo';
import { ErrorNotice } from '../components/states';
import { AUTH_PHOTO, photoUrl } from '../lib/photos';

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
      <aside className="bg-ink relative hidden text-white lg:block">
        <Photo src={photoUrl(AUTH_PHOTO, 1400)} className="absolute inset-0 opacity-60" />
        <div className="from-ink relative flex h-full flex-col justify-between bg-gradient-to-t to-transparent p-12">
          <p className="font-display text-3xl font-extrabold">
            eventra<span className="text-lilac">.</span>
          </p>
          <p className="font-display max-w-md text-5xl leading-[1.05] font-bold">
            The nights you’ll talk about start here.
          </p>
        </div>
      </aside>
      <main className="flex items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <p className="font-display text-2xl font-extrabold lg:hidden">
            eventra<span className="text-violet">.</span>
          </p>
          <div className="flex flex-col gap-2">
            <h1 className="text-4xl font-extrabold">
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
              className="text-violet font-semibold underline"
            >
              {registering ? 'Log in instead' : 'Create an account'}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

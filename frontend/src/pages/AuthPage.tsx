import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { Icon } from '../components/icons';
import { Logo } from '../components/Logo';
import { ErrorNotice } from '../components/states';
import { AuthBanner, AuthShowcase } from '../features/auth/AuthShowcase';
import { PasswordField } from '../features/auth/PasswordField';

const COPY = {
  login: {
    eyebrow: 'Member access',
    title: 'Welcome back',
    intro: 'Sign in with your Eventra credentials to explore the catalogue and book tickets.',
    submit: 'Sign In',
    prompt: 'New to Eventra?',
    otherPath: '/register',
    otherLabel: 'Create an account',
  },
  register: {
    eyebrow: 'Join Eventra',
    title: 'Create your account',
    intro: 'Set up your Eventra account to explore the catalogue and book tickets.',
    submit: 'Create account',
    prompt: 'Already have an account?',
    otherPath: '/login',
    otherLabel: 'Sign in',
  },
};

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, notice, login, register } = useAuth();
  const location = useLocation();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const registering = mode === 'register';
  const copy = COPY[mode];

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
    <div className="on-dark bg-ink text-paper selection:bg-violet grid min-h-screen scheme-dark selection:text-white lg:grid-cols-12">
      <AuthShowcase />

      <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6 xl:col-span-5">
        <header className="flex items-center justify-between gap-4">
          <Logo className="lg:hidden" />
          <Link
            to="/"
            className="group text-smoke hover:text-paper inline-flex items-center gap-1 text-sm font-bold tracking-wide transition-colors duration-200 lg:ml-auto"
          >
            <Icon
              name="back"
              className="size-4 transition-transform duration-200 group-hover:-translate-x-1"
            />
            Back to Home
          </Link>
        </header>

        <AuthBanner />

        {/* A new key per mode replays the entrance and clears the fields */}
        <main key={mode} className="mx-auto my-auto w-full max-w-md py-8">
          <div className="animate-entrance mb-8 flex flex-col gap-2">
            <p className="eyebrow">{copy.eyebrow}</p>
            <h1 className="text-[26px] leading-8 tracking-[-0.5px] text-balance md:text-4xl md:leading-[42px]">
              {copy.title}
            </h1>
            <p className="text-smoke text-[15px] leading-6 text-pretty">{copy.intro}</p>
          </div>

          <form
            onSubmit={(event) => void submit(event)}
            className="animate-entrance flex flex-col gap-6 [animation-delay:90ms]"
          >
            {registering && (
              <label className="auth-label flex flex-col gap-1">
                Name
                <input
                  name="name"
                  className="auth-field font-normal tracking-normal normal-case"
                  autoComplete="name"
                  placeholder="Ananya Sharma"
                  required
                  maxLength={100}
                />
              </label>
            )}
            <div className="flex flex-col gap-1">
              <label htmlFor="email" className="auth-label">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className="auth-field"
                autoComplete="email"
                placeholder="ananya@example.in"
                required
              />
            </div>
            <PasswordField isNew={registering} />

            {notice && !error && (
              <p role="status" className="notice-error">
                {notice}
              </p>
            )}
            {!!error && <ErrorNotice error={error} />}

            <button
              type="submit"
              disabled={busy}
              className="group bg-violet hover:bg-violet-dark mt-1 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-8 py-4 text-sm leading-5 font-bold tracking-wide text-[#f7edff] transition duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {copy.submit}
              <Icon
                name="arrow"
                className="size-4 transition-transform duration-200 group-hover:translate-x-1"
              />
            </button>
          </form>

          <div className="animate-entrance border-ink-line mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-6 [animation-delay:180ms]">
            <span className="text-smoke text-[15px]">{copy.prompt}</span>
            <Link
              to={copy.otherPath}
              className="text-lilac hover:text-paper text-sm font-bold underline underline-offset-4 transition-colors duration-200"
            >
              {copy.otherLabel}
            </Link>
          </div>
        </main>

        <footer className="text-smoke font-code flex flex-wrap items-center justify-between gap-4 pt-4 text-xs">
          <p>© 2027 Eventra India</p>
          <p>Discover experiences. Make memories.</p>
        </footer>
      </div>
    </div>
  );
}

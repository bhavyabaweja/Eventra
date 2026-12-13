import { useState } from 'react';
import { Icon } from '../../components/icons';

/** A password input whose contents can be revealed to check for typing mistakes. */
export function PasswordField({ isNew }: { isNew: boolean }) {
  const [shown, setShown] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="password" className="auth-label">
        Password
      </label>
      <div className="relative">
        <input
          id="password"
          name="password"
          type={shown ? 'text' : 'password'}
          className="auth-field pr-12"
          autoComplete={isNew ? 'new-password' : 'current-password'}
          placeholder={isNew ? 'At least 8 characters' : 'Enter your password'}
          minLength={isNew ? 8 : undefined}
          required
        />
        <button
          type="button"
          aria-label={shown ? 'Hide password' : 'Show password'}
          aria-pressed={shown}
          onClick={() => setShown(!shown)}
          className="text-smoke hover:text-paper absolute inset-y-0 right-0 inline-flex cursor-pointer items-center rounded-r px-4 transition-colors duration-200"
        >
          <Icon name={shown ? 'eyeOff' : 'eye'} className="size-5" />
        </button>
      </div>
    </div>
  );
}

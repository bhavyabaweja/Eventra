import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { ApiError, apiRequest, type RequestOptions } from '../api/client';
import type { Session } from '../api/types';
import { AuthContext, type Auth } from './auth-context';

// localStorage keeps the user signed in across reloads. A script injected into the page could
// read it; the one-hour token lifetime limits the damage.
const STORAGE_KEY = 'eventra.session';

function storedSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(storedSession);
  const [notice, setNotice] = useState<string | null>(null);
  const [loggedOut, setLoggedOut] = useState(false);

  const end = useCallback((reason: string | null) => {
    localStorage.removeItem(STORAGE_KEY);
    setNotice(reason);
    setSession(null);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const next = await apiRequest<Session>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setNotice(null);
    setLoggedOut(false);
    setSession(next);
  }, []);

  const token = session?.token;
  const request = useCallback(
    async <T,>(path: string, options: Omit<RequestOptions, 'token'> = {}): Promise<T> => {
      try {
        return await apiRequest<T>(path, { ...options, ...(token && { token }) });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          end('Your session has expired. Please log in again.');
        }
        throw error;
      }
    },
    [token, end],
  );

  const auth = useMemo<Auth>(
    () => ({
      user: session?.user ?? null,
      notice,
      loggedOut,
      login,
      register: async (name, email, password) => {
        await apiRequest('/auth/register', { method: 'POST', body: { name, email, password } });
        await login(email, password);
      },
      logout: () => {
        setLoggedOut(true);
        end(null);
      },
      request,
    }),
    [session, notice, loggedOut, login, end, request],
  );

  return <AuthContext value={auth}>{children}</AuthContext>;
}

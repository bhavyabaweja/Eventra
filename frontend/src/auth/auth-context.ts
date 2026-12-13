import { createContext, useContext } from 'react';
import type { RequestOptions } from '../api/client';
import type { User } from '../api/types';

export interface Auth {
  user: User | null;
  /** Why the last session ended, to show on the login page. */
  notice: string | null;
  /** True after choosing to log out, so the next login does not return to that page. */
  loggedOut: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  /** Calls the API as the signed-in user, ending the session if the token is no longer good. */
  request: <T>(path: string, options?: Omit<RequestOptions, 'token'>) => Promise<T>;
}

export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside AuthProvider');
  return auth;
}

import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { App } from '../src/App';

export interface SentRequest {
  method: string;
  path: string;
  search: URLSearchParams;
  body: unknown;
  authorization: string | null;
}

type Reply = [status: number, body?: unknown];
type Handler = Reply | ((request: SentRequest) => Reply | Promise<Reply>);

/**
 * Replaces fetch with a tiny fake of the API, keyed by "METHOD /path". It records every
 * request, and an unexpected one answers 404 so a test cannot pass by accident.
 */
export function fakeApi(routes: Record<string, Handler>) {
  const requests: SentRequest[] = [];
  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const url = new URL(input, 'http://app.test');
    const request: SentRequest = {
      method: init.method ?? 'GET',
      path: url.pathname,
      search: url.searchParams,
      body: typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
      authorization: new Headers(init.headers).get('authorization'),
    };
    requests.push(request);
    const handler = routes[`${request.method} ${request.path}`];
    const [status, body] =
      typeof handler === 'function'
        ? await handler(request)
        : (handler ?? [404, { error: { code: 'ROUTE_NOT_FOUND', message: 'No such endpoint' } }]);
    return new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  });
  return {
    requests,
    sent: (key: string) => requests.filter((r) => `${r.method} ${r.path}` === key),
  };
}

export const apiError = (code: string, message: string, details?: object[]) => ({
  error: { code, message, details },
});

export function signIn(role: 'USER' | 'ADMIN' = 'USER') {
  localStorage.setItem(
    'eventra.session',
    JSON.stringify({
      token: `${role.toLowerCase()}-token`,
      user: { id: 'u1', name: 'Asha Rao', email: 'asha@example.com', role },
    }),
  );
}

export function renderApp(path = '/events') {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return user;
}

export function anEvent(overrides: Record<string, unknown> = {}) {
  return {
    id: 'e1',
    code: 'JAZZ-01',
    name: 'Midnight Jazz',
    venue: 'Blue Hall',
    category: 'CONCERT',
    startsAt: '2035-03-10T13:30:00.000Z',
    priceInPaise: 75_000,
    totalCapacity: 100,
    seatsAvailable: 40,
    ...overrides,
  };
}

export function aBooking(overrides: Record<string, unknown> = {}) {
  return {
    id: 'b1',
    eventId: 'e1',
    tickets: 2,
    pricePerTicketInPaise: 75_000,
    totalPriceInPaise: 150_000,
    status: 'CONFIRMED',
    bookedAt: '2030-01-05T10:00:00.000Z',
    cancelledAt: null,
    event: anEvent(),
    ...overrides,
  };
}

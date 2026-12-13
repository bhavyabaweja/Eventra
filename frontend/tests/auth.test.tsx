import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { apiError, fakeApi, renderApp, signIn } from './support';

const session = {
  token: 'fresh-token',
  user: { id: 'u1', name: 'Asha Rao', email: 'asha@example.com', role: 'USER' },
};
const noEvents = [200, { events: [] }] as [number, unknown];

describe('protected routes', () => {
  it.each(['/events', '/bookings', '/admin'])(
    'sends a visitor from %s to the login page',
    async (path) => {
      const api = fakeApi({});

      renderApp(path);

      expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
      expect(api.requests).toHaveLength(0);
    },
  );

  it('keeps a regular user out of the admin page and hides its link', async () => {
    signIn('USER');
    fakeApi({ 'GET /api/events': noEvents });

    renderApp('/admin');

    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
  });
});

describe('logging in', () => {
  it('signs in, sends the token and can log out again', async () => {
    const api = fakeApi({ 'POST /api/auth/login': [200, session], 'GET /api/events': noEvents });
    const user = renderApp('/login');

    await user.type(screen.getByLabelText('Email Address'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Correct-Horse-9');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument();
    expect(api.sent('GET /api/events')[0]?.authorization).toBe('Bearer fresh-token');

    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(localStorage.getItem('eventra.session')).toBeNull();
  });

  it('starts the next login on the events page, not where the last person logged out', async () => {
    signIn();
    fakeApi({
      'GET /api/bookings/me': [200, { bookings: [] }],
      'POST /api/auth/login': [200, session],
      'GET /api/events': noEvents,
    });
    const user = renderApp('/bookings');
    await user.click(screen.getByRole('button', { name: 'Log out' }));

    await user.type(screen.getByLabelText('Email Address'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Correct-Horse-9');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument();
  });

  it('shows why the login failed', async () => {
    fakeApi({
      'POST /api/auth/login': [401, apiError('INVALID_CREDENTIALS', 'Invalid email or password')],
    });
    const user = renderApp('/login');

    await user.type(screen.getByLabelText('Email Address'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('ends an expired session and says so', async () => {
    signIn();
    fakeApi({
      'GET /api/events': [401, apiError('TOKEN_EXPIRED', 'Access token has expired')],
    });

    renderApp('/events');

    expect(await screen.findByText(/session has expired/i)).toBeInTheDocument();
    expect(localStorage.getItem('eventra.session')).toBeNull();
  });
});

describe('registering', () => {
  it('creates the account and signs straight in', async () => {
    const api = fakeApi({
      'POST /api/auth/register': [201, { user: session.user }],
      'POST /api/auth/login': [200, session],
      'GET /api/events': noEvents,
    });
    const user = renderApp('/register');

    await user.type(screen.getByLabelText('Name'), 'Asha Rao');
    await user.type(screen.getByLabelText('Email Address'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Correct-Horse-9');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument();
    expect(api.sent('POST /api/auth/register')[0]?.body).toEqual({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'Correct-Horse-9',
    });
  });

  it('shows the server’s field errors', async () => {
    fakeApi({
      'POST /api/auth/register': [
        400,
        apiError('VALIDATION_ERROR', 'Request validation failed', [
          { field: 'password', message: 'Too short' },
        ]),
      ],
    });
    const user = renderApp('/register');

    await user.type(screen.getByLabelText('Name'), 'Asha');
    await user.type(screen.getByLabelText('Email Address'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'longenough');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('password: Too short');
  });
});

describe('the sign-in and registration forms', () => {
  it('can show and hide the password', async () => {
    fakeApi({});
    const user = renderApp('/login');
    const password = screen.getByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('starts hidden and empty again after switching to registration', async () => {
    fakeApi({});
    const user = renderApp('/login');
    await user.type(screen.getByLabelText('Password'), 'Correct-Horse-9');
    await user.click(screen.getByRole('button', { name: 'Show password' }));

    await user.click(screen.getByRole('link', { name: 'Create an account' }));

    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.getByLabelText('Password')).toHaveValue('');
  });

  it('keeps the browser validation rules', () => {
    fakeApi({});
    renderApp('/register');

    expect(screen.getByLabelText('Name')).toBeRequired();
    expect(screen.getByLabelText('Name')).toHaveAttribute('maxlength', '100');
    expect(screen.getByLabelText('Email Address')).toBeRequired();
    expect(screen.getByLabelText('Email Address')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Password')).toBeRequired();
    expect(screen.getByLabelText('Password')).toHaveAttribute('minlength', '8');
  });

  it('links back to the landing page', () => {
    fakeApi({});
    renderApp('/login');

    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/');
  });
});

import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fakeApi, renderApp, signIn } from './support';

const headline = { level: 1, name: /Discover experiences\. Make memories\./ };
const banner = () => within(screen.getByRole('banner'));

describe('the landing page', () => {
  it('is public and calls no API', () => {
    const api = fakeApi({});

    renderApp('/');

    expect(screen.getByRole('heading', headline)).toBeInTheDocument();
    expect(api.requests).toHaveLength(0);
  });

  it('shows four illustrative featured events, labelled as such', () => {
    fakeApi({});
    renderApp('/');

    const featured = within(screen.getByRole('region', { name: 'Featured experiences' }));

    expect(featured.getAllByRole('article')).toHaveLength(4);
    expect(featured.getByText(/illustrative/i)).toBeInTheDocument();
  });

  it('makes no claims the product cannot back up', () => {
    fakeApi({});
    renderApp('/');

    expect(document.body.textContent).not.toMatch(
      /140\+|zero fee|\bUPI\b|\bQR\b|seat maps|net banking|verified|host with|\d+ live/i,
    );
  });

  it('leads to the existing login page', async () => {
    fakeApi({});
    const user = renderApp('/');

    await user.click(banner().getByRole('link', { name: 'Login' }));

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('leads to the existing registration page', async () => {
    fakeApi({});
    const user = renderApp('/');

    await user.click(banner().getByRole('link', { name: 'Get Started' }));

    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
  });

  it('asks a visitor who wants to explore to log in, then shows the events', async () => {
    fakeApi({
      'POST /api/auth/login': [
        200,
        { token: 't', user: { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'USER' } },
      ],
      'GET /api/events': [200, { events: [] }],
    });
    const user = renderApp('/');

    await user.click(screen.getAllByRole('link', { name: /Explore Events/ })[0]!);
    await user.type(screen.getByLabelText('Email Address'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Correct-Horse-9');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument();
  });

  it('takes a signed-in user straight to the events', async () => {
    signIn();
    fakeApi({ 'GET /api/events': [200, { events: [] }] });
    const user = renderApp('/');

    expect(banner().queryByRole('link', { name: 'Login' })).not.toBeInTheDocument();
    await user.click(banner().getByRole('link', { name: 'Go to events' }));

    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument();
  });

  it('switches the category spotlight when a category is chosen', async () => {
    fakeApi({});
    const user = renderApp('/');
    expect(screen.getByRole('button', { name: /^Concerts/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: /^Theatre/ }));

    expect(screen.getByRole('button', { name: /^Theatre/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('link', { name: 'Explore Theatre' })).toBeInTheDocument();
  });

  it('opens and closes the mobile menu', async () => {
    fakeApi({});
    const user = renderApp('/');
    const toggle = screen.getByRole('button', { name: 'Toggle navigation menu' });

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('navigation', { name: 'Mobile' })).toBeInTheDocument();

    await user.click(toggle);
    expect(screen.queryByRole('navigation', { name: 'Mobile' })).not.toBeInTheDocument();
  });
});

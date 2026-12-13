import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { anEvent, apiError, fakeApi, renderApp, signIn } from './support';

beforeEach(() => signIn());

const card = (name: string) => screen.findByRole('article', { name });

describe('the events page', () => {
  it('shows a loading state, then each event with its price and seats', async () => {
    fakeApi({ 'GET /api/events': [200, { events: [anEvent()] }] });

    renderApp();

    expect(screen.getByRole('status')).toHaveTextContent('Loading events');
    const jazz = await card('Midnight Jazz');
    expect(jazz).toHaveTextContent('Blue Hall');
    expect(jazz).toHaveTextContent('₹750');
    expect(jazz).toHaveTextContent('40 seats left');
  });

  it('offers a retry when loading fails', async () => {
    let attempts = 0;
    fakeApi({
      'GET /api/events': () =>
        ++attempts === 1
          ? [500, apiError('INTERNAL_ERROR', 'Something went wrong')]
          : [200, { events: [anEvent()] }],
    });
    const user = renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await card('Midnight Jazz')).toBeInTheDocument();
  });

  it('disables booking for sold-out and already started events', async () => {
    fakeApi({
      'GET /api/events': [
        200,
        {
          events: [
            anEvent({ id: 'e1', name: 'Sold Show', seatsAvailable: 0 }),
            anEvent({ id: 'e2', name: 'Begun Show', startsAt: '2020-01-01T00:00:00.000Z' }),
          ],
        },
      ],
    });

    renderApp();

    const sold = within(await card('Sold Show'));
    expect(sold.getByRole('button', { name: 'Sold out' })).toBeDisabled();
    const begun = within(await card('Begun Show'));
    expect(begun.getByRole('button', { name: 'Started' })).toBeDisabled();
  });

  it('searches with the chosen filters, converting rupees and days', async () => {
    const api = fakeApi({
      'GET /api/events': [200, { events: [anEvent()] }],
      'GET /api/events/search': [200, { events: [] }],
    });
    const user = renderApp();
    await card('Midnight Jazz');

    await user.type(screen.getByLabelText('Event name'), 'jazz');
    await user.selectOptions(screen.getByLabelText('Category'), 'CONCERT');
    await user.type(screen.getByLabelText('From'), '2035-03-01');
    await user.type(screen.getByLabelText('Max price (₹)'), '1000');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText('No events match your search')).toBeInTheDocument();
    const [request] = api.sent('GET /api/events/search');
    expect(Object.fromEntries(request!.search)).toEqual({
      name: 'jazz',
      category: 'CONCERT',
      from: new Date(2035, 2, 1, 0, 0, 0, 0).toISOString(),
      maxPrice: '100000',
    });

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await card('Midnight Jazz')).toBeInTheDocument();
  });
});

describe('booking tickets', () => {
  const events = [200, { events: [anEvent({ seatsAvailable: 3 })] }] as [number, unknown];
  const openDialog = async () => {
    const user = renderApp();
    await user.click(
      within(await card('Midnight Jazz')).getByRole('button', { name: 'Book tickets' }),
    );
    return { user, dialog: within(screen.getByRole('dialog', { name: 'Book tickets' })) };
  };

  it('limits the quantity to the seats left, shows the total and confirms', async () => {
    const api = fakeApi({
      'GET /api/events': events,
      'POST /api/events/e1/book': [201, { booking: { id: 'b1', tickets: 3 } }],
    });
    const { user, dialog } = await openDialog();

    expect(dialog.getByRole('button', { name: 'Fewer tickets' })).toBeDisabled();
    await user.click(dialog.getByRole('button', { name: 'More tickets' }));
    await user.click(dialog.getByRole('button', { name: 'More tickets' }));
    expect(dialog.getByRole('button', { name: 'More tickets' })).toBeDisabled();
    expect(dialog.getByTestId('total')).toHaveTextContent('₹2,250');

    await user.click(dialog.getByRole('button', { name: 'Confirm booking' }));

    expect(await dialog.findByText('You’re going!')).toBeInTheDocument();
    expect(api.sent('POST /api/events/e1/book')[0]?.body).toEqual({ tickets: 3 });
    expect(dialog.getByRole('link', { name: 'View my bookings' })).toBeInTheDocument();
  });

  it('explains a refused booking and reloads the seat count', async () => {
    const api = fakeApi({
      'GET /api/events': events,
      'POST /api/events/e1/book': [409, apiError('NOT_ENOUGH_SEATS', 'Only 0 seats are available')],
    });
    const { user, dialog } = await openDialog();

    await user.click(dialog.getByRole('button', { name: 'Confirm booking' }));

    expect(await dialog.findByRole('alert')).toHaveTextContent('Only 0 seats are available');
    expect(api.sent('GET /api/events').length).toBeGreaterThan(1);
  });
});

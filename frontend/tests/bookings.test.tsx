import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { aBooking, anEvent, apiError, fakeApi, renderApp, signIn } from './support';

beforeEach(() => signIn());

const card = (name: string) => screen.findByRole('article', { name });

describe('my bookings', () => {
  it('shows an empty state', async () => {
    fakeApi({ 'GET /api/bookings/me': [200, { bookings: [] }] });

    renderApp('/bookings');

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
  });

  it('offers cancellation only while a booking can still be cancelled', async () => {
    fakeApi({
      'GET /api/bookings/me': [
        200,
        {
          bookings: [
            aBooking({ id: 'b1', event: anEvent({ name: 'Open One' }) }),
            aBooking({ id: 'b2', status: 'CANCELLED', event: anEvent({ name: 'Gone One' }) }),
            aBooking({
              id: 'b3',
              event: anEvent({ name: 'Past One', startsAt: '2020-01-01T00:00:00.000Z' }),
            }),
          ],
        },
      ],
    });

    renderApp('/bookings');

    const open = within(await card('Open One'));
    expect(open.getByText('₹1,500')).toBeInTheDocument();
    expect(open.getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument();
    const gone = within(await card('Gone One'));
    expect(gone.getByText('Cancelled')).toBeInTheDocument();
    expect(gone.queryByRole('button')).not.toBeInTheDocument();
    expect(within(await card('Past One')).queryByRole('button')).not.toBeInTheDocument();
  });

  it('cancels after confirmation and shows the new status', async () => {
    let cancelled = false;
    const api = fakeApi({
      'GET /api/bookings/me': () => [
        200,
        { bookings: [aBooking(cancelled ? { status: 'CANCELLED' } : {})] },
      ],
      'POST /api/bookings/b1/cancel': () => {
        cancelled = true;
        return [200, { booking: aBooking({ status: 'CANCELLED' }) }];
      },
    });
    const user = renderApp('/bookings');
    const booking = within(await card('Midnight Jazz'));

    await user.click(booking.getByRole('button', { name: 'Cancel booking' }));
    expect(api.sent('POST /api/bookings/b1/cancel')).toHaveLength(0);
    await user.click(booking.getByRole('button', { name: 'Yes, cancel' }));

    expect(await screen.findByText('Booking cancelled')).toBeInTheDocument();
    expect(await within(await card('Midnight Jazz')).findByText('Cancelled')).toBeInTheDocument();
  });

  it('shows why a cancellation was refused', async () => {
    fakeApi({
      'GET /api/bookings/me': [200, { bookings: [aBooking()] }],
      'POST /api/bookings/b1/cancel': [
        409,
        apiError('EVENT_STARTED', 'This event has already started'),
      ],
    });
    const user = renderApp('/bookings');
    const booking = within(await card('Midnight Jazz'));

    await user.click(booking.getByRole('button', { name: 'Cancel booking' }));
    await user.click(booking.getByRole('button', { name: 'Yes, cancel' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This event has already started');
  });
});

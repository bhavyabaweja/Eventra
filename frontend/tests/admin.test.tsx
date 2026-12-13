import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { anEvent, apiError, fakeApi, renderApp, signIn } from './support';

beforeEach(() => signIn('ADMIN'));

const list = [200, { events: [anEvent()] }] as [number, unknown];
const row = () => screen.findByRole('article', { name: 'Midnight Jazz' });
const dialog = (name: string) => within(screen.getByRole('dialog', { name }));

describe('admin dashboard overview', () => {
  const events = [
    anEvent({ totalCapacity: 100, seatsAvailable: 40 }),
    anEvent({ id: 'e2', name: 'Final Night', totalCapacity: 90, seatsAvailable: 0 }),
  ];

  /** The figure shown under a summary label. */
  const figure = (summary: HTMLElement, label: string) =>
    within(summary).getByText(label).nextElementSibling?.textContent;

  it('totals the listed events', async () => {
    fakeApi({ 'GET /api/events': [200, { events }] });
    renderApp('/admin');

    const summary = await screen.findByRole('region', { name: 'Box office summary' });

    expect(figure(summary, 'Events listed')).toBe('2');
    expect(figure(summary, 'Seats available')).toBe('40');
    expect(figure(summary, 'Seats taken')).toBe('150');
    expect(figure(summary, 'Sold out')).toBe('1');
  });

  it('shows how full each event is', async () => {
    fakeApi({ 'GET /api/events': [200, { events }] });
    renderApp('/admin');

    const meter = await screen.findByRole('meter', { name: 'Midnight Jazz: seats taken' });

    expect(meter).toHaveAttribute('aria-valuenow', '60');
    expect(meter).toHaveAttribute('aria-valuemax', '100');
    expect(screen.getByRole('meter', { name: 'Final Night: seats taken' })).toHaveAttribute(
      'aria-valuenow',
      '90',
    );
  });
});

describe('admin event management', () => {
  it('is linked from the navigation for admins', async () => {
    fakeApi({ 'GET /api/events': list });
    const user = renderApp('/events');

    await user.click(screen.getByRole('link', { name: 'Admin' }));

    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeInTheDocument();
  });

  it('creates an event, sending paise and a UTC time', async () => {
    const api = fakeApi({
      'GET /api/events': list,
      'POST /api/events': [201, { event: anEvent() }],
    });
    const user = renderApp('/admin');
    await user.click(await screen.findByRole('button', { name: 'New event' }));
    const form = dialog('New event');

    await user.type(form.getByLabelText('Event code'), 'ROCK-1');
    await user.type(form.getByLabelText('Name'), 'Rock Night');
    await user.type(form.getByLabelText('Venue'), 'City Arena');
    await user.selectOptions(form.getByLabelText('Category'), 'CONCERT');
    await user.type(form.getByLabelText('Date and time'), '2035-04-02T19:30');
    await user.type(form.getByLabelText('Ticket price (₹)'), '499.50');
    await user.type(form.getByLabelText('Total seats'), '200');
    await user.click(form.getByRole('button', { name: 'Save event' }));

    expect(await screen.findByText('Event created')).toBeInTheDocument();
    expect(api.sent('POST /api/events')[0]?.body).toEqual({
      code: 'ROCK-1',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'CONCERT',
      startsAt: new Date(2035, 3, 2, 19, 30).toISOString(),
      priceInPaise: 49_950,
      totalCapacity: 200,
    });
  });

  it('keeps the exact start time when the date is not edited', async () => {
    const startsAt = '2035-03-10T13:30:45.123Z';
    const api = fakeApi({
      'GET /api/events': [200, { events: [anEvent({ startsAt })] }],
      'PUT /api/events/e1': [200, { event: anEvent() }],
    });
    const user = renderApp('/admin');
    await user.click(within(await row()).getByRole('button', { name: 'Edit' }));
    const form = dialog('Edit event');

    expect(form.queryByLabelText('Total seats')).not.toBeInTheDocument();
    await user.clear(form.getByLabelText('Name'));
    await user.type(form.getByLabelText('Name'), 'Late Jazz');
    await user.click(form.getByRole('button', { name: 'Save event' }));

    expect(await screen.findByText('Event updated')).toBeInTheDocument();
    expect(api.sent('PUT /api/events/e1')[0]?.body).toEqual({
      code: 'JAZZ-01',
      name: 'Late Jazz',
      venue: 'Blue Hall',
      category: 'CONCERT',
      startsAt,
      priceInPaise: 75_000,
    });
  });

  it('keeps the form open and explains a duplicate code', async () => {
    fakeApi({
      'GET /api/events': list,
      'PUT /api/events/e1': [
        409,
        apiError('EVENT_CODE_TAKEN', 'An event with this code already exists'),
      ],
    });
    const user = renderApp('/admin');
    await user.click(within(await row()).getByRole('button', { name: 'Edit' }));

    await user.click(dialog('Edit event').getByRole('button', { name: 'Save event' }));

    expect(await dialog('Edit event').findByRole('alert')).toHaveTextContent('already exists');
  });

  it('adds seats', async () => {
    const api = fakeApi({
      'GET /api/events': list,
      'POST /api/events/e1/add-seats': [200, { event: anEvent() }],
    });
    const user = renderApp('/admin');
    await user.click(within(await row()).getByRole('button', { name: 'Add seats' }));
    const form = dialog('Add seats');

    await user.type(form.getByLabelText('Seats to add'), '50');
    await user.click(form.getByRole('button', { name: 'Add seats' }));

    expect(await screen.findByText('Seats added')).toBeInTheDocument();
    expect(api.sent('POST /api/events/e1/add-seats')[0]?.body).toEqual({ seats: 50 });
  });

  it('deletes only after confirmation', async () => {
    const api = fakeApi({ 'GET /api/events': list, 'DELETE /api/events/e1': [204] });
    const user = renderApp('/admin');
    await user.click(within(await row()).getByRole('button', { name: 'Delete' }));
    expect(api.sent('DELETE /api/events/e1')).toHaveLength(0);

    await user.click(dialog('Delete event').getByRole('button', { name: 'Delete event' }));

    expect(await screen.findByText('Event deleted')).toBeInTheDocument();
  });

  it('explains why an event with bookings cannot be deleted', async () => {
    fakeApi({
      'GET /api/events': list,
      'DELETE /api/events/e1': [
        409,
        apiError('EVENT_HAS_BOOKINGS', 'An event with bookings cannot be deleted'),
      ],
    });
    const user = renderApp('/admin');
    await user.click(within(await row()).getByRole('button', { name: 'Delete' }));

    await user.click(dialog('Delete event').getByRole('button', { name: 'Delete event' }));

    expect(await dialog('Delete event').findByRole('alert')).toHaveTextContent(
      'An event with bookings cannot be deleted',
    );
  });
});

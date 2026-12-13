import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { anEvent, fakeApi, renderApp, signIn } from './support';

describe('dialogs and the keyboard', () => {
  it('returns focus to the button that opened the dialog', async () => {
    signIn();
    fakeApi({ 'GET /api/events': [200, { events: [anEvent()] }] });
    const user = renderApp('/events');
    const opener = await screen.findByRole('button', { name: 'Book tickets' });

    await user.click(opener);
    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });
});

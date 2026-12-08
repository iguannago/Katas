// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';

vi.mock('./auth/keycloak.js', () => ({
  keycloak: {
    authenticated: true,
    token: 'test-access-token',
    tokenParsed: { preferred_username: 'alice' },
    updateToken: vi.fn().mockResolvedValue(false),
  },
}));

const populatedReceipt = {
  lines: [{ product: { id: 'cornflakes', name: 'Cornflakes', price: 2.5 }, quantity: 1 }],
  subtotal: 2.5,
  discount: 0,
  total: 2.5,
};

async function prepareProductForm(user) {
  await user.click(screen.getByRole('button', { name: 'Create cart' }));
  await waitFor(() => {
    expect(screen.getByRole('button', { name: 'Add one unit' }).disabled).toBe(false);
  });
  await user.type(screen.getByLabelText('Product ID'), 'cornflakes');
  await user.type(screen.getByLabelText('Product name'), 'Cornflakes');
  await user.type(screen.getByLabelText('Unit price (£)'), '2.50');
}

describe('adding products through the API', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    fetch.mockResolvedValueOnce(Response.json({ id: 'cart-id' }, { status: 201 }));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('requires a cart before products can be submitted', () => {
    render(<App initialAuthenticated={true} />);

    const submit = screen.getByRole('button', { name: 'Add one unit' });
    expect(submit.disabled).toBe(true);
    fireEvent.submit(submit.closest('form'));
    expect(fetch).not.toHaveBeenCalled();
  });

  it('posts the product and renders the refreshed receipt rather than a local preview', async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(Response.json(populatedReceipt));
    render(<App initialAuthenticated={true} />);
    await prepareProductForm(user);

    await user.click(screen.getByRole('button', { name: 'Add one unit' }));

    const table = await screen.findByRole('table', { name: 'Products in your cart' });
    expect(within(table).getByRole('cell', { name: 'Cornflakes' })).toBeTruthy();
    expect(within(table).getByRole('cell', { name: '1' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('One unit added to your cart.');
    expect(screen.queryByRole('heading', { name: 'Submitted Product' })).toBeNull();
    expect(screen.getAllByRole('definition').map((item) => item.textContent)).toEqual([
      '£2.50', '£0.00', '£2.50',
    ]);
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      '/api/carts', '/api/carts/cart-id/items', '/api/carts/cart-id/receipt',
    ]);
    const options = fetch.mock.calls[1][1];
    expect(options.method).toBe('POST');
    expect(options.headers.get('Authorization')).toBe('Bearer test-access-token');
    expect(JSON.parse(options.body)).toEqual({
      id: 'cornflakes', name: 'Cornflakes', price: '2.50',
    });
  });

  it('prevents duplicate submissions and receipt refreshes while an addition is pending', async () => {
    const user = userEvent.setup();
    let finishAddition;
    fetch
      .mockImplementationOnce(() => new Promise((resolve) => { finishAddition = resolve; }))
      .mockResolvedValueOnce(Response.json(populatedReceipt));
    render(<App initialAuthenticated={true} />);
    await prepareProductForm(user);

    await user.click(screen.getByRole('button', { name: 'Add one unit' }));

    const submit = screen.getByRole('button', { name: 'Adding product…' });
    expect(submit.disabled).toBe(true);
    expect(screen.getByLabelText('Product ID').disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Refresh receipt' }).disabled).toBe(true);
    fireEvent.submit(submit.closest('form'));
    expect(fetch).toHaveBeenCalledTimes(2);

    finishAddition(new Response(null, { status: 204 }));
    await screen.findByRole('cell', { name: 'Cornflakes' });
    expect(screen.getByRole('button', { name: 'Add one unit' }).disabled).toBe(false);
  });

  it('shows a rejected addition without refreshing or discarding the form values', async () => {
    const user = userEvent.setup();
    fetch.mockResolvedValueOnce(
      Response.json({ detail: 'Product could not be added' }, { status: 400 }),
    );
    render(<App initialAuthenticated={true} />);
    await prepareProductForm(user);

    await user.click(screen.getByRole('button', { name: 'Add one unit' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Product could not be added');
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByLabelText('Product ID').value).toBe('cornflakes');
    expect(screen.getByLabelText('Unit price (£)').value).toBe('2.50');
    expect(screen.getByRole('button', { name: 'Add one unit' }).disabled).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('retries only the receipt when the product was added but its refresh failed', async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(Response.json({}, { status: 503 }))
      .mockResolvedValueOnce(Response.json(populatedReceipt));
    render(<App initialAuthenticated={true} />);
    await prepareProductForm(user);

    await user.click(screen.getByRole('button', { name: 'Add one unit' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'The product was added, but the receipt could not be refreshed.',
    );
    expect(screen.getByRole('status').textContent).toBe('One unit added to your cart.');
    await user.click(screen.getByRole('button', { name: 'Refresh receipt' }));
    await screen.findByRole('cell', { name: 'Cornflakes' });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(fetch.mock.calls.filter(([url]) => url.endsWith('/items'))).toHaveLength(1);
    expect(fetch.mock.calls.filter(([url]) => url.endsWith('/receipt'))).toHaveLength(2);
  });
});

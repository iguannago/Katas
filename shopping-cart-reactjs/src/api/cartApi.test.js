import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../auth/keycloak.js', () => ({
  keycloak: {
    authenticated: true,
    token: 'test-token',
    updateToken: vi.fn(),
  },
}));

import { keycloak } from '../auth/keycloak.js';
import { addProduct, ApiError } from './cartApi.js';

describe('addProduct', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    keycloak.authenticated = true;
    keycloak.token = 'test-token';
    keycloak.updateToken.mockReset().mockResolvedValue(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends authenticated JSON and accepts a response with no body', async () => {
    const price = '1.0250000000000000001';
    fetch.mockResolvedValue(new Response(null, { status: 204 }));
    keycloak.updateToken.mockImplementation(async () => {
      keycloak.token = 'refreshed-test-token';
    });

    await expect(
      addProduct('cart/id', { id: 'cornflakes', name: 'Cornflakes', price }),
    ).resolves.toBeUndefined();

    expect(keycloak.updateToken).toHaveBeenCalledWith(30);
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('/api/carts/cart%2Fid/items');
    expect(options.method).toBe('POST');
    expect(options.headers.get('Authorization')).toBe('Bearer refreshed-test-token');
    expect(options.headers.get('Content-Type')).toBe('application/json');
    expect(JSON.parse(options.body)).toEqual({
      id: 'cornflakes',
      name: 'Cornflakes',
      price,
    });
  });

  it('preserves backend problem details and does not retry rejected additions', async () => {
    fetch.mockResolvedValue(
      Response.json({ detail: 'Invalid product price' }, { status: 400 }),
    );

    await expect(addProduct('cart-id', {})).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'Invalid product price',
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('does not send an addition when the session cannot be refreshed', async () => {
    keycloak.updateToken.mockRejectedValue(new Error('Refresh failed'));

    await expect(addProduct('cart-id', {})).rejects.toMatchObject({ status: 401 });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('does not send an addition when signed out', async () => {
    keycloak.authenticated = false;

    await expect(addProduct('cart-id', {})).rejects.toBeInstanceOf(ApiError);
    expect(fetch).not.toHaveBeenCalled();
  });
});

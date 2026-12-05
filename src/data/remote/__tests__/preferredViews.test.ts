import { describe, expect, it, vi } from 'vitest';
import {
  fetchPreferredViews,
  PREFERRED_VIEWS_URL,
  PreferredViewsError,
} from '@/data/remote/preferredViews';

const answer = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(() =>
    Promise.resolve(
      new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
    ),
  );

describe('fetchPreferredViews', () => {
  it('GETs /api/preferred-views and returns the valid views with the errors of the others', async () => {
    const fetchImpl = answer({
      views: [
        { id: 'a', label: 'A', filters: { rooms: [5] } },
        { id: 'b', label: 'B', filters: { rooms: [9] } },
      ],
    });
    const { views, errors } = await fetchPreferredViews({ fetchImpl });
    expect(PREFERRED_VIEWS_URL).toBe('/api/preferred-views');
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe('/api/preferred-views');
    expect(new Headers(init?.headers).get('Accept')).toBe('application/json');
    expect(views.map((v) => v.id)).toEqual(['a']);
    expect(errors).toEqual([
      expect.stringMatching(/^View 2: filters.rooms.0: rooms must be one of/),
    ]);
  });

  it('throws with the server error when the file is missing or broken', async () => {
    const fetchImpl = answer({ error: 'views.json is not valid JSON: x' }, 500);
    await expect(fetchPreferredViews({ fetchImpl })).rejects.toThrow(
      /answered 500: views\.json is not valid JSON/,
    );
  });

  it('throws PreferredViewsError when there is no response or no JSON', async () => {
    const down = vi.fn<typeof fetch>(() => Promise.reject(new TypeError('offline')));
    await expect(fetchPreferredViews({ fetchImpl: down })).rejects.toBeInstanceOf(
      PreferredViewsError,
    );
    await expect(fetchPreferredViews({ fetchImpl: answer('<html>') })).rejects.toThrow(
      /did not return JSON/,
    );
  });
});

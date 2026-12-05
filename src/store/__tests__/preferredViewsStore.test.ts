import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { usePreferredViewsStore } from '@/store/preferredViewsStore';
import { requestUrl } from '@/test/fixtures/dataset';

const store = () => usePreferredViewsStore.getState();

function serve(body: unknown, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(() =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('preferredViewsStore', () => {
  let warn: MockInstance<typeof console.warn>;
  beforeEach(() => {
    usePreferredViewsStore.setState({ status: 'idle', error: null, views: [] });
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    warn.mockRestore();
  });

  it('loads the views of the file and warns about the ones left out', async () => {
    const api = serve({
      views: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B', filters: { category: 'x' } },
      ],
    });
    const loading = store().load();
    expect(store().status).toBe('loading');
    await loading;
    expect(api.mock.calls.map(([u]) => requestUrl(u))).toEqual(['/api/preferred-views']);
    expect(store()).toMatchObject({ status: 'ready', error: null });
    expect(store().views.map((v) => v.label)).toEqual(['A']);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/preferred-views\.json: View 2/));
  });

  it('shares one request between concurrent loads', async () => {
    const api = serve({ views: [] });
    await Promise.all([store().load(), store().load()]);
    expect(api).toHaveBeenCalledTimes(1);
  });

  it('records the error and has no views when the file cannot be loaded', async () => {
    usePreferredViewsStore.setState({
      views: [{ id: 'old', label: 'Old', filters: {} as never, typeQueryText: '' }],
    });
    serve({ error: 'Cannot read preferred-views.json' }, 500);
    await store().load();
    expect(store().status).toBe('error');
    expect(store().error).toMatch(/500: Cannot read preferred-views\.json/);
    expect(store().views).toEqual([]);
    expect(warn).toHaveBeenCalled();
  });
});

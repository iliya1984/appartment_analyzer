import { describe, expect, it, vi } from 'vitest';
import { DATASET_URL, DatasetLoadError, fetchDataset } from '@/data/remote/loadDataset';
import { FIXTURE_SOURCE, fixtureDataset, fixturePayload } from '@/test/fixtures/dataset';

const answer = (body: unknown, status = 200) =>
  vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

describe('fetchDataset (read API → dataset)', () => {
  it('builds the same dataset the site used to ship', async () => {
    const fetchImpl = answer(fixturePayload);
    const { dataset, source } = await fetchDataset({ fetchImpl });
    expect(fetchImpl).toHaveBeenCalledWith(DATASET_URL, expect.anything());
    expect(DATASET_URL).toBe('/api/dataset');
    expect(dataset.apartments).toEqual(fixtureDataset.apartments);
    expect(dataset.buildings).toEqual(fixtureDataset.buildings);
    expect(dataset.meta).toEqual(fixtureDataset.meta);
    expect(source).toEqual(FIXTURE_SOURCE);
  });

  it('rejects an HTTP error, a non-JSON body and a malformed payload', async () => {
    await expect(fetchDataset({ fetchImpl: answer({ error: 'x' }, 503) })).rejects.toThrow(
      /answered 503/,
    );
    await expect(
      fetchDataset({ fetchImpl: vi.fn(() => Promise.resolve(new Response('<html>'))) }),
    ).rejects.toThrow(/did not return JSON/);
    const bad = { ...fixturePayload, rows: [['A1', 211]] };
    await expect(fetchDataset({ fetchImpl: answer(bad) })).rejects.toBeInstanceOf(DatasetLoadError);
    await expect(
      fetchDataset({ fetchImpl: answer({ ...fixturePayload, rows: [] }) }),
    ).rejects.toThrow(/Unexpected dataset/);
  });

  it('rejects when the server does not answer', async () => {
    const fetchImpl = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(fetchDataset({ fetchImpl })).rejects.toThrow(/No response from \/api\/dataset/);
  });

  it('gives up after the timeout', async () => {
    const fetchImpl = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('timed out', 'TimeoutError'));
          });
        }),
    );
    await expect(fetchDataset({ fetchImpl, timeoutMs: 10 })).rejects.toBeInstanceOf(
      DatasetLoadError,
    );
  });
});

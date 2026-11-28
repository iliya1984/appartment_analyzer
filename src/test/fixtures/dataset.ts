import { vi } from 'vitest';
import type { RemoteDataset } from '@/data/remote/loadDataset';
import { buildDataset } from '@/domain/dataset';
import type { DatabaseSourceInfo, DatasetPayload } from '@/domain/datasetPayload';
import type { Dataset } from '@/domain/types';
import { META, RAW } from './apartments.fixture';

/** The real 406-apartment dataset (frozen snapshot), for tests. The site loads it from the API. */
export const fixtureDataset: Dataset = buildDataset(RAW, META);

/** The source a database load reports, matching the fixture (ETL run of 2026-11-28). */
export const FIXTURE_SOURCE: DatabaseSourceInfo = {
  city: 'חיפה',
  compoundNo: 73438,
  sourceFile: 'Almogim_Prices_rev1.xlsx',
  sourceSha256: '9b8765f31bba6beddb2e07b27c91cd6972698065ec98fc2e2f0fc9eb902b8084',
  loadedAt: '2026-11-28T18:16:10.437Z',
};

/** A stand-in for fetchDataset() that answers with the fixture. */
export const loadFixture = (): Promise<RemoteDataset> =>
  Promise.resolve({ dataset: fixtureDataset, source: FIXTURE_SOURCE });

/** What GET /api/dataset answers for the fixture. */
export const fixturePayload: DatasetPayload = { meta: META, rows: [...RAW], source: FIXTURE_SOURCE };

/** Replaces fetch with a read API that answers `body` (default: the fixture) with `status`. */
export function stubApi(status = 200, body: unknown = fixturePayload) {
  const fetchMock = vi.fn<typeof fetch>(() =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

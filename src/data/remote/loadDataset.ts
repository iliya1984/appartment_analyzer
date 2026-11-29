import { buildDataset } from '@/domain/dataset';
import { type DatabaseSourceInfo, datasetPayloadSchema } from '@/domain/datasetPayload';
import type { Dataset } from '@/domain/types';

/** The read API (server/app.mjs), next to the SPA. In development Vite proxies /api. */
export const DATASET_URL = `${import.meta.env.BASE_URL}api/dataset`;
const TIMEOUT_MS = 15_000;

export class DatasetLoadError extends Error {
  override name = 'DatasetLoadError';
}

export interface RemoteDataset {
  dataset: Dataset;
  source: DatabaseSourceInfo;
}

export interface LoadOptions {
  url?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/**
 * Loads the apartments from the database through the read API, validates the response and
 * builds the dataset. Throws DatasetLoadError when the server, the database or the response is
 * not usable.
 */
export async function fetchDataset({
  url = DATASET_URL,
  fetchImpl = fetch,
  timeoutMs = TIMEOUT_MS,
}: LoadOptions = {}): Promise<RemoteDataset> {
  let res: Response;
  try {
    res = await fetchImpl(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw new DatasetLoadError(`No response from ${url}: ${e instanceof Error ? e.message : ''}`);
  }
  if (!res.ok) throw new DatasetLoadError(`${url} answered ${res.status}`);
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new DatasetLoadError(`${url} did not return JSON`);
  }
  const parsed = datasetPayloadSchema.safeParse(body);
  if (!parsed.success)
    throw new DatasetLoadError(`Unexpected dataset from ${url}: ${parsed.error.message}`);
  const { meta, rows, source } = parsed.data;
  return { dataset: buildDataset(rows, meta), source };
}

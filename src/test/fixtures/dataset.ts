import { vi } from 'vitest';
import type { RemoteDataset } from '@/data/remote/loadDataset';
import { buildDataset } from '@/domain/dataset';
import type { DatabaseSourceInfo, DatasetPayload } from '@/domain/datasetPayload';
import { buildNotesSnapshot, type NoteKind, type NotesSnapshot } from '@/domain/notes';
import type { BalconyDirection, Dataset, RawRow } from '@/domain/types';
import balconyCsv from '../../../fixtures/balcony_directions.csv?raw';
import { META, RAW } from './apartments.fixture';
import { preferredViewsConfig } from './preferredViews';

/** The real 406-apartment dataset (frozen snapshot), for tests. The site loads it from the API. */
export const fixtureDataset: Dataset = buildDataset(RAW, META);

const DIRECTION_CODES: Readonly<Record<string, BalconyDirection>> = {
  צפון: 'N',
  מזרח: 'E',
  דרום: 'S',
  מערב: 'W',
};

/** The frozen balcony directions CSV (fixtures/), keyed "building-unit". */
export const FIXTURE_BALCONIES: ReadonlyMap<string, BalconyDirection> = new Map(
  balconyCsv
    .replace(/^FEFF/, '')
    .split(/\r?\n/)
    .slice(1)
    .flatMap((line) => {
      const [b = '', u = '', d = ''] = line.split(',');
      const code = DIRECTION_CODES[d.trim()];
      return code ? [[`${b}-${u}`, code] as const] : [];
    }),
);

/** The fixture rows with the balcony direction the database serves (16th element). */
export const RAW_WITH_BALCONIES: RawRow[] = RAW.map((r): RawRow => {
  const [b, plot, n, plan, sale, floor, rooms, area, out, sArea, parking, tgt, price, sNo, sFloor] =
    r;
  const dir = FIXTURE_BALCONIES.get(`${b}-${n}`) ?? null;
  return [b, plot, n, plan, sale, floor, rooms, area, out, sArea, parking, tgt, price, sNo, sFloor, dir];
});

/** The fixture as the database serves it since the ETL merges balcony_directions.csv. */
export const fixtureDatasetWithBalconies: Dataset = buildDataset(RAW_WITH_BALCONIES, META);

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
export const fixturePayload: DatasetPayload = {
  meta: META,
  rows: [...RAW],
  source: FIXTURE_SOURCE,
};

/** The URL of a fetch() call. */
export const requestUrl = (input: RequestInfo | URL): string =>
  typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

/** The note kinds the database is seeded with (data/layer/noteKinds.mjs). */
export const FIXTURE_NOTE_KINDS: readonly NoteKind[] = [
  { code: 'garbage_chute', label: 'פיר אשפה צמוד לדירה' },
  { code: 'view_type', label: 'סוג נוף' },
];

/** No notes yet, with the seeded kinds. */
export const emptyNotes = (): NotesSnapshot => buildNotesSnapshot(FIXTURE_NOTE_KINDS, []);

/** What GET /api/notes answers before anything was checked. */
export const emptyNotesPayload = { kinds: [...FIXTURE_NOTE_KINDS], notes: [] };

/**
 * Replaces fetch with an API that answers `body` (default: the fixture) with `status`, and
 * GET /api/notes with `notesBody` (default: no notes) and GET /api/preferred-views with
 * fixtures/preferred-views.json (a frozen copy of config/preferred-views.json).
 */
export function stubApi(
  status = 200,
  body: unknown = fixturePayload,
  notesBody: unknown = emptyNotesPayload,
) {
  const fetchMock = vi.fn<typeof fetch>((input) =>
    Promise.resolve(
      requestUrl(input).endsWith('/api/notes')
        ? new Response(JSON.stringify(notesBody), { status: 200 })
        : requestUrl(input).endsWith('/api/preferred-views')
          ? new Response(JSON.stringify(preferredViewsConfig), { status: 200 })
          : new Response(JSON.stringify(body), { status }),
    ),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

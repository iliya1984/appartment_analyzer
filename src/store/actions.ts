import { fetchDataset, type RemoteDataset } from '@/data/remote/loadDataset';
import { buildDataset } from '@/domain/dataset';
import type { Dataset, RawRow } from '@/domain/types';
import { type DataSource, useDatasetStore } from './datasetStore';
import { useFiltersStore } from './filtersStore';
import { useMyListStore } from './myListStore';
import { useNotesStore } from './notesStore';
import { usePreferredViewsStore } from './preferredViewsStore';

/** Shows `dataset`: resets filters and drops list entries whose apartment no longer exists. */
export function activateDataset(dataset: Dataset, source: DataSource): void {
  useDatasetStore.getState().setDataset(dataset, source);
  useFiltersStore.getState().reset();
  useMyListStore.getState().prune(dataset.byId);
}

let inflight: Promise<void> | null = null;

/**
 * Loads the apartments from the database (through the read API) and shows them.
 *
 * On the first load the store goes idle → loading → ready | error, and the app shows a loading or
 * error screen meanwhile. Once the apartments are shown, the notes load in the background
 * (notesStore), and so do the preferred views (preferredViewsStore; the app waits for neither). Later calls ("back to the database data") keep the current data on
 * screen and reject on failure, so the caller can report it. Concurrent calls share one request.
 */
export function loadFromDatabase(load: () => Promise<RemoteDataset> = fetchDataset): Promise<void> {
  inflight ??= (async () => {
    const initial = useDatasetStore.getState().status !== 'ready';
    if (initial) useDatasetStore.getState().setStatus('loading');
    try {
      const { dataset, source } = await load();
      activateDataset(dataset, { kind: 'database', ...source });
      void useNotesStore.getState().load();
      if (usePreferredViewsStore.getState().status === 'idle')
        void usePreferredViewsStore.getState().load();
    } catch (e) {
      if (initial)
        useDatasetStore.getState().setStatus('error', e instanceof Error ? e.message : String(e));
      throw e;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/**
 * Replaces the apartments with rows from an uploaded workbook (in memory only, for this session).
 * Keeps the project meta of the current dataset.
 */
export function loadWorkbookRows(rows: readonly RawRow[], fileName: string): Dataset {
  const dataset = buildDataset(rows, useDatasetStore.getState().dataset.meta);
  activateDataset(dataset, { kind: 'file', fileName });
  return dataset;
}

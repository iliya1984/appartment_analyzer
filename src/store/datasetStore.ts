import { create } from 'zustand';
import { buildDataset } from '@/domain/dataset';
import type { DatabaseSourceInfo } from '@/domain/datasetPayload';
import type { Dataset } from '@/domain/types';

export type DataSource =
  ({ kind: 'database' } & DatabaseSourceInfo) | { kind: 'file'; fileName: string };

/**
 * idle → loading → ready | error. The app renders its pages only when `ready` (app/DataGate),
 * so components can rely on a loaded dataset.
 */
export type DatasetStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Placeholder until the database dataset arrives; never shown (see DatasetStatus). */
export const EMPTY_DATASET: Dataset = buildDataset([], { dev: '', lottery: 0, base: 0, file: '' });

interface DatasetState {
  status: DatasetStatus;
  error: string | null;
  dataset: Dataset;
  source: DataSource | null;
  /** Shows a dataset (status becomes `ready`). */
  setDataset: (dataset: Dataset, source: DataSource) => void;
  setStatus: (status: Exclude<DatasetStatus, 'ready'>, error?: string | null) => void;
}

/** The apartments currently shown. Use the actions in `store/actions.ts` to switch datasets. */
export const useDatasetStore = create<DatasetState>()((set) => ({
  status: 'idle',
  error: null,
  dataset: EMPTY_DATASET,
  source: null,
  setDataset: (dataset, source) => set({ dataset, source, status: 'ready', error: null }),
  setStatus: (status, error = null) => set({ status, error }),
}));

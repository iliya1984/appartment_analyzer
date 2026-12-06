import { create } from 'zustand';
import { fetchPreferredViews } from '@/data/remote/preferredViews';
import type { PreferredView } from '@/domain/preferredViews';

/** idle → loading → ready | error. Like the notes, the views never block the app. */
export type PreferredViewsStatus = 'idle' | 'loading' | 'ready' | 'error';

interface PreferredViewsState {
  status: PreferredViewsStatus;
  /** The file could not be loaded (status error). */
  error: string | null;
  /** In menu order; views with errors are left out. */
  views: readonly PreferredView[];
  /** Loads config/preferred-views.json through the API. Never throws; see status / error. */
  load: () => Promise<void>;
}

let inflight: Promise<void> | null = null;

export const usePreferredViewsStore = create<PreferredViewsState>()((set) => ({
  status: 'idle',
  error: null,
  views: [],
  load: () =>
    (inflight ??= (async () => {
      set({ status: 'loading', error: null });
      try {
        const { views, errors } = await fetchPreferredViews();
        for (const e of errors) console.warn(`config/preferred-views.json: ${e}`);
        set({ status: 'ready', error: null, views });
      } catch (e) {
        const error = e instanceof Error ? e.message : String(e);
        console.warn(`config/preferred-views.json: ${error}`);
        set({ status: 'error', error, views: [] });
      } finally {
        inflight = null;
      }
    })()),
}));

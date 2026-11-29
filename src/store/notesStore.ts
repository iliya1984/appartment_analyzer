import { create } from 'zustand';
import { fetchNotes, saveNote } from '@/data/remote/notes';
import {
  applyNoteChange,
  apartmentsOfType,
  blockedByReadOnly,
  EMPTY_NOTES,
  noteAnswer,
  type NoteChange,
  type NotesSnapshot,
  replaceTypeNotes,
  typeEntries,
} from '@/domain/notes';
import type { Apartment } from '@/domain/types';
import { useDatasetStore } from './datasetStore';

/** idle → loading → ready | error. Unlike the dataset, the notes never block the app. */
export type NotesStatus = 'idle' | 'loading' | 'ready' | 'error';

export type NoteSaveResult =
  | {
      ok: true;
      /** Apartments whose answer (yes/no) changed, the current one included. */
      changed: number;
      /** Apartments of the plan type (the current one included). */
      typeSize: number;
    }
  | { ok: false; error: string };

interface NotesState {
  status: NotesStatus;
  error: string | null;
  snapshot: NotesSnapshot;
  /** `<planType>|<code>` of the changes being saved: one at a time per note and plan type. */
  pending: ReadonlySet<string>;
  /** Loads the notes (concurrent calls share one request). Never throws; see status/error. */
  load: () => Promise<void>;
  /** The notes, loading them first if needed; null when they cannot be loaded. */
  ensureLoaded: () => Promise<NotesSnapshot | null>;
  /**
   * Shows the change at once, saves it, then shows what the server stored for the whole plan type.
   * On failure the change is rolled back. The caller reports the result.
   */
  setNote: (apartment: Apartment, code: string, change: NoteChange) => Promise<NoteSaveResult>;
}

export const pendingKey = (apartment: Apartment, code: string) => `${apartment.planType}|${code}`;

let inflight: Promise<void> | null = null;

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export const useNotesStore = create<NotesState>()((set, get) => ({
  status: 'idle',
  error: null,
  snapshot: EMPTY_NOTES,
  pending: new Set(),

  load: () =>
    (inflight ??= (async () => {
      if (get().status !== 'ready') set({ status: 'loading', error: null });
      try {
        const snapshot = await fetchNotes();
        set({ status: 'ready', error: null, snapshot });
      } catch (e) {
        if (get().status !== 'ready') set({ status: 'error', error: message(e) });
      } finally {
        inflight = null;
      }
    })()),

  ensureLoaded: async () => {
    if (get().status !== 'ready') await get().load();
    const { status, snapshot } = get();
    return status === 'ready' ? snapshot : null;
  },

  setNote: async (apartment, code, change) => {
    const key = pendingKey(apartment, code);
    if (get().pending.has(key)) return { ok: false, error: 'A change of this note is being saved' };
    const { dataset } = useDatasetStore.getState();
    if (blockedByReadOnly(get().snapshot, dataset.apartments, apartment, code, change))
      return { ok: false, error: 'The change would modify a read-only note' };
    const ofType = apartmentsOfType(dataset.apartments, apartment);
    const before = get().snapshot;
    const previous = typeEntries(before, ofType, code);

    set((s) => ({
      snapshot: applyNoteChange(s.snapshot, dataset.apartments, apartment, code, change),
      pending: new Set(s.pending).add(key),
    }));
    const done = () =>
      set((s) => {
        const pending = new Set(s.pending);
        pending.delete(key);
        return { pending };
      });

    try {
      const { entries } = await saveNote({
        lottery: dataset.meta.lottery,
        building: apartment.building,
        unit: apartment.number,
        code,
        change,
      });
      set((s) => ({ snapshot: replaceTypeNotes(s.snapshot, ofType, code, entries) }));
      const after = get().snapshot;
      const changed = ofType.filter(
        (a) => noteAnswer(before, a.id, code) !== noteAnswer(after, a.id, code),
      ).length;
      return { ok: true, changed, typeSize: ofType.length };
    } catch (e) {
      // Roll back this note on this plan type only; other notes may have changed meanwhile.
      set((s) => ({ snapshot: replaceTypeNotes(s.snapshot, ofType, code, previous) }));
      return { ok: false, error: message(e) };
    } finally {
      done();
    }
  },
}));

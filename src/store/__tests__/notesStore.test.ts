import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { noteState } from '@/domain/notes';
import { activateDataset } from '@/store/actions';
import { useNotesStore } from '@/store/notesStore';
import {
  emptyNotes,
  emptyNotesPayload,
  FIXTURE_SOURCE,
  fixtureDataset,
} from '@/test/fixtures/dataset';

const T5C = fixtureDataset.apartments.filter((a) => a.planType === 'T-T5C');
const [first, second] = T5C;
if (!first || !second) throw new Error('fixture has no T-T5C apartments');
const notes = () => useNotesStore.getState();
const wire = (id: string, appliesToPlanType: boolean, code = 'view_type') => {
  const [building = '', unit = ''] = id.split('-');
  return { building, unit: Number(unit), code, appliesToPlanType, readOnly: false, value: null };
};

/** A fetch whose PUT answers wait until `release()` is called. */
function deferredApi(body: unknown, status = 200) {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((r) => (release = r));
  const fetchMock = vi.fn<typeof fetch>(async () => {
    await gate;
    return new Response(JSON.stringify(body), { status });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, release };
}

beforeEach(() => {
  activateDataset(fixtureDataset, { kind: 'database', ...FIXTURE_SOURCE });
  useNotesStore.setState({
    status: 'ready',
    error: null,
    snapshot: emptyNotes(),
    pending: new Set(),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('notesStore.load', () => {
  it('loads once for concurrent calls and records errors without throwing', async () => {
    useNotesStore.setState({ status: 'idle' });
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(new Response(JSON.stringify(emptyNotesPayload))),
    );
    vi.stubGlobal('fetch', fetchMock);
    await Promise.all([notes().load(), notes().load()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(notes().status).toBe('ready');
    expect(notes().snapshot.kinds).toHaveLength(2);

    useNotesStore.setState({ status: 'idle' });
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() => Promise.resolve(new Response('', { status: 503 }))),
    );
    await notes().load();
    expect(notes().status).toBe('error');
    expect(notes().error).toMatch(/503/);
    expect(await notes().ensureLoaded()).toBeNull();
  });
});

describe('notesStore.setNote', () => {
  it('shows a type-wide change at once, then what the server stored', async () => {
    const api = deferredApi({ planType: 'T-T5C', notes: T5C.map((a) => wire(a.id, true)) });
    const saving = notes().setNote(first, 'view_type', { checked: true, appliesToPlanType: true });

    // Optimistic: the whole type, and the note is pending.
    expect(T5C.every((a) => noteState(notes().snapshot, a.id, 'view_type') === 'type')).toBe(true);
    expect(notes().pending.has('T-T5C|view_type')).toBe(true);
    // A second click on the same note and type waits for the first.
    expect(
      await notes().setNote(second, 'view_type', { checked: false, appliesToPlanType: false }),
    ).toMatchObject({ ok: false });

    api.release();
    expect(await saving).toEqual({ ok: true, changed: T5C.length, typeSize: T5C.length });
    expect(notes().pending.size).toBe(0);
    expect(api.fetchMock).toHaveBeenCalledWith(
      `/api/projects/2181/apartments/${first.building}/${first.number}/notes/view_type`,
      expect.objectContaining({ method: 'PUT' }),
    );
  });

  it('replaces the optimistic state with the server answer', async () => {
    // The server knows better (e.g. another tab changed it): only `second` keeps the note.
    const api = deferredApi({ planType: 'T-T5C', notes: [wire(second.id, false)] });
    const saving = notes().setNote(first, 'view_type', { checked: true, appliesToPlanType: false });
    api.release();
    await saving;
    expect(noteState(notes().snapshot, first.id, 'view_type')).toBe('off');
    expect(noteState(notes().snapshot, second.id, 'view_type')).toBe('own');
  });

  it('rolls back this note on failure and leaves other notes alone', async () => {
    useNotesStore.setState({
      snapshot: {
        ...emptyNotes(),
        byApartment: new Map([[first.id, new Map([['garbage_chute', 'own' as const]])]]),
      },
    });
    const api = deferredApi({ error: 'down' }, 503);
    const saving = notes().setNote(first, 'view_type', { checked: true, appliesToPlanType: true });
    expect(noteState(notes().snapshot, second.id, 'view_type')).toBe('type');
    api.release();
    expect(await saving).toMatchObject({ ok: false });
    expect(T5C.every((a) => noteState(notes().snapshot, a.id, 'view_type') === 'off')).toBe(true);
    expect(noteState(notes().snapshot, first.id, 'garbage_chute')).toBe('own');
    expect(notes().pending.size).toBe(0);
  });
});

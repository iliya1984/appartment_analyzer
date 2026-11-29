import { describe, expect, it, vi } from 'vitest';
import { fetchNotes, NOTES_URL, NotesError, saveNote } from '@/data/remote/notes';
import { noteState } from '@/domain/notes';
import { emptyNotesPayload } from '@/test/fixtures/dataset';

const answer = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

describe('fetchNotes', () => {
  it('builds a snapshot keyed by apartment id', async () => {
    const fetchImpl = answer({
      ...emptyNotesPayload,
      notes: [
        {
          building: 'D15',
          unit: 7,
          code: 'open_view',
          appliesToPlanType: true,
          readOnly: false,
          value: null,
        },
      ],
    });
    const snapshot = await fetchNotes({ fetchImpl });
    expect(NOTES_URL).toBe('/api/notes');
    expect(fetchImpl).toHaveBeenCalledWith('/api/notes', expect.anything());
    expect(snapshot.kinds.map((k) => k.code)).toEqual(['garbage_chute', 'open_view']);
    expect(noteState(snapshot, 'D15-7', 'open_view')).toBe('type');
    expect(noteState(snapshot, 'D15-7', 'garbage_chute')).toBe('off');
  });

  it('rejects an HTTP error, no response and a malformed payload', async () => {
    await expect(fetchNotes({ fetchImpl: answer({ error: 'x' }, 503) })).rejects.toThrow(
      /answered 503/,
    );
    await expect(
      fetchNotes({ fetchImpl: vi.fn<typeof fetch>(() => Promise.reject(new Error('down'))) }),
    ).rejects.toBeInstanceOf(NotesError);
    await expect(fetchNotes({ fetchImpl: answer({ kinds: 'x' }) })).rejects.toThrow(
      /Unexpected notes/,
    );
  });
});

describe('saveNote', () => {
  it('PUTs the change as JSON and returns the plan type entries', async () => {
    const fetchImpl = answer({
      planType: 'T-T5C',
      notes: [
        {
          building: 'D15',
          unit: 7,
          code: 'open_view',
          appliesToPlanType: false,
          readOnly: false,
          value: null,
        },
      ],
    });
    const res = await saveNote(
      {
        lottery: 2181,
        building: 'D15',
        unit: 7,
        code: 'open_view',
        change: { checked: true, appliesToPlanType: false },
      },
      { fetchImpl },
    );
    expect(res).toEqual({
      planType: 'T-T5C',
      entries: [
        {
          apartmentId: 'D15-7',
          code: 'open_view',
          appliesToPlanType: false,
          readOnly: false,
          value: null,
        },
      ],
    });
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe('/api/projects/2181/apartments/D15/7/notes/open_view');
    expect(init).toMatchObject({
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checked: true, appliesToPlanType: false }),
    });
  });

  it('rejects a failed save', async () => {
    const input = {
      lottery: 2181,
      building: 'D15',
      unit: 7,
      code: 'open_view',
      change: { checked: true, appliesToPlanType: false },
    };
    await expect(saveNote(input, { fetchImpl: answer({ error: 'x' }, 404) })).rejects.toThrow(
      /answered 404/,
    );
    await expect(saveNote(input, { fetchImpl: answer({ planType: 1 }) })).rejects.toBeInstanceOf(
      NotesError,
    );
  });
});

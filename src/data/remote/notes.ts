import {
  buildNotesSnapshot,
  type NoteChange,
  type NoteEntry,
  type NotesSnapshot,
} from '@/domain/notes';
import { noteChangePayloadSchema, notesPayloadSchema, toNoteEntry } from '@/domain/notesPayload';

/** The API (server/app.mjs), next to the SPA. In development Vite proxies /api. */
const API = `${import.meta.env.BASE_URL}api`;
export const NOTES_URL = `${API}/notes`;
const TIMEOUT_MS = 15_000;

export class NotesError extends Error {
  override name = 'NotesError';
}

export interface NotesRequestOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

async function request(url: string, init: RequestInit, timeoutMs: number, fetchImpl: typeof fetch) {
  let res: Response;
  try {
    res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    throw new NotesError(`No response from ${url}: ${e instanceof Error ? e.message : ''}`);
  }
  if (!res.ok) throw new NotesError(`${url} answered ${res.status}`);
  try {
    return (await res.json()) as unknown;
  } catch {
    throw new NotesError(`${url} did not return JSON`);
  }
}

/** Loads the note kinds and the default project's notes. Throws NotesError. */
export async function fetchNotes({
  fetchImpl = fetch,
  timeoutMs = TIMEOUT_MS,
}: NotesRequestOptions = {}): Promise<NotesSnapshot> {
  const body = await request(
    NOTES_URL,
    { headers: { Accept: 'application/json' } },
    timeoutMs,
    fetchImpl,
  );
  const parsed = notesPayloadSchema.safeParse(body);
  if (!parsed.success)
    throw new NotesError(`Unexpected notes from ${NOTES_URL}: ${parsed.error.message}`);
  return buildNotesSnapshot(parsed.data.kinds, parsed.data.notes.map(toNoteEntry));
}

export interface SaveNoteInput {
  lottery: number;
  building: string;
  unit: number;
  code: string;
  change: NoteChange;
}

/**
 * Saves one checkbox change. Resolves with the note on every apartment of the apartment's plan
 * type, as stored. Throws NotesError.
 */
export async function saveNote(
  { lottery, building, unit, code, change }: SaveNoteInput,
  { fetchImpl = fetch, timeoutMs = TIMEOUT_MS }: NotesRequestOptions = {},
): Promise<{ planType: string; entries: NoteEntry[] }> {
  const url = `${API}/projects/${lottery}/apartments/${encodeURIComponent(building)}/${unit}/notes/${encodeURIComponent(code)}`;
  const body = await request(
    url,
    {
      method: 'PUT',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(change),
    },
    timeoutMs,
    fetchImpl,
  );
  const parsed = noteChangePayloadSchema.safeParse(body);
  if (!parsed.success) throw new NotesError(`Unexpected answer from ${url}`);
  return { planType: parsed.data.planType, entries: parsed.data.notes.map(toNoteEntry) };
}

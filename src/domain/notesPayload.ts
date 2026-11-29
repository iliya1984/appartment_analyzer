import { z } from 'zod';
import type { NoteEntry, NoteKind } from './notes';

/** One checked note as the API sends it (server/repository.mjs). */
const noteEntrySchema = z.object({
  building: z.string().min(1),
  unit: z.number().int().positive(),
  code: z.string().min(1),
  appliesToPlanType: z.boolean(),
  /** Locked in the database (apartment_note.is_read_only). */
  readOnly: z.boolean(),
  /** Optional text stored with the note (apartment_note.value). */
  value: z.string().nullable(),
});

type WireEntry = z.infer<typeof noteEntrySchema>;

/** Same id as domain/dataset.ts: `<building>-<unit>`. */
export const toNoteEntry = (e: WireEntry): NoteEntry => ({
  apartmentId: `${e.building}-${e.unit}`,
  code: e.code,
  appliesToPlanType: e.appliesToPlanType,
  readOnly: e.readOnly,
  value: e.value,
});

/** GET /api/notes. */
export const notesPayloadSchema = z.object({
  kinds: z.array(z.object({ code: z.string().min(1), label: z.string().min(1) })),
  notes: z.array(noteEntrySchema),
}) satisfies z.ZodType<{ kinds: NoteKind[]; notes: WireEntry[] }>;

/** PUT /api/projects/:lottery/apartments/:building/:unit/notes/:code. */
export const noteChangePayloadSchema = z.object({
  planType: z.string().min(1),
  notes: z.array(noteEntrySchema),
});

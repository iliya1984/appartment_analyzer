import { z } from 'zod';
import { BALCONY_DIRECTIONS, type ProjectMeta, type RawRow } from './types';

/** Zod 4 numbers already reject NaN and ±Infinity. */
const finite = z.number();

/** One apartment row (see RawRow), as the API and the workbook parser produce it. */
export const rawRowSchema = z.tuple([
  z.string().min(1),
  finite,
  finite,
  z.string().min(3),
  z.string(),
  finite,
  finite.positive(),
  finite.positive(),
  finite,
  finite,
  finite,
  z.union([z.literal(0), z.literal(1)]),
  finite.nullable(),
  z.string(),
  z.string(),
  // balconyDirection: optional, so rows of the old 15-element shape still parse.
  z.enum(BALCONY_DIRECTIONS).nullable().optional(),
  // airDirections (0–4): optional for the same reason.
  z.number().int().min(0).max(4).nullable().optional(),
  // parking1, parking2 (spot numbers) and parkingFloor ("-1", "-2,-1"): optional too.
  z.number().int().positive().nullable().optional(),
  z.number().int().positive().nullable().optional(),
  z.string().nullable().optional(),
]);

const projectMetaSchema = z.object({
  dev: z.string(),
  lottery: z.number().int().positive(),
  base: finite.positive(),
  file: z.string(),
});

/** Where the database copy came from (the ETL's last load). */
export interface DatabaseSourceInfo {
  city: string | null;
  compoundNo: number | null;
  sourceFile: string;
  sourceSha256: string;
  /** ISO timestamp of the ETL load. */
  loadedAt: string;
}

/**
 * The read API's dataset response (GET /api/dataset, server/app.mjs): the shape of the old
 * apartments.data.ts (META + RAW) plus the source of the load.
 */
export interface DatasetPayload {
  meta: ProjectMeta;
  rows: RawRow[];
  source: DatabaseSourceInfo;
}

export const datasetPayloadSchema = z.object({
  meta: projectMetaSchema,
  rows: z.array(rawRowSchema).min(1),
  source: z.object({
    city: z.string().nullable(),
    compoundNo: z.number().int().nullable(),
    sourceFile: z.string(),
    sourceSha256: z.string(),
    loadedAt: z.iso.datetime(),
  }),
}) satisfies z.ZodType<DatasetPayload>;

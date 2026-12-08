/**
 * Parking-floor sheets: where each spot number is drawn on the rendered parking sheets
 * (sheets.generated.json, made by `npm run parking:build` from data/files/parking/*.pdf).
 * Validated with Zod so a bad regeneration fails loudly in tests instead of in the UI.
 * Only the lazily loaded parking map imports this module.
 */
import { z } from 'zod';
import generatedJson from './sheets.generated.json';

const point = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]);

export const parkingSheetsSchema = z.record(
  z.string().regex(/^\d+\/-\d+$/),
  z.object({
    /** Image name in resources/parking_rendered (without .webp). */
    image: z.string().min(1),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    /** A marker's radius, as a fraction of the image width. */
    radius: z.number().positive(),
    /** Spot number → centre of the number on the image (fractions of width and height). */
    spots: z.record(z.string().regex(/^\d+$/), point),
  }),
);

export type ParkingSheets = z.infer<typeof parkingSheetsSchema>;
export type ParkingSheet = ParkingSheets[string];

export const parkingSheets: ParkingSheets = parkingSheetsSchema.parse(generatedJson);

/** The key of a plot's parking level ("211/-1"). */
export const parkingSheetKey = (plot: number, floor: number) => `${plot}/${floor}`;

/** The sheet of a plot's parking level, or null when there is none. */
export const parkingSheet = (plot: number, floor: number): ParkingSheet | null =>
  parkingSheets[parkingSheetKey(plot, floor)] ?? null;

import { z } from 'zod';
import {
  CATEGORY_FILTERS,
  DEFAULT_FILTERS,
  type Filters,
  type FlagFilter,
  ROOM_FILTERS,
  type RoomsFilter,
} from './filters';
import { parseTypeQuery } from './search';
import { isSortField, type SortField, type SortSpec } from './sort';
import { BALCONY_DIRECTIONS } from './types';

/**
 * The preferred-apartments views ("תצוגת דירות מועדפות" dropdown). They are configured in
 * config/preferred-views.json, which the API serves at /api/preferred-views (read on every
 * request, so an edit shows up on the next page load).
 */
export interface PreferredView {
  id: string;
  label: string;
  /** Every filter and the sort; applying the view replaces the current ones with this object. */
  filters: Filters;
  /** The apartment-type search text that `filters.typeQuery` was parsed from. */
  typeQueryText: string;
}

const FLAGS: readonly FlagFilter[] = ['garden', 'pent', 'top', 'starred'];

const roomsSchema = z
  .number()
  .refine((n): n is RoomsFilter => (ROOM_FILTERS as readonly number[]).includes(n), {
    error: `rooms must be one of ${ROOM_FILTERS.join(', ')}`,
  });

const sortLevelSchema = z.strictObject({
  field: z.string().refine((f): f is SortField => isSortField(f), {
    error: 'unknown sort field (use a sort field or "note:<code>")',
  }),
  dir: z.enum(['asc', 'desc']),
});

/** Only what the view sets; everything else is the default (no filter). Unknown keys are errors. */
const viewFiltersSchema = z.strictObject({
  budgetMin: z.number().nonnegative().optional(),
  budgetMax: z.number().nonnegative().optional(),
  rooms: z.array(roomsSchema).optional(),
  floorMin: z.number().nullable().optional(),
  floorMax: z.number().nullable().optional(),
  buildings: z.array(z.string().min(1)).optional(),
  category: z.enum(CATEGORY_FILTERS).optional(),
  flags: z.array(z.enum(FLAGS)).optional(),
  storageFloors: z.array(z.string().min(1)).optional(),
  balconyDirections: z.array(z.enum(BALCONY_DIRECTIONS)).optional(),
  typeQuery: z.string().optional(),
  notes: z.record(z.string().min(1), z.array(z.string().min(1))).optional(),
  sort: z.array(sortLevelSchema).min(1).optional(),
});

const viewSchema = z.strictObject({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1),
  filters: viewFiltersSchema.default({}),
});

/** The file: `views` in menu order; other top-level keys (e.g. `_help`) are ignored. */
const fileSchema = z.object({ views: z.array(z.unknown()) });

export interface ParsedPreferredViews {
  views: PreferredView[];
  /** One line per view left out (invalid or a repeated id), or for an invalid file. */
  errors: string[];
}

const describe = (e: z.ZodError) =>
  e.issues.map((i) => `${i.path.join('.') || '(view)'}: ${i.message}`).join('; ');

/** Builds the views of the config file. Invalid views are left out and reported in `errors`. */
export function parsePreferredViews(json: unknown): ParsedPreferredViews {
  const file = fileSchema.safeParse(json);
  if (!file.success) return { views: [], errors: [`The file needs a "views" list`] };
  const views: PreferredView[] = [];
  const errors: string[] = [];
  const ids = new Set<string>();
  file.data.views.forEach((raw, i) => {
    const parsed = viewSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push(`View ${i + 1}: ${describe(parsed.error)}`);
      return;
    }
    const { id, label, filters: v } = parsed.data;
    if (ids.has(id)) {
      errors.push(`View ${i + 1}: the id "${id}" is used by an earlier view`);
      return;
    }
    ids.add(id);
    const typeQueryText = v.typeQuery?.trim() ?? '';
    const d = DEFAULT_FILTERS;
    const filters: Filters = Object.freeze<Filters>({
      budgetMin: v.budgetMin ?? d.budgetMin,
      budgetMax: v.budgetMax ?? d.budgetMax,
      rooms: (v.rooms as RoomsFilter[] | undefined) ?? d.rooms,
      floorMin: v.floorMin ?? d.floorMin,
      floorMax: v.floorMax ?? d.floorMax,
      buildings: v.buildings ?? d.buildings,
      category: v.category ?? d.category,
      flags: v.flags ?? d.flags,
      storageFloors: v.storageFloors ?? d.storageFloors,
      balconyDirections: v.balconyDirections ?? d.balconyDirections,
      typeQuery: parseTypeQuery(typeQueryText),
      notes: v.notes ?? d.notes,
      sort: (v.sort as SortSpec | undefined) ?? d.sort,
    });
    views.push({ id, label, filters, typeQueryText });
  });
  return { views, errors };
}

/** The view the filters are exactly (applied and still unchanged), or null. */
export const preferredViewOf = (f: Filters, views: readonly PreferredView[]): string | null =>
  views.find((v) => v.filters === f)?.id ?? null;

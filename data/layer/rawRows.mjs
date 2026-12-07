/**
 * Database records → the site's dataset payload.
 *
 * The site builds its dataset from `RawRow` tuples and a `ProjectMeta` (src/domain/types.ts), the
 * same shape the old generated `apartments.data.ts` had. This is the inverse of the ETL transform:
 * transform(workbook) → records → toDatasetPayload(records) gives back the workbook's rows.
 */

/**
 * @typedef {[string, number, number, string, string, number, number, number, number, number, number, 0 | 1, number | null, string, string, ('N' | 'E' | 'S' | 'W' | null)?, (number | null)?, (number | null)?, (number | null)?, (string | null)?]} RawRow
 *   [building, plot, unit, planType, saleType, floor, rooms, area, outdoor, storageArea, parking,
 *    target, price, storageNo, storageFloor, balconyDirection, airDirections, parking1, parking2,
 *    parkingFloor]
 *   balconyDirection and airDirections (the count, 0-4) were added later and are optional, so
 *   15-element rows (the old shape) still load. So are parking1 / parking2 (the spot numbers) and
 *   parkingFloor ("-1", or one level per spot: "-2,-1").
 *
 * @typedef {object} DatasetPayload
 * @property {{ dev: string, lottery: number, base: number, file: string }} meta
 * @property {RawRow[]} rows  in workbook order
 * @property {{ city: string | null, compoundNo: number | null, sourceFile: string, sourceSha256: string, loadedAt: string }} source
 */

/**
 * @param {{ project: Record<string, any>, buildings: Record<string, any>[], apartments: Record<string, any>[] }} records
 *   as returned by TargetAdapter.readProject()
 * @returns {DatasetPayload}
 */
export function toDatasetPayload({ project, buildings, apartments }) {
  const plot = new Map(buildings.map((b) => [b.code, b.plot]));
  const rows = apartments.map((a) => {
    const p = plot.get(a.building_code);
    if (p === undefined) throw new Error(`apartment ${a.building_code}-${a.unit_no}: no building`);
    return /** @type {RawRow} */ ([
      a.building_code,
      p,
      a.unit_no,
      a.plan_type,
      a.sale_type,
      a.floor,
      a.rooms,
      a.area,
      a.outdoor_area,
      a.storage_area,
      a.parking,
      a.is_target_price ? 1 : 0,
      a.price ?? null,
      a.storage_no ?? '',
      a.storage_floor ?? '',
      a.balcony_direction ?? null,
      a.air_directions ?? null,
      a.parking_1 ?? null,
      a.parking_2 ?? null,
      a.parking_floor ?? null,
    ]);
  });
  return {
    meta: {
      dev: project.developer,
      lottery: project.lottery_no,
      base: project.base_price_per_sqm,
      file: project.source_file,
    },
    rows,
    source: {
      city: project.city ?? null,
      compoundNo: project.compound_no ?? null,
      sourceFile: project.source_file,
      sourceSha256: project.source_sha256,
      loadedAt: new Date(project.loaded_at).toISOString(),
    },
  };
}

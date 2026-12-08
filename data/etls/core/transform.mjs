/**
 * Transform: validates and normalizes the extracted workbook into a LoadSet (see model.mjs).
 *
 * Pure and deterministic (the load time is passed in), and database-neutral. Columns are found
 * by their header text, so reordering columns or adding new ones in Excel does not break a run.
 * Any error fails the whole run before the database is touched; warnings are reported and
 * stored nowhere else.
 *
 * Normalization matches the site (scripts/export_data.py + src/domain/dataset.ts): areas are
 * rounded to 2 decimals, prices to whole shekels, "כן"/"לא" become true/false, and a storage floor
 * such as "-2.00" becomes "-2".
 */

export const APARTMENTS_SHEET = 'דירות';
export const SUMMARY_SHEET = 'סיכום';

export class ValidationError extends Error {
  /** @param {string[]} errors */
  constructor(errors) {
    super(
      `The workbook has ${errors.length} error(s):\n${errors.map((e) => `  - ${e}`).join('\n')}`,
    );
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

/** Normalizes Hebrew punctuation variants (״ ׳ “ ’) and whitespace so labels compare reliably. */
export const normLabel = (v) =>
  String(v ?? '')
    .replace(/[״“”]/g, '"')
    .replace(/[׳’`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

const isBlank = (v) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '');

// ---- cell parsers: return the value or throw an Error with a short reason ----

const text = (v) => normLabel(v);

const number = (v) => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const s = String(v).replace(/[,₪\s]/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(s)) throw new Error(`"${String(v)}" is not a number`);
  return Number(s);
};

const integer = (v) => {
  const n = number(v);
  if (!Number.isInteger(n)) throw new Error(`"${String(v)}" is not a whole number`);
  return n;
};

const roundTo = (digits) => (v) => {
  const f = 10 ** digits;
  return Math.round(number(v) * f) / f;
};

const YES = new Set(['כן', 'true', '1']);
const NO = new Set(['לא', 'false', '0']);
const yesNo = (v) => {
  const s = normLabel(v).toLowerCase();
  if (YES.has(s)) return true;
  if (NO.has(s)) return false;
  throw new Error(`"${String(v)}" is not כן / לא`);
};

/** "-2.00" / -2 → "-2"; text such as "קרקע עליון" is kept (whitespace normalized). */
const storageFloor = (v) => {
  const s = normLabel(v);
  return /^-?\d+(\.0+)?$/.test(s) ? String(parseInt(s, 10)) : s;
};

/** Mirrors parseStorage() in src/domain/dataset.ts. */
const GROUND = 'קרקע';
export function splitStorageFloor(floor) {
  if (floor === '') return { storage_level: '', storage_sub: '' };
  const sub = floor.includes('עליון') ? 'עליון' : floor.includes('תחתון') ? 'תחתון' : '';
  if (floor.includes(GROUND)) return { storage_level: GROUND, storage_sub: sub };
  const level = parseInt(floor, 10);
  if (Number.isNaN(level)) throw new Error(`"${floor}" is not a storage floor`);
  return { storage_level: String(level), storage_sub: sub };
}

/** `missing`: the value used for an empty cell; without it the cell is required. */
const APARTMENT_COLUMNS = [
  { field: 'building_code', header: 'מספר/שם מבנה', parse: text },
  { field: 'plot', header: 'מספר מגרש בתב"ע', parse: integer },
  { field: 'unit_no', header: 'מספר דירה', parse: integer },
  { field: 'plan_type', header: 'טיפוס דירה (תשריט)', parse: text },
  { field: 'sale_type', header: 'טיפוס דירה מכר', parse: text, missing: '' },
  { field: 'floor', header: 'קומה', parse: integer },
  { field: 'rooms', header: 'מספר חדרים', parse: roundTo(1) },
  { field: 'area', header: 'שטח דירה (מ"ר)', parse: roundTo(2) },
  { field: 'outdoor_area', header: 'שטח מרפסת/גינה (מ"ר)', parse: roundTo(2), missing: 0 },
  { field: 'storage_area', header: 'שטח מחסן (מ"ר)', parse: roundTo(2), missing: 0 },
  { field: 'parking', header: 'מספר חניות', parse: integer, missing: 0 },
  { field: 'is_target_price', header: 'מכירה במסגרת מחיר מטרה', parse: yesNo },
  { field: 'price', header: 'מחיר דירה סופי (₪)', parse: roundTo(0), missing: null },
  { field: 'storage_no', header: 'מספר מחסן', parse: text, missing: '' },
  { field: 'storage_floor', header: 'קומת מחסן', parse: storageFloor, missing: '' },
];

const percent = (v) => {
  const s = normLabel(v);
  const n = s.endsWith('%') ? number(s.slice(0, -1)) / 100 : number(v);
  return Math.round((n > 1 ? n / 100 : n) * 10000) / 10000;
};

/** Key/value rows at the top of the summary sheet. */
const SUMMARY_KEYS = [
  { field: 'developer', label: 'שם קבלן/יזם', parse: text, required: true },
  { field: 'city', label: 'שם ישוב', parse: text },
  { field: 'compound_no', label: 'מספר מתחם', parse: integer },
  { field: 'lottery_no', label: "מס' הגרלה", parse: integer, required: true },
  { field: 'declared_units_total', label: 'מספר יח"ד במתחם', parse: integer },
  { field: 'declared_target_units', label: 'מספר יח"ד במחיר למשתכן', parse: integer },
  { field: 'declared_target_share', label: 'אחוז דירות מחיר למשתכן', parse: percent },
  {
    field: 'base_price_per_sqm',
    label: 'מחיר למ"ר כולל מע"מ בש"ח (ללא הנחה)',
    parse: roundTo(2),
    required: true,
  },
  {
    field: 'declared_target_area_total',
    label: 'סה"כ שטח דירות מחיר למשתכן במתחם (מ"ר)',
    parse: roundTo(2),
  },
];
const BUILDING_TABLE_HEADER = 'מבנה';
const TOTAL_LABEL = 'סה"כ';

function findSheet(extracted, name, errors) {
  const key = Object.keys(extracted.sheets).find((k) => normLabel(k) === name);
  if (key === undefined) {
    errors.push(`sheet "${name}" not found (sheets: ${Object.keys(extracted.sheets).join(', ')})`);
    return null;
  }
  return extracted.sheets[key];
}

function parseApartments(sheet, errors, warnings) {
  const want = new Map(APARTMENT_COLUMNS.map((c) => [normLabel(c.header), c]));
  const headerIdx = sheet.rows
    .slice(0, 10)
    .findIndex((r) => r.some((v) => normLabel(v) === normLabel(APARTMENT_COLUMNS[0].header)));
  if (headerIdx < 0) {
    errors.push(
      `${APARTMENTS_SHEET}: header row not found (looked for "${APARTMENT_COLUMNS[0].header}")`,
    );
    return [];
  }
  /** @type {Map<string, number>} field → column index */
  const index = new Map();
  sheet.rows[headerIdx].forEach((v, j) => {
    const label = normLabel(v);
    if (label === '') return;
    const spec = want.get(label);
    if (spec) index.set(spec.field, j);
    else warnings.push(`${APARTMENTS_SHEET}: column "${label}" is not loaded`);
  });
  const missingCols = APARTMENT_COLUMNS.filter((c) => !index.has(c.field));
  if (missingCols.length) {
    errors.push(
      `${APARTMENTS_SHEET}: missing column(s): ${missingCols.map((c) => `"${c.header}"`).join(', ')}`,
    );
    return [];
  }

  const out = [];
  sheet.rows.slice(headerIdx + 1).forEach((cells, i) => {
    const rowNo = sheet.firstRow + headerIdx + 1 + i;
    if (cells.every(isBlank)) return;
    const rec = { source_row: rowNo };
    let ok = true;
    for (const c of APARTMENT_COLUMNS) {
      const v = cells[/** @type {number} */ (index.get(c.field))];
      if (isBlank(v)) {
        if ('missing' in c) rec[c.field] = c.missing;
        else {
          errors.push(`${APARTMENTS_SHEET} row ${rowNo}: "${c.header}" is empty`);
          ok = false;
        }
        continue;
      }
      try {
        rec[c.field] = c.parse(v);
      } catch (e) {
        errors.push(`${APARTMENTS_SHEET} row ${rowNo}: "${c.header}": ${e.message}`);
        ok = false;
      }
    }
    if (!ok) return;
    try {
      Object.assign(rec, splitStorageFloor(rec.storage_floor));
    } catch (e) {
      errors.push(`${APARTMENTS_SHEET} row ${rowNo}: "קומת מחסן": ${e.message}`);
      return;
    }
    const where = `${APARTMENTS_SHEET} row ${rowNo} (${rec.building_code}-${rec.unit_no})`;
    if (rec.area <= 0) errors.push(`${where}: area must be positive`);
    if (rec.rooms <= 0) errors.push(`${where}: rooms must be positive`);
    if (rec.price !== null && rec.price <= 0) errors.push(`${where}: price must be positive`);
    if (rec.is_target_price && rec.price === null)
      errors.push(`${where}: a target-price apartment needs a price`);
    out.push(rec);
  });
  return out;
}

function parseSummary(sheet, errors, warnings) {
  const project = Object.fromEntries(SUMMARY_KEYS.map((k) => [k.field, null]));
  const byLabel = new Map(SUMMARY_KEYS.map((k) => [normLabel(k.label), k]));
  /** @type {{ code: string, declared_units: number|null, declared_target_share: number|null, declared_avg_area: number|null }[]} */
  const buildings = [];
  let inTable = false;
  sheet.rows.forEach((cells, i) => {
    const rowNo = sheet.firstRow + i;
    const label = normLabel(cells[0]);
    if (label === '') return;
    if (label === BUILDING_TABLE_HEADER) {
      inTable = true;
      return;
    }
    if (inTable) {
      if (label.startsWith(TOTAL_LABEL)) {
        inTable = false;
        return;
      }
      const opt = (v, parse, what) => {
        if (isBlank(v)) return null;
        try {
          return parse(v);
        } catch (e) {
          warnings.push(`${SUMMARY_SHEET} row ${rowNo}: ${what}: ${e.message} (ignored)`);
          return null;
        }
      };
      buildings.push({
        code: label,
        declared_units: opt(cells[1], integer, 'units'),
        declared_target_share: opt(cells[2], percent, 'target share'),
        declared_avg_area: opt(cells[3], roundTo(2), 'average area'),
      });
      return;
    }
    const key = byLabel.get(label);
    if (!key || isBlank(cells[1])) return;
    try {
      project[key.field] = key.parse(cells[1]);
    } catch (e) {
      (key.required ? errors : warnings).push(
        `${SUMMARY_SHEET} row ${rowNo}: "${key.label}": ${e.message}`,
      );
    }
  });
  for (const k of SUMMARY_KEYS)
    if (k.required && project[k.field] === null)
      errors.push(`${SUMMARY_SHEET}: "${k.label}" is missing`);
  return { project, buildings };
}

function buildBuildings(lotteryNo, apartments, summaryBuildings, errors, warnings) {
  /** @type {Map<string, { plots: Set<number>, units: number }>} */
  const seen = new Map();
  for (const a of apartments) {
    const b = seen.get(a.building_code) ?? { plots: new Set(), units: 0 };
    b.plots.add(a.plot);
    b.units += 1;
    seen.set(a.building_code, b);
  }
  const declared = new Map(summaryBuildings.map((b) => [b.code, b]));
  for (const code of declared.keys())
    if (!seen.has(code))
      warnings.push(`${SUMMARY_SHEET}: building ${code} has no apartments (skipped)`);

  // Summary order first, then buildings that only appear in the apartments sheet.
  const order = [
    ...summaryBuildings.map((b) => b.code).filter((c) => seen.has(c)),
    ...[...seen.keys()].filter((c) => !declared.has(c)),
  ];
  return order.map((code, i) => {
    const s = /** @type {{ plots: Set<number>, units: number }} */ (seen.get(code));
    const d = declared.get(code);
    if (s.plots.size > 1)
      errors.push(`building ${code} has more than one plot: ${[...s.plots].join(', ')}`);
    if (!d) warnings.push(`${SUMMARY_SHEET}: building ${code} is not in the building table`);
    else if (d.declared_units !== null && d.declared_units !== s.units)
      warnings.push(
        `building ${code}: the summary says ${d.declared_units} units, the apartments sheet has ${s.units}`,
      );
    return {
      lottery_no: lotteryNo,
      code,
      plot: [...s.plots][0],
      display_order: i + 1,
      units: s.units,
      declared_units: d?.declared_units ?? null,
      declared_target_share: d?.declared_target_share ?? null,
      declared_avg_area: d?.declared_avg_area ?? null,
    };
  });
}

/**
 * @param {import('./extract.mjs').Extracted} extracted
 * @param {{ loadedAt: Date }} options
 * @returns {import('../../layer/model.mjs').LoadSet}
 * @throws {ValidationError}
 */
export function transform(extracted, { loadedAt }) {
  const errors = [];
  const warnings = [];
  const aptSheet = findSheet(extracted, APARTMENTS_SHEET, errors);
  const sumSheet = findSheet(extracted, SUMMARY_SHEET, errors);
  const parsed = aptSheet ? parseApartments(aptSheet, errors, warnings) : [];
  const summary = sumSheet ? parseSummary(sumSheet, errors, warnings) : null;
  if (aptSheet && parsed.length === 0 && errors.length === 0)
    errors.push(`${APARTMENTS_SHEET}: no apartment rows`);

  const firstRow = new Map();
  for (const a of parsed) {
    const key = `${a.building_code}-${a.unit_no}`;
    const prev = firstRow.get(key);
    if (prev !== undefined)
      errors.push(`apartment ${key} appears twice (rows ${prev} and ${a.source_row})`);
    else firstRow.set(key, a.source_row);
  }
  const storage = new Map();
  for (const a of parsed) {
    if (a.storage_no === '') continue;
    const key = `${a.building_code}|${a.storage_no}`;
    const prev = storage.get(key);
    if (prev)
      warnings.push(
        `building ${a.building_code}: storage ${a.storage_no} is assigned to apartments ${prev} and ${a.unit_no}`,
      );
    else storage.set(key, a.unit_no);
  }

  // Collect every error (including building checks) so one run reports all of them.
  const lotteryNo = /** @type {number} */ (summary?.project.lottery_no);
  const buildings = buildBuildings(lotteryNo, parsed, summary?.buildings ?? [], errors, warnings);
  if (errors.length || !summary) throw new ValidationError(errors);

  const targets = parsed.filter((a) => a.is_target_price).length;
  const p = summary.project;
  if (p.declared_units_total !== null && p.declared_units_total !== parsed.length)
    warnings.push(
      `the summary says ${p.declared_units_total} units, the apartments sheet has ${parsed.length}`,
    );
  if (p.declared_target_units !== null && p.declared_target_units !== targets)
    warnings.push(
      `the summary says ${p.declared_target_units} target-price units, the apartments sheet has ${targets}`,
    );

  // The plot is stored once per building, not on every apartment.
  const apartments = parsed.map((a) => {
    const { plot, ...rest } = a;
    void plot;
    // balcony_direction, the air_* and the parking_* columns come from other sources
    // (core/balconies.mjs, core/airDirections.mjs, core/parking.mjs), applied by the pipeline.
    return {
      lottery_no: lotteryNo,
      ...rest,
      balcony_direction: null,
      air_east: null,
      air_west: null,
      air_north: null,
      air_south: null,
      air_directions: null,
      parking_1: null,
      parking_2: null,
      parking_floor: null,
    };
  });
  return {
    project: {
      ...p,
      lottery_no: lotteryNo,
      source_file: extracted.fileName,
      source_sha256: extracted.sha256,
      loaded_at: loadedAt,
    },
    buildings,
    apartments,
    warnings,
  };
}

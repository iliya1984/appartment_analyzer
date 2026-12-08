/**
 * The ETL's logical, database-neutral schema.
 *
 * Every target adapter (adapters/<name>/) turns these table specs into its own DDL and maps the
 * logical column types below to native types. Nothing in core/ knows which database is used, so
 * moving to another database means writing one adapter, not touching extract or transform.
 *
 * Logical column types:
 *   integer   { unsigned? }          whole number (fits 32 bits)
 *   decimal   { precision, scale }   exact decimal, read back as a JS number
 *   string    { length }             short text (Hebrew included, UTF-8)
 *   text                             long text
 *   boolean                          true / false
 *   timestamp                        UTC instant with millisecond precision (JS Date)
 *
 * Bump SCHEMA_VERSION whenever a table or column changes. Adapters refuse to load into a schema
 * of another version until it is recreated (`npm run etl -- --recreate`); all data in these
 * tables comes from the workbook, so recreating loses nothing that a rerun does not restore.
 *
 * USER_TABLES (below) hold what people enter on the site (apartment notes). They cannot be
 * restored from the workbook, so they have their own USER_SCHEMA_VERSION, are never dropped by
 * --recreate, and change only through additive migrations.
 */
export const SCHEMA_VERSION = 4;
export const USER_SCHEMA_VERSION = 3;

const col = (name, type, extra = {}) => ({ name, type, nullable: false, ...extra });
const int = (name, extra) => col(name, 'integer', extra);
const uint = (name, extra) => col(name, 'integer', { unsigned: true, ...extra });
const dec = (name, precision, scale, extra) => col(name, 'decimal', { precision, scale, ...extra });
const str = (name, length, extra) => col(name, 'string', { length, ...extra });
const nullable = { nullable: true };

/** @typedef {{ name: string, type: string, nullable: boolean, unsigned?: boolean, precision?: number, scale?: number, length?: number, autoIncrement?: boolean, default?: boolean | number | string }} Column */
/** @typedef {{ columns: string[], references: string, referencedColumns: string[], onDelete?: 'cascade' }} ForeignKey */
/** @typedef {{ name: string, description: string, columns: Column[], primaryKey: string[], foreignKeys?: ForeignKey[], indexes?: { name: string, columns: string[] }[] }} Table */

/** @type {Table[]} In creation order (parents before children). */
export const TABLES = [
  {
    name: 'schema_info',
    description: 'Key/value facts about the schema itself (schema_version).',
    columns: [str('name', 64), str('value', 255)],
    primaryKey: ['name'],
  },
  {
    name: 'project',
    description: 'One row per lottery, from the "סיכום" sheet. declared_* are the sheet values.',
    columns: [
      uint('lottery_no'),
      uint('compound_no', nullable),
      str('developer', 200),
      str('city', 100, nullable),
      uint('declared_units_total', nullable),
      uint('declared_target_units', nullable),
      dec('declared_target_share', 5, 4, nullable),
      dec('base_price_per_sqm', 10, 2),
      dec('declared_target_area_total', 10, 2, nullable),
      str('source_file', 255),
      str('source_sha256', 64),
      col('loaded_at', 'timestamp'),
    ],
    primaryKey: ['lottery_no'],
  },
  {
    name: 'building',
    description:
      'One row per building. units is counted from the apartments; declared_* come from the summary table.',
    columns: [
      uint('lottery_no'),
      str('code', 8),
      uint('plot'),
      uint('display_order'),
      uint('units'),
      uint('declared_units', nullable),
      dec('declared_target_share', 5, 4, nullable),
      dec('declared_avg_area', 7, 2, nullable),
    ],
    primaryKey: ['lottery_no', 'code'],
    foreignKeys: [
      {
        columns: ['lottery_no'],
        references: 'project',
        referencedColumns: ['lottery_no'],
        onDelete: 'cascade',
      },
    ],
  },
  {
    name: 'apartment',
    description:
      'One row per apartment, from the "דירות" sheet (normalized like the site does). ' +
      'balcony_direction: N / E / S / W from data/files/balcony_directions.csv, null when unknown. ' +
      'air_east / air_west / air_north / air_south (open to that direction) and air_directions ' +
      '(how many, 0-4): from data/files/almogim_2181_air_directions_v.csv, null when unknown. ' +
      'parking_1 / parking_2 (spot numbers) and parking_floor (the level, "-1"; one per spot when ' +
      'they differ, "-2,-1"): from data/files/parking/parking_info.csv, null when unknown.',
    columns: [
      uint('lottery_no'),
      str('building_code', 8),
      uint('unit_no'),
      uint('source_row'),
      str('plan_type', 16),
      str('sale_type', 8),
      int('floor'),
      dec('rooms', 3, 1),
      dec('area', 7, 2),
      dec('outdoor_area', 7, 2),
      uint('parking'),
      col('is_target_price', 'boolean'),
      uint('price', nullable),
      str('storage_no', 16),
      dec('storage_area', 6, 2),
      str('storage_floor', 32),
      str('storage_level', 8),
      str('storage_sub', 8),
      str('balcony_direction', 1, nullable),
      col('air_east', 'boolean', nullable),
      col('air_west', 'boolean', nullable),
      col('air_north', 'boolean', nullable),
      col('air_south', 'boolean', nullable),
      uint('air_directions', nullable),
      uint('parking_1', nullable),
      uint('parking_2', nullable),
      str('parking_floor', 16, nullable),
    ],
    primaryKey: ['lottery_no', 'building_code', 'unit_no'],
    foreignKeys: [
      {
        columns: ['lottery_no', 'building_code'],
        references: 'building',
        referencedColumns: ['lottery_no', 'code'],
        onDelete: 'cascade',
      },
    ],
    indexes: [{ name: 'ix_apartment_plan_type', columns: ['lottery_no', 'plan_type'] }],
  },
  {
    name: 'etl_run',
    description: 'Audit log: one row per ETL run that reached the database.',
    columns: [
      uint('id', { autoIncrement: true }),
      col('started_at', 'timestamp'),
      col('finished_at', 'timestamp', nullable),
      str('source_file', 255),
      str('source_sha256', 64),
      str('target', 32),
      str('status', 16),
      uint('lottery_no', nullable),
      uint('buildings', nullable),
      uint('apartments', nullable),
      col('message', 'text', nullable),
    ],
    primaryKey: ['id'],
  },
];

/**
 * Tables written by the site (through the API), not by the ETL. Created if missing by
 * ensureSchema(), kept by --recreate.
 *
 * apartment_note deliberately has no foreign key to apartment: the ETL replaces a project by
 * deleting and reinserting its apartments, which would cascade into (or be blocked by) the
 * notes. A note whose apartment is gone is kept and ignored when read (data/layer/notes.mjs).
 *
 * @type {Table[]}
 */
export const USER_TABLES = [
  {
    name: 'note_kind',
    description: 'Catalogue of apartment notes (data/layer/noteKinds.mjs): the description shown.',
    columns: [str('code', 32), str('label', 200), uint('display_order'), col('active', 'boolean')],
    primaryKey: ['code'],
  },
  {
    name: 'apartment_note',
    description:
      'One row per apartment and checked note. applies_to_plan_type: true for every apartment of the plan type. ' +
      'is_read_only: the site may not change the note (set by hand in the database). ' +
      'value: optional text shown with the note (set in the database).',
    columns: [
      uint('lottery_no'),
      str('building_code', 8),
      uint('unit_no'),
      str('note_code', 32),
      col('applies_to_plan_type', 'boolean'),
      str('plan_type', 16),
      col('updated_at', 'timestamp'),
      col('is_read_only', 'boolean', { default: false }),
      str('value', 500, nullable),
    ],
    primaryKey: ['lottery_no', 'building_code', 'unit_no', 'note_code'],
    foreignKeys: [{ columns: ['note_code'], references: 'note_kind', referencedColumns: ['code'] }],
    indexes: [
      { name: 'ix_apartment_note_type', columns: ['lottery_no', 'note_code', 'plan_type'] },
    ],
  },
];

/**
 * Additive migrations of USER_TABLES, one per USER_SCHEMA_VERSION step. ensureSchema() applies
 * those above the database's user_schema_version, in order, without touching existing rows; a
 * database that is newer than this code is refused. Each added column must have a default (or be
 * nullable), so existing rows stay valid.
 *
 * @type {{ version: number, description: string, addColumns: { table: string, column: string }[] }[]}
 */
export const USER_MIGRATIONS = [
  {
    version: 2,
    description: 'apartment_note.is_read_only (locked notes cannot be changed on the site)',
    addColumns: [{ table: 'apartment_note', column: 'is_read_only' }],
  },
  {
    version: 3,
    description: 'apartment_note.value (optional text shown with the note)',
    addColumns: [{ table: 'apartment_note', column: 'value' }],
  },
];

/** The tables a load set fills, parent first, keyed by their LoadSet property. */
export const DATA_TABLES = /** @type {const} */ ([
  ['project', 'project'],
  ['buildings', 'building'],
  ['apartments', 'apartment'],
]);

/** @param {string} name */
export function tableSpec(name) {
  const t = TABLES.find((x) => x.name === name) ?? USER_TABLES.find((x) => x.name === name);
  if (!t) throw new Error(`Unknown table "${name}"`);
  return t;
}

/** Columns an adapter writes on insert (auto-increment ones are generated by the database). */
export const insertColumns = (table) => table.columns.filter((c) => !c.autoIncrement);

/**
 * Converts a value read back from a database to its canonical JS form, so every adapter's
 * readProject() returns identical objects: booleans as true/false, numbers as numbers,
 * timestamps as Date.
 */
export function fromDb(column, value) {
  if (value === null || value === undefined) return null;
  switch (column.type) {
    case 'boolean':
      return value === true || value === 1 || value === '1';
    case 'integer':
    case 'decimal':
      return typeof value === 'number' ? value : Number(value);
    case 'timestamp':
      return value instanceof Date ? value : new Date(value);
    default:
      return String(value);
  }
}

/** Picks the table's columns from a database row, converted by fromDb. */
export function recordFromDb(table, row) {
  return Object.fromEntries(table.columns.map((c) => [c.name, fromDb(c, row[c.name])]));
}

/**
 * @typedef {object} LoadSet
 * The database-neutral result of transform(): exactly what one run writes.
 * @property {Record<string, unknown>} project    one `project` row
 * @property {Record<string, unknown>[]} buildings  `building` rows, in display order
 * @property {Record<string, unknown>[]} apartments `apartment` rows, in workbook order
 * @property {string[]} warnings                    non-fatal findings (summary mismatches etc.)
 * @property {{ codes: string[], rows: import('./notes.mjs').NoteRow[] }} [computedNotes]
 *   notes the ETL computes (e.g. view_type, data/etls/core/viewType.mjs): replaceProject() replaces
 *   all the project's apartment_note rows of these note codes with `rows`, in the same transaction.
 *   Without it the notes are not touched.
 */

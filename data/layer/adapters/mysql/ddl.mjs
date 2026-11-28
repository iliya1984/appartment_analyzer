/**
 * MySQL DDL generated from the logical schema in data/layer/model.mjs.
 * This file and ./index.mjs are the only MySQL-specific code in the ETL.
 */
import { TABLES } from '../../model.mjs';

/** Database and table names are interpolated into SQL, so only plain identifiers are allowed. */
export function assertIdentifier(name) {
  if (!/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(name))
    throw new Error(`Invalid MySQL identifier "${name}"`);
  return name;
}

export const q = (name) => `\`${assertIdentifier(name)}\``;

/** Logical type → MySQL type. */
const TYPES = {
  integer: (c) => (c.unsigned ? 'INT UNSIGNED' : 'INT'),
  decimal: (c) => `DECIMAL(${c.precision},${c.scale})`,
  string: (c) => `VARCHAR(${c.length})`,
  text: () => 'TEXT',
  boolean: () => 'BOOLEAN',
  timestamp: () => 'DATETIME(3)',
};

export function columnType(c) {
  const map = TYPES[c.type];
  if (!map) throw new Error(`No MySQL mapping for logical type "${c.type}"`);
  return map(c);
}

export function createTableSql(t) {
  const lines = t.columns.map(
    (c) =>
      `  ${q(c.name)} ${columnType(c)} ${c.nullable ? 'NULL' : 'NOT NULL'}${c.autoIncrement ? ' AUTO_INCREMENT' : ''}`,
  );
  lines.push(`  PRIMARY KEY (${t.primaryKey.map(q).join(', ')})`);
  for (const ix of t.indexes ?? [])
    lines.push(`  KEY ${q(ix.name)} (${ix.columns.map(q).join(', ')})`);
  (t.foreignKeys ?? []).forEach((fk, i) =>
    lines.push(
      `  CONSTRAINT ${q(`fk_${t.name}_${i + 1}`)} FOREIGN KEY (${fk.columns.map(q).join(', ')}) ` +
        `REFERENCES ${q(fk.references)} (${fk.referencedColumns.map(q).join(', ')})` +
        (fk.onDelete === 'cascade' ? ' ON DELETE CASCADE' : ''),
    ),
  );
  return (
    `CREATE TABLE IF NOT EXISTS ${q(t.name)} (\n${lines.join(',\n')}\n) ` +
    'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci'
  );
}

/**
 * Convenience views for querying in Workbench; a new adapter defines its own.
 * v_apartment adds the fields the site derives in src/domain/dataset.ts (id, kind, rooms bucket,
 * price per m²). v_building_check puts the summary sheet's declared figures next to the ones
 * computed from the apartments (the sheet's average area is over target-price apartments only).
 */
export const VIEWS = [
  {
    name: 'v_apartment',
    sql: `CREATE OR REPLACE VIEW \`v_apartment\` AS
SELECT
  CONCAT(a.building_code, '-', a.unit_no) AS apartment_id,
  a.lottery_no, a.building_code, b.plot, a.unit_no, a.plan_type, a.sale_type, a.floor,
  a.rooms, LEAST(6, FLOOR(a.rooms)) AS rooms_bucket,
  CASE SUBSTRING(a.plan_type, 3, 1) WHEN 'G' THEN 'G' WHEN 'P' THEN 'P' ELSE 'T' END AS kind,
  a.area, a.outdoor_area, a.parking, a.is_target_price, a.price,
  ROUND(a.price / a.area, 2) AS price_per_sqm,
  a.storage_no, a.storage_area, a.storage_floor, a.storage_level, a.storage_sub, a.source_row
FROM apartment a
JOIN building b ON b.lottery_no = a.lottery_no AND b.code = a.building_code`,
  },
  {
    name: 'v_building_check',
    sql: `CREATE OR REPLACE VIEW \`v_building_check\` AS
SELECT
  b.lottery_no, b.code, b.plot, b.units, b.declared_units,
  SUM(a.is_target_price) AS target_units,
  ROUND(SUM(a.is_target_price) / COUNT(*), 4) AS target_share, b.declared_target_share,
  ROUND(AVG(CASE WHEN a.is_target_price THEN a.area END), 2) AS avg_target_area,
  b.declared_avg_area
FROM building b
JOIN apartment a ON a.lottery_no = b.lottery_no AND a.building_code = b.code
GROUP BY b.lottery_no, b.code, b.plot, b.units, b.declared_units, b.declared_target_share,
  b.declared_avg_area, b.display_order
ORDER BY b.lottery_no, b.display_order`,
  },
];

export const createStatements = () => TABLES.map(createTableSql);
export const dropStatements = () => [
  ...VIEWS.map((v) => `DROP VIEW IF EXISTS ${q(v.name)}`),
  ...[...TABLES].reverse().map((t) => `DROP TABLE IF EXISTS ${q(t.name)}`),
];

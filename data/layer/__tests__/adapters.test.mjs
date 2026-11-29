/**
 * Runs the adapter contract against every adapter.
 * MySQL needs a running server, so it only runs with ETL_TEST_MYSQL=1 (`npm run etl:test:mysql`),
 * against a throwaway database "<MYSQL_DATABASE>_test" that is dropped afterwards.
 */
import { describe, expect, it } from 'vitest';
import { createTarget } from '../adapters/index.mjs';
import {
  addColumnSql,
  createTableSql,
  assertIdentifier,
  dropStatements,
} from '../adapters/mysql/ddl.mjs';
import { loadConfig } from '../../etls/config.mjs';
import { TABLES, USER_TABLES, tableSpec } from '../model.mjs';
import { NoteReadOnlyError } from '../notes.mjs';
import { realLoadSet } from '../../etls/__tests__/helpers.mjs';
import { defineAdapterContract } from './adapterContract.mjs';

defineAdapterContract('memory', () => createTarget('memory'));

describe('memory open() (read side)', () => {
  it('fails before anything was loaded, then reads', async () => {
    const target = await createTarget('memory');
    await expect(target.open()).rejects.toThrow(/ensureSchema/);
    await target.ensureSchema({});
    await target.replaceProject(realLoadSet());
    await target.open();
    expect((await target.readProject(2181))?.buildings).toHaveLength(15);
  });
});

const mysqlEnabled = process.env.ETL_TEST_MYSQL === '1';
if (mysqlEnabled) {
  const { mysql } = loadConfig().adapters;
  defineAdapterContract(
    'mysql',
    () => createTarget('mysql', { ...mysql, database: `${mysql.database}_test` }),
    {
      cleanup: (target) => /** @type {any} */ (target).dropDatabase(),
    },
  );

  describe('mysql open() (read side)', () => {
    const database = `${mysql.database}_open_test`;

    it('reads what another connection loaded, without creating anything', async () => {
      const writer = await createTarget('mysql', { ...mysql, database });
      await writer.ensureSchema({ recreate: true });
      await writer.replaceProject(realLoadSet());
      const reader = await createTarget('mysql', { ...mysql, database });
      try {
        await reader.open();
        expect((await reader.readProject(2181))?.apartments).toHaveLength(406);
      } finally {
        await reader.close();
        await /** @type {any} */ (writer).dropDatabase();
        await writer.close();
      }
    });

    it('migrates notes schema v1 in place (is_read_only, value) and enforces locked notes', async () => {
      const db = `${mysql.database}_migrate_test`;
      const writer = await createTarget('mysql', { ...mysql, database: db });
      const { default: mysql2 } = await import('mysql2/promise');
      /** @type {import('mysql2/promise').Connection | undefined} */
      let conn;
      try {
        await writer.ensureSchema({ recreate: true });
        await writer.replaceProject(realLoadSet());
        conn = await mysql2.createConnection({ ...mysql, database: db });
        // Back to v1: no is_read_only column, one stored note.
        await conn.query('ALTER TABLE apartment_note DROP COLUMN is_read_only, DROP COLUMN value');
        await conn.query("UPDATE schema_info SET value = '1' WHERE name = 'user_schema_version'");
        await conn.query(
          'INSERT INTO apartment_note (lottery_no, building_code, unit_no, note_code, applies_to_plan_type, plan_type, updated_at) ' +
            "SELECT lottery_no, building_code, unit_no, 'view_type', FALSE, plan_type, NOW(3) FROM apartment " +
            "WHERE lottery_no = 2181 AND building_code = 'D15' ORDER BY unit_no LIMIT 1",
        );

        await writer.ensureSchema({});
        const [[info]] = /** @type {any} */ (
          await conn.query("SELECT value FROM schema_info WHERE name = 'user_schema_version'")
        );
        expect(info.value).toBe('3');
        const { notes } = await writer.readNotes(2181);
        expect(notes).toHaveLength(1);
        expect(notes[0]?.is_read_only).toBe(false);
        expect(notes[0]?.value).toBeNull();

        const [note] = notes;
        if (!note) throw new Error('no note');
        await conn.query("UPDATE apartment_note SET value = 'צפון'");
        // A rewrite (own → type-wide) keeps the value.
        await writer.changeNote({
          lotteryNo: 2181,
          buildingCode: note.building_code,
          unitNo: note.unit_no,
          noteCode: 'view_type',
          checked: true,
          appliesToPlanType: true,
        });
        const typeWide = (await writer.readNotes(2181)).notes;
        expect(
          typeWide.find((n) => n.building_code === note.building_code && n.unit_no === note.unit_no)
            ?.value,
        ).toBe('צפון');
        await writer.changeNote({
          lotteryNo: 2181,
          buildingCode: note.building_code,
          unitNo: note.unit_no,
          noteCode: 'view_type',
          checked: true,
          appliesToPlanType: false,
        });
        await conn.query('UPDATE apartment_note SET is_read_only = TRUE');
        expect((await writer.readNotes(2181)).notes[0]?.is_read_only).toBe(true);
        await expect(
          writer.changeNote({
            lotteryNo: 2181,
            buildingCode: note.building_code,
            unitNo: note.unit_no,
            noteCode: 'view_type',
            checked: false,
            appliesToPlanType: false,
          }),
        ).rejects.toThrow(NoteReadOnlyError);
        expect((await writer.readNotes(2181)).notes).toHaveLength(1); // rolled back, kept

        // A newer notes schema than this code is refused.
        await conn.query("UPDATE schema_info SET value = '99' WHERE name = 'user_schema_version'");
        await expect(writer.ensureSchema({})).rejects.toThrow(/notes schema version 99/);
      } finally {
        await conn?.end();
        await /** @type {any} */ (writer).dropDatabase();
        await writer.close();
      }
    });

    it('refuses a database that does not exist instead of creating it', async () => {
      const reader = await createTarget('mysql', { ...mysql, database: `${database}_missing` });
      await expect(reader.open()).rejects.toThrow(/has no ETL schema/);
      await reader.close();
    });
  });
} else {
  describe('TargetAdapter contract: mysql', () => {
    it.skip('runs with `npm run etl:test:mysql` (needs the MySQL server)', () => {});
  });
}

describe('logical schema', () => {
  it('has a primary key, unique column names and valid foreign keys on every table', () => {
    for (const t of [...TABLES, ...USER_TABLES]) {
      const names = t.columns.map((c) => c.name);
      expect(new Set(names).size).toBe(names.length);
      for (const k of t.primaryKey) expect(names).toContain(k);
      for (const fk of t.foreignKeys ?? []) {
        const parent = tableSpec(fk.references);
        expect(fk.referencedColumns).toEqual(parent.primaryKey);
        fk.columns.forEach((c, i) => {
          const child = t.columns.find((x) => x.name === c);
          const ref = parent.columns.find((x) => x.name === fk.referencedColumns[i]);
          expect({ ...child, name: '' }).toEqual({ ...ref, name: '' }); // same type both sides
        });
      }
    }
  });
});

describe('MySQL DDL', () => {
  it('maps logical types and keys', () => {
    const sql = createTableSql(tableSpec('apartment'));
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS `apartment`');
    expect(sql).toContain('`floor` INT NOT NULL');
    expect(sql).toContain('`rooms` DECIMAL(3,1) NOT NULL');
    expect(sql).toContain('`is_target_price` BOOLEAN NOT NULL');
    expect(sql).toContain('`price` INT UNSIGNED NULL');
    expect(sql).toContain('PRIMARY KEY (`lottery_no`, `building_code`, `unit_no`)');
    expect(sql).toContain(
      'FOREIGN KEY (`lottery_no`, `building_code`) REFERENCES `building` (`lottery_no`, `code`) ON DELETE CASCADE',
    );
    expect(createTableSql(tableSpec('etl_run'))).toContain(
      '`id` INT UNSIGNED NOT NULL AUTO_INCREMENT',
    );
  });

  it('keeps the user tables out of the --recreate drop list, and notes free of apartment FKs', () => {
    const drops = dropStatements().join('\n');
    expect(drops).toContain('DROP TABLE IF EXISTS `apartment`');
    expect(drops).not.toContain('`apartment_note`');
    expect(drops).not.toContain('`note_kind`');
    const notes = createTableSql(tableSpec('apartment_note'));
    expect(notes).toContain('PRIMARY KEY (`lottery_no`, `building_code`, `unit_no`, `note_code`)');
    expect(notes).toContain('REFERENCES `note_kind` (`code`)');
    expect(notes).not.toContain('REFERENCES `apartment`');
    expect(notes).not.toContain('ON DELETE CASCADE');
    expect(notes).toContain('`is_read_only` BOOLEAN NOT NULL DEFAULT FALSE');
    expect(addColumnSql(tableSpec('apartment_note'), 'is_read_only')).toBe(
      'ALTER TABLE `apartment_note` ADD COLUMN `is_read_only` BOOLEAN NOT NULL DEFAULT FALSE',
    );
  });

  it('only accepts plain identifiers', () => {
    expect(assertIdentifier('appartment_analyzer')).toBe('appartment_analyzer');
    expect(() => assertIdentifier('x`; DROP DATABASE y')).toThrow('Invalid MySQL identifier');
  });
});

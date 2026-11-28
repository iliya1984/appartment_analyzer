/**
 * Runs the adapter contract against every adapter.
 * MySQL needs a running server, so it only runs with ETL_TEST_MYSQL=1 (`npm run etl:test:mysql`),
 * against a throwaway database "<MYSQL_DATABASE>_test" that is dropped afterwards.
 */
import { describe, expect, it } from 'vitest';
import { createTarget } from '../adapters/index.mjs';
import { createTableSql, assertIdentifier } from '../adapters/mysql/ddl.mjs';
import { loadConfig } from '../../etls/config.mjs';
import { TABLES, tableSpec } from '../model.mjs';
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
    for (const t of TABLES) {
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

  it('only accepts plain identifiers', () => {
    expect(assertIdentifier('appartment_analyzer')).toBe('appartment_analyzer');
    expect(() => assertIdentifier('x`; DROP DATABASE y')).toThrow('Invalid MySQL identifier');
  });
});

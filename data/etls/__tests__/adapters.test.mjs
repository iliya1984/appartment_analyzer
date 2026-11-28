/**
 * Runs the adapter contract against every adapter.
 * MySQL needs a running server, so it only runs with ETL_TEST_MYSQL=1 (`npm run etl:test:mysql`),
 * against a throwaway database "<MYSQL_DATABASE>_test" that is dropped afterwards.
 */
import { describe, expect, it } from 'vitest';
import { createTarget } from '../adapters/index.mjs';
import { createTableSql, assertIdentifier } from '../adapters/mysql/ddl.mjs';
import { loadConfig } from '../config.mjs';
import { TABLES, tableSpec } from '../core/model.mjs';
import { defineAdapterContract } from './adapterContract.mjs';

defineAdapterContract('memory', () => createTarget('memory'));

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

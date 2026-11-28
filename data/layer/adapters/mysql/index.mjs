/**
 * MySQL target adapter (MySQL 8.x, driver: mysql2).
 */
import mysql from 'mysql2/promise';
import {
  DATA_TABLES,
  SCHEMA_VERSION,
  insertColumns,
  recordFromDb,
  tableSpec,
} from '../../model.mjs';
import { VIEWS, assertIdentifier, createStatements, dropStatements, q } from './ddl.mjs';

const CHUNK = 500;

/**
 * @param {{ host?: string, port?: number, user?: string, password?: string, database?: string }} config
 * @returns {import('../index.mjs').TargetAdapter}
 */
export function createMysqlTarget(config = {}) {
  const database = assertIdentifier(config.database ?? 'appartment_analyzer');
  const connection = {
    host: config.host ?? '127.0.0.1',
    port: config.port ?? 3306,
    user: config.user ?? 'root',
    password: config.password ?? '',
    timezone: 'Z', // DATETIME values are UTC
    decimalNumbers: true, // DECIMAL → number, not string
    charset: 'utf8mb4',
  };
  /** @type {import('mysql2/promise').Pool | null} */
  let pool = null;

  const db = () => {
    if (!pool) throw new Error('mysql target: call ensureSchema() first');
    return pool;
  };

  async function insertRows(conn, tableName, rows) {
    const t = tableSpec(tableName);
    const cols = insertColumns(t);
    const sql = `INSERT INTO ${q(t.name)} (${cols.map((c) => q(c.name)).join(', ')}) VALUES ?`;
    for (let i = 0; i < rows.length; i += CHUNK) {
      const values = rows.slice(i, i + CHUNK).map((r) => cols.map((c) => r[c.name] ?? null));
      await conn.query(sql, [values]);
    }
  }

  return {
    name: 'mysql',

    async ensureSchema({ recreate = false } = {}) {
      const admin = await mysql.createConnection(connection);
      try {
        await admin.query(
          `CREATE DATABASE IF NOT EXISTS ${q(database)} CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
        );
      } finally {
        await admin.end();
      }
      pool ??= mysql.createPool({ ...connection, database, connectionLimit: 4 });

      if (recreate) for (const sql of dropStatements()) await pool.query(sql);
      const [found] = await pool.query("SHOW TABLES LIKE 'schema_info'");
      if (/** @type {unknown[]} */ (found).length) {
        const [rows] = await pool.query(
          "SELECT value FROM schema_info WHERE name = 'schema_version'",
        );
        const version = /** @type {{ value: string }[]} */ (rows)[0]?.value;
        if (version !== undefined && version !== String(SCHEMA_VERSION))
          throw new Error(
            `Database "${database}" has ETL schema version ${version}, this ETL needs ${SCHEMA_VERSION}. ` +
              'Rerun with --recreate (the tables are rebuilt from the workbook).',
          );
      }
      for (const sql of createStatements()) await pool.query(sql);
      for (const v of VIEWS) await pool.query(v.sql);
      await pool.query(
        "INSERT INTO schema_info (name, value) VALUES ('schema_version', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)",
        [String(SCHEMA_VERSION)],
      );
    },

    async open() {
      pool ??= mysql.createPool({ ...connection, database, connectionLimit: 4 });
      let version;
      try {
        const [rows] = await pool.query(
          "SELECT value FROM schema_info WHERE name = 'schema_version'",
        );
        version = /** @type {{ value: string }[]} */ (rows)[0]?.value;
      } catch (e) {
        await this.close();
        const code = /** @type {{ code?: string }} */ (e).code;
        if (code === 'ER_BAD_DB_ERROR' || code === 'ER_NO_SUCH_TABLE')
          throw new Error(`Database "${database}" has no ETL schema. Run "npm run etl" first.`);
        throw e;
      }
      if (version !== String(SCHEMA_VERSION)) {
        await this.close();
        throw new Error(
          `Database "${database}" has ETL schema version ${version}, expected ${SCHEMA_VERSION}. ` +
            'Run "npm run etl -- --recreate".',
        );
      }
    },

    async replaceProject(set) {
      const conn = await db().getConnection();
      try {
        await conn.beginTransaction();
        // building and apartment rows go with it (ON DELETE CASCADE).
        await conn.query('DELETE FROM project WHERE lottery_no = ?', [set.project.lottery_no]);
        for (const [prop, table] of DATA_TABLES)
          await insertRows(conn, table, prop === 'project' ? [set.project] : set[prop]);
        await conn.commit();
      } catch (e) {
        await conn.rollback();
        throw e;
      } finally {
        conn.release();
      }
      return { buildings: set.buildings.length, apartments: set.apartments.length };
    },

    async readProject(lotteryNo) {
      const read = async (table, order) => {
        const [rows] = await db().query(
          `SELECT * FROM ${q(table)} WHERE lottery_no = ?${order ? ` ORDER BY ${q(order)}` : ''}`,
          [lotteryNo],
        );
        const spec = tableSpec(table);
        return /** @type {object[]} */ (rows).map((r) => recordFromDb(spec, r));
      };
      const [project] = await read('project');
      if (!project) return null;
      return {
        project,
        buildings: await read('building', 'display_order'),
        apartments: await read('apartment', 'source_row'),
      };
    },

    async startRun(run) {
      const [res] = await db().query(
        "INSERT INTO etl_run (started_at, source_file, source_sha256, target, status) VALUES (?, ?, ?, ?, 'running')",
        [run.started_at, run.source_file, run.source_sha256, run.target],
      );
      return /** @type {{ insertId: number }} */ (res).insertId;
    },

    async finishRun(id, result) {
      const allowed = ['finished_at', 'status', 'lottery_no', 'buildings', 'apartments', 'message'];
      const keys = Object.keys(result).filter((k) => allowed.includes(k));
      if (!keys.length) return;
      await db().query(
        `UPDATE etl_run SET ${keys.map((k) => `${q(k)} = ?`).join(', ')} WHERE id = ?`,
        [...keys.map((k) => result[k]), id],
      );
    },

    async listRuns(limit = 20) {
      const [rows] = await db().query('SELECT * FROM etl_run ORDER BY id DESC LIMIT ?', [limit]);
      const spec = tableSpec('etl_run');
      return /** @type {object[]} */ (rows).map((r) => recordFromDb(spec, r));
    },

    /** Test helper: drops the whole database. Never called by the CLI. */
    async dropDatabase() {
      await db().query(`DROP DATABASE IF EXISTS ${q(database)}`);
    },

    async close() {
      await pool?.end();
      pool = null;
    },
  };
}

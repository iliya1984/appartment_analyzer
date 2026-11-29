/**
 * MySQL target adapter (MySQL 8.x, driver: mysql2).
 */
import mysql from 'mysql2/promise';
import {
  DATA_TABLES,
  SCHEMA_VERSION,
  USER_MIGRATIONS,
  USER_SCHEMA_VERSION,
  insertColumns,
  recordFromDb,
  tableSpec,
} from '../../model.mjs';
import { NOTE_KINDS } from '../../noteKinds.mjs';
import { NoteNotFoundError, effectiveNotes, planNoteChange } from '../../notes.mjs';
import {
  VIEWS,
  addColumnSql,
  assertIdentifier,
  createStatements,
  dropStatements,
  q,
} from './ddl.mjs';

const CHUNK = 500;

/**
 * @param {import('mysql2/promise').Pool} pool
 * @param {string} name
 */
async function readInfo(pool, name) {
  const [rows] = await pool.query('SELECT value FROM schema_info WHERE name = ?', [name]);
  return /** @type {{ value: string }[]} */ (rows)[0]?.value;
}

/** A missing notes table means the database predates the notes: say how to add them. */
function notesTablesHint(e) {
  const code = /** @type {{ code?: string }} */ (e).code;
  return code === 'ER_NO_SUCH_TABLE'
    ? new Error('The notes tables are missing. Run "npm run etl" to create them.', { cause: e })
    : e;
}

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

      // The notes tables are never dropped (not even by --recreate), so an older notes schema is
      // migrated in place (USER_MIGRATIONS) and a newer one is refused. Its version lives in
      // schema_info, which --recreate drops, so it is read first.
      const [userFound] = await pool.query("SHOW TABLES LIKE 'apartment_note'");
      /** @type {typeof USER_MIGRATIONS} */
      let migrations = [];
      if (/** @type {unknown[]} */ (userFound).length) {
        const [infoFound] = await pool.query("SHOW TABLES LIKE 'schema_info'");
        const stored = /** @type {unknown[]} */ (infoFound).length
          ? await readInfo(pool, 'user_schema_version')
          : undefined;
        const userVersion = stored === undefined ? 1 : Number(stored);
        if (!Number.isInteger(userVersion) || userVersion > USER_SCHEMA_VERSION)
          throw new Error(
            `Database "${database}" has notes schema version ${stored}, this code needs ${USER_SCHEMA_VERSION}. ` +
              'The notes tables hold user data: migrate them, do not drop them.',
          );
        migrations = USER_MIGRATIONS.filter((m) => m.version > userVersion).sort(
          (a, b) => a.version - b.version,
        );
      }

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
      for (const m of migrations)
        for (const { table, column } of m.addColumns) {
          // Idempotent, in case a migration ran but its version was not recorded.
          const [cols] = await pool.query(`SHOW COLUMNS FROM ${q(table)} LIKE ?`, [column]);
          if (!(/** @type {unknown[]} */ (cols).length))
            await pool.query(addColumnSql(tableSpec(table), column));
        }
      for (const v of VIEWS) await pool.query(v.sql);
      await pool.query(
        'INSERT INTO schema_info (name, value) VALUES (?, ?), (?, ?) AS n ON DUPLICATE KEY UPDATE value = n.value',
        [
          'schema_version',
          String(SCHEMA_VERSION),
          'user_schema_version',
          String(USER_SCHEMA_VERSION),
        ],
      );
      await pool.query(
        'INSERT INTO note_kind (code, label, display_order, active) VALUES ? AS n ' +
          'ON DUPLICATE KEY UPDATE label = n.label, display_order = n.display_order, active = n.active',
        [NOTE_KINDS.map((k) => [k.code, k.label, k.display_order, k.active])],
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
        if (set.computedNotes?.codes.length) {
          await conn.query('DELETE FROM apartment_note WHERE lottery_no = ? AND note_code IN (?)', [
            set.project.lottery_no,
            set.computedNotes.codes,
          ]);
          await insertRows(conn, 'apartment_note', set.computedNotes.rows);
        }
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

    async readNotes(lotteryNo) {
      try {
        const [kinds] = await db().query(
          'SELECT * FROM note_kind WHERE active ORDER BY display_order, code',
        );
        const [apartments] = await db().query(
          'SELECT building_code, unit_no, plan_type FROM apartment WHERE lottery_no = ?',
          [lotteryNo],
        );
        const [rows] = await db().query('SELECT * FROM apartment_note WHERE lottery_no = ?', [
          lotteryNo,
        ]);
        const kindSpec = tableSpec('note_kind');
        const noteSpec = tableSpec('apartment_note');
        return {
          kinds: /** @type {object[]} */ (kinds).map((r) => recordFromDb(kindSpec, r)),
          notes: effectiveNotes(
            /** @type {any[]} */ (rows).map((r) => recordFromDb(noteSpec, r)),
            /** @type {any[]} */ (apartments),
          ),
        };
      } catch (e) {
        throw notesTablesHint(e);
      }
    },

    async changeNote(change) {
      const { lotteryNo, buildingCode, unitNo, noteCode } = change;
      const conn = await db().getConnection();
      try {
        await conn.beginTransaction();
        const [found] = await conn.query(
          'SELECT building_code, unit_no, plan_type FROM apartment WHERE lottery_no = ? AND building_code = ? AND unit_no = ?',
          [lotteryNo, buildingCode, unitNo],
        );
        const apartment = /** @type {any[]} */ (found)[0];
        if (!apartment)
          throw new NoteNotFoundError(
            `No apartment ${buildingCode}-${unitNo} in lottery ${lotteryNo}`,
          );
        const [kinds] = await conn.query('SELECT code FROM note_kind WHERE code = ? AND active', [
          noteCode,
        ]);
        if (!(/** @type {unknown[]} */ (kinds).length))
          throw new NoteNotFoundError(`No note kind "${noteCode}"`);
        const [ofType] = await conn.query(
          'SELECT building_code, unit_no, plan_type FROM apartment WHERE lottery_no = ? AND plan_type = ?',
          [lotteryNo, apartment.plan_type],
        );
        // Locks this note's rows (and the gaps between them) until commit, so two quick clicks
        // on the same note cannot interleave.
        const [stored] = await conn.query(
          'SELECT * FROM apartment_note WHERE lottery_no = ? AND note_code = ? FOR UPDATE',
          [lotteryNo, noteCode],
        );
        const noteSpec = tableSpec('apartment_note');
        const plan = planNoteChange({
          apartment,
          apartmentsOfType: /** @type {any[]} */ (ofType),
          rows: /** @type {any[]} */ (stored).map((r) => recordFromDb(noteSpec, r)),
          change,
        });
        for (const k of plan.delete)
          await conn.query(
            'DELETE FROM apartment_note WHERE lottery_no = ? AND building_code = ? AND unit_no = ? AND note_code = ?',
            [lotteryNo, k.building_code, k.unit_no, noteCode],
          );
        if (plan.upsert.length)
          await conn.query(
            'INSERT INTO apartment_note (lottery_no, building_code, unit_no, note_code, applies_to_plan_type, plan_type, updated_at) ' +
              'VALUES ? AS n ON DUPLICATE KEY UPDATE applies_to_plan_type = n.applies_to_plan_type, ' +
              'plan_type = n.plan_type, updated_at = n.updated_at',
            [
              plan.upsert.map((r) => [
                r.lottery_no,
                r.building_code,
                r.unit_no,
                r.note_code,
                r.applies_to_plan_type,
                r.plan_type,
                r.updated_at,
              ]),
            ],
          );
        const [after] = await conn.query(
          'SELECT * FROM apartment_note WHERE lottery_no = ? AND note_code = ?',
          [lotteryNo, noteCode],
        );
        await conn.commit();
        return {
          planType: apartment.plan_type,
          notes: effectiveNotes(
            /** @type {any[]} */ (after).map((r) => recordFromDb(noteSpec, r)),
            /** @type {any[]} */ (ofType),
          ),
        };
      } catch (e) {
        await conn.rollback();
        throw notesTablesHint(e);
      } finally {
        conn.release();
      }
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

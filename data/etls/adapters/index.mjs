/**
 * Target adapters: the only database-specific code in the ETL.
 *
 * To support another database (PostgreSQL, SQLite, SQL Server…):
 *   1. add adapters/<name>/index.mjs exporting a factory `(config) => TargetAdapter`;
 *   2. map the logical column types of core/model.mjs to native types in its DDL;
 *   3. register it in ADAPTERS below and give it a config block in config.mjs;
 *   4. run the shared contract suite against it (__tests__/adapterContract.mjs).
 * Extract, transform, the pipeline and the CLI stay unchanged.
 *
 * @typedef {object} TargetAdapter
 * @property {string} name
 * @property {(options: { recreate?: boolean }) => Promise<void>} ensureSchema
 *   Creates the database (if the engine has one) and every table of core/model.mjs if missing.
 *   With recreate, drops the ETL tables first. Throws if an existing schema has another
 *   SCHEMA_VERSION.
 * @property {(set: import('../core/model.mjs').LoadSet) => Promise<{ buildings: number, apartments: number }>} replaceProject
 *   Atomically replaces everything stored for set.project.lottery_no with the load set: on any
 *   error nothing changes.
 * @property {(lotteryNo: number) => Promise<{ project: object, buildings: object[], apartments: object[] } | null>} readProject
 *   Reads a project back in canonical form (see recordFromDb), buildings by display_order and
 *   apartments by source_row. Also the basis for a future read API.
 * @property {(run: { started_at: Date, source_file: string, source_sha256: string, target: string }) => Promise<number>} startRun
 * @property {(id: number, result: object) => Promise<void>} finishRun
 * @property {(limit?: number) => Promise<object[]>} listRuns  newest first
 * @property {() => Promise<void>} close
 */

/** name → lazy factory, so an unused driver is never loaded. */
const ADAPTERS = {
  mysql: async () => (await import('./mysql/index.mjs')).createMysqlTarget,
  memory: async () => (await import('./memory.mjs')).createMemoryTarget,
};

export const adapterNames = () => Object.keys(ADAPTERS);

/**
 * @param {string} name
 * @param {object} [config] the adapter's own settings (e.g. connection details)
 * @returns {Promise<TargetAdapter>}
 */
export async function createTarget(name, config = {}) {
  const load = ADAPTERS[name];
  if (!load) throw new Error(`Unknown ETL target "${name}" (known: ${adapterNames().join(', ')})`);
  return (await load())(config);
}

/**
 * Data adapters: the only database-specific code. The ETL (data/etls) writes through them and the
 * read API (server/) reads through them.
 *
 * To support another database (PostgreSQL, SQLite, SQL Server…):
 *   1. add adapters/<name>/index.mjs exporting a factory `(config) => TargetAdapter`;
 *   2. map the logical column types of data/layer/model.mjs to native types in its DDL;
 *   3. register it in ADAPTERS below and give it a config block in data/etls/config.mjs and
 *      server/config.mjs;
 *   4. run the shared contract suite against it (data/layer/__tests__/adapterContract.mjs).
 * The ETL core, the API and the site stay unchanged.
 *
 * @typedef {object} TargetAdapter
 * @property {string} name
 * @property {() => Promise<void>} open
 *   Connects for reading only: no DDL, nothing is created. Throws if the database or the ETL
 *   schema is missing or has another SCHEMA_VERSION. The read API calls it instead of ensureSchema.
 * @property {(options: { recreate?: boolean }) => Promise<void>} ensureSchema
 *   Creates the database (if the engine has one) and every table of model.mjs if missing
 *   (TABLES and USER_TABLES), and upserts the note catalogue (noteKinds.mjs). With recreate,
 *   drops the ETL tables (TABLES) first; USER_TABLES are never dropped. Throws if an existing
 *   schema has another SCHEMA_VERSION or USER_SCHEMA_VERSION.
 * @property {(set: import('../model.mjs').LoadSet) => Promise<{ buildings: number, apartments: number }>} replaceProject
 *   Atomically replaces everything stored for set.project.lottery_no with the load set: on any
 *   error nothing changes. With set.computedNotes it also replaces the project's apartment_note
 *   rows of those note codes (the user's other notes are never touched).
 * @property {(lotteryNo: number) => Promise<{ project: object, buildings: object[], apartments: object[] } | null>} readProject
 *   Reads a project back in canonical form (see recordFromDb), buildings by display_order and
 *   apartments by source_row. The read API serves it.
 * @property {(lotteryNo: number) => Promise<{ kinds: import('../noteKinds.mjs').NoteKind[], notes: import('../notes.mjs').EffectiveNote[] }>} readNotes
 *   The note catalogue by display_order (active kinds only) and the project's notes as the site
 *   sees them (notes.mjs effectiveNotes over the current apartments).
 * @property {(change: import('../notes.mjs').NoteChange) => Promise<{ planType: string, notes: import('../notes.mjs').EffectiveNote[] }>} changeNote
 *   Applies one checkbox change atomically (notes.mjs planNoteChange) and returns the effective
 *   notes of that kind for every apartment of the apartment's plan type. Throws
 *   NoteNotFoundError for an unknown apartment or an unknown / inactive kind.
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
  if (!load)
    throw new Error(`Unknown data adapter "${name}" (known: ${adapterNames().join(', ')})`);
  return (await load())(config);
}

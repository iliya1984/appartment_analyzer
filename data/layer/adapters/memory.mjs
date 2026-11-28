/**
 * In-memory target: the reference implementation of the TargetAdapter contract.
 * Used by the tests and handy for trying the pipeline without a database. It enforces primary
 * keys, foreign keys and atomic replacement like a real database would.
 */
import { DATA_TABLES, SCHEMA_VERSION, TABLES, recordFromDb, tableSpec } from '../model.mjs';

const clone = (rows) => rows.map((r) => structuredClone(r));

export function createMemoryTarget() {
  /** @type {Map<string, object[]> | null} */
  let tables = null;
  let nextRunId = 1;

  const pk = (table, row) => JSON.stringify(table.primaryKey.map((c) => row[c]));

  function check(state) {
    for (const t of TABLES) {
      const rows = state.get(t.name) ?? [];
      const keys = new Set();
      for (const r of rows) {
        const k = pk(t, r);
        if (keys.has(k)) throw new Error(`${t.name}: duplicate primary key ${k}`);
        keys.add(k);
        for (const c of t.columns)
          if (!c.nullable && !c.autoIncrement && (r[c.name] === null || r[c.name] === undefined))
            throw new Error(`${t.name}.${c.name} may not be null`);
      }
      for (const fk of t.foreignKeys ?? []) {
        const parent = new Set(
          (state.get(fk.references) ?? []).map((p) =>
            JSON.stringify(fk.referencedColumns.map((c) => p[c])),
          ),
        );
        for (const r of rows)
          if (!parent.has(JSON.stringify(fk.columns.map((c) => r[c]))))
            throw new Error(`${t.name}: foreign key to ${fk.references} fails`);
      }
    }
  }

  const need = () => {
    if (!tables) throw new Error('memory target: call ensureSchema() first');
    return tables;
  };

  return {
    name: 'memory',

    async ensureSchema({ recreate = false } = {}) {
      if (tables && !recreate) return;
      tables = new Map(TABLES.map((t) => [t.name, []]));
      tables.set('schema_info', [{ name: 'schema_version', value: String(SCHEMA_VERSION) }]);
    },

    async open() {
      need(); // a memory target holds data only after ensureSchema() and a load
    },

    async replaceProject(set) {
      const state = new Map([...need()].map(([k, v]) => [k, clone(v)]));
      const lottery = set.project.lottery_no;
      for (const [, name] of DATA_TABLES)
        state.set(
          name,
          (state.get(name) ?? []).filter((r) => r.lottery_no !== lottery),
        );
      for (const [prop, name] of DATA_TABLES) {
        const cols = tableSpec(name).columns;
        const rows = prop === 'project' ? [set[prop]] : set[prop];
        state
          .get(name)
          ?.push(
            ...rows.map((r) => Object.fromEntries(cols.map((c) => [c.name, r[c.name] ?? null]))),
          );
      }
      check(state); // throws before the swap, so a failure changes nothing
      tables = state;
      return { buildings: set.buildings.length, apartments: set.apartments.length };
    },

    async readProject(lotteryNo) {
      const t = need();
      const pick = (name) => {
        const spec = tableSpec(name);
        return (t.get(name) ?? [])
          .filter((r) => r.lottery_no === lotteryNo)
          .map((r) => recordFromDb(spec, r));
      };
      const [project] = pick('project');
      if (!project) return null;
      return {
        project,
        buildings: pick('building').sort((a, b) => a.display_order - b.display_order),
        apartments: pick('apartment').sort((a, b) => a.source_row - b.source_row),
      };
    },

    async startRun(run) {
      const id = nextRunId++;
      need()
        .get('etl_run')
        ?.push({
          id,
          status: 'running',
          finished_at: null,
          lottery_no: null,
          buildings: null,
          apartments: null,
          message: null,
          ...run,
        });
      return id;
    },

    async finishRun(id, result) {
      const row = need()
        .get('etl_run')
        ?.find((r) => r.id === id);
      if (row) Object.assign(row, result);
    },

    async listRuns(limit = 20) {
      const spec = tableSpec('etl_run');
      return [...(need().get('etl_run') ?? [])]
        .reverse()
        .slice(0, limit)
        .map((r) => recordFromDb(spec, r));
    },

    async close() {},
  };
}

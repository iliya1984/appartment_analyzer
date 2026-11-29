/**
 * In-memory target: the reference implementation of the TargetAdapter contract.
 * Used by the tests and handy for trying the pipeline without a database. It enforces primary
 * keys, foreign keys and atomic replacement like a real database would.
 */
import {
  DATA_TABLES,
  SCHEMA_VERSION,
  TABLES,
  USER_SCHEMA_VERSION,
  USER_TABLES,
  recordFromDb,
  tableSpec,
} from '../model.mjs';
import { NOTE_KINDS } from '../noteKinds.mjs';
import { NoteNotFoundError, effectiveNotes, planNoteChange } from '../notes.mjs';

const ALL_TABLES = [...TABLES, ...USER_TABLES];

const clone = (rows) => rows.map((r) => structuredClone(r));

export function createMemoryTarget() {
  /** @type {Map<string, object[]> | null} */
  let tables = null;
  let nextRunId = 1;

  const pk = (table, row) => JSON.stringify(table.primaryKey.map((c) => row[c]));

  function check(state) {
    for (const t of ALL_TABLES) {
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
      if (!tables || recreate) {
        // User tables survive a recreate, like in MySQL: they cannot be rebuilt from the workbook.
        const previous = tables;
        tables = new Map(TABLES.map((t) => [t.name, []]));
        for (const t of USER_TABLES) tables.set(t.name, previous?.get(t.name) ?? []);
        tables.set('schema_info', [
          { name: 'schema_version', value: String(SCHEMA_VERSION) },
          { name: 'user_schema_version', value: String(USER_SCHEMA_VERSION) },
        ]);
      }
      const kinds = tables.get('note_kind') ?? [];
      for (const k of NOTE_KINDS) {
        const found = kinds.find((x) => x.code === k.code);
        if (found) Object.assign(found, k);
        else kinds.push({ ...k });
      }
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
      if (set.computedNotes) {
        const { codes, rows } = set.computedNotes;
        const cols = tableSpec('apartment_note').columns;
        state.set('apartment_note', [
          ...(state.get('apartment_note') ?? []).filter(
            (r) => !(r.lottery_no === lottery && codes.includes(r.note_code)),
          ),
          ...rows.map((r) => Object.fromEntries(cols.map((c) => [c.name, r[c.name] ?? null]))),
        ]);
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

    async readNotes(lotteryNo) {
      const t = need();
      const kindSpec = tableSpec('note_kind');
      const kinds = (t.get('note_kind') ?? [])
        .map((r) => recordFromDb(kindSpec, r))
        .filter((k) => k.active)
        .sort((a, b) => a.display_order - b.display_order);
      const apartments = (t.get('apartment') ?? []).filter((a) => a.lottery_no === lotteryNo);
      const rows = (t.get('apartment_note') ?? []).filter((r) => r.lottery_no === lotteryNo);
      return { kinds, notes: effectiveNotes(rows, apartments) };
    },

    async changeNote(change) {
      const t = need();
      const { lotteryNo, buildingCode, unitNo, noteCode } = change;
      const all = (t.get('apartment') ?? []).filter((a) => a.lottery_no === lotteryNo);
      const apartment = all.find((a) => a.building_code === buildingCode && a.unit_no === unitNo);
      if (!apartment)
        throw new NoteNotFoundError(
          `No apartment ${buildingCode}-${unitNo} in lottery ${lotteryNo}`,
        );
      const kind = (t.get('note_kind') ?? []).find((k) => k.code === noteCode && k.active);
      if (!kind) throw new NoteNotFoundError(`No note kind "${noteCode}"`);
      const ofType = all.filter((a) => a.plan_type === apartment.plan_type);

      const state = new Map([...t].map(([k, v]) => [k, clone(v)]));
      const notes = state.get('apartment_note') ?? [];
      const rows = notes.filter((r) => r.lottery_no === lotteryNo && r.note_code === noteCode);
      const plan = planNoteChange({ apartment, apartmentsOfType: ofType, rows, change });
      const same = (r, k) =>
        r.lottery_no === lotteryNo &&
        r.note_code === noteCode &&
        r.building_code === k.building_code &&
        r.unit_no === k.unit_no;
      const kept = notes.filter(
        (r) => !plan.delete.some((k) => same(r, k)) && !plan.upsert.some((k) => same(r, k)),
      );
      state.set('apartment_note', [...kept, ...plan.upsert]);
      check(state); // throws before the swap, so a failure changes nothing
      tables = state;

      const after = (state.get('apartment_note') ?? []).filter(
        (r) => r.lottery_no === lotteryNo && r.note_code === noteCode,
      );
      return { planType: apartment.plan_type, notes: effectiveNotes(after, ofType) };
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

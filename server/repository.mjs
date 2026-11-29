/**
 * ApartmentRepository: what the API needs from the data, on top of any data adapter
 * (data/layer/adapters). There is no database-specific code here.
 */
import { toDatasetPayload } from '../data/layer/rawRows.mjs';

/**
 * @typedef {object} ApartmentRepository
 * @property {string} source            adapter name
 * @property {number} defaultLottery
 * @property {(lotteryNo: number) => Promise<import('../data/layer/rawRows.mjs').DatasetPayload | null>} getDataset
 * @property {(lotteryNo: number) => Promise<NotesPayload>} getNotes
 * @property {(change: import('../data/layer/notes.mjs').NoteChange) => Promise<{ planType: string, notes: NotePayloadEntry[] }>} changeNote
 *   Throws NoteNotFoundError for an unknown apartment or note kind, NoteReadOnlyError for a change
 *   that would touch a locked note.
 * @property {() => Promise<{ lastRun: object | null }>} health
 * @property {() => Promise<void>} close
 */

/**
 * @typedef {{ building: string, unit: number, code: string, appliesToPlanType: boolean, readOnly: boolean, value: string | null }} NotePayloadEntry
 * @typedef {{ kinds: { code: string, label: string }[], notes: NotePayloadEntry[] }} NotesPayload
 */

/** @param {import('../data/layer/notes.mjs').EffectiveNote} n @returns {NotePayloadEntry} */
const toEntry = (n) => ({
  building: n.building_code,
  unit: n.unit_no,
  code: n.note_code,
  appliesToPlanType: n.applies_to_plan_type,
  readOnly: n.is_read_only,
  value: n.value,
});

/**
 * @param {import('../data/layer/adapters/index.mjs').TargetAdapter} adapter
 *   Opened lazily (adapter.open()) on the first request and again after a failure, so the API
 *   starts even while the database is down and recovers when it comes back.
 * @param {{ defaultLottery: number }} options
 * @returns {ApartmentRepository}
 */
export function createRepository(adapter, { defaultLottery }) {
  /** @type {Promise<void> | null} */
  let opening = null;
  const ready = () =>
    (opening ??= adapter.open().catch((e) => {
      opening = null;
      throw e;
    }));

  return {
    source: adapter.name,
    defaultLottery,
    async getDataset(lotteryNo) {
      await ready();
      const records = await adapter.readProject(lotteryNo);
      return records ? toDatasetPayload(records) : null;
    },
    async getNotes(lotteryNo) {
      await ready();
      const { kinds, notes } = await adapter.readNotes(lotteryNo);
      return {
        kinds: kinds.map((k) => ({ code: k.code, label: k.label })),
        notes: notes.map(toEntry),
      };
    },
    async changeNote(change) {
      await ready();
      const { planType, notes } = await adapter.changeNote(change);
      return { planType, notes: notes.map(toEntry) };
    },
    async health() {
      await ready();
      const [lastRun] = await adapter.listRuns(1);
      return { lastRun: lastRun ?? null };
    },
    close: () => adapter.close(),
  };
}

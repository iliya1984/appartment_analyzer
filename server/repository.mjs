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
 * @property {() => Promise<{ lastRun: object | null }>} health
 * @property {() => Promise<void>} close
 */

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
    async health() {
      await ready();
      const [lastRun] = await adapter.listRuns(1);
      return { lastRun: lastRun ?? null };
    },
    close: () => adapter.close(),
  };
}

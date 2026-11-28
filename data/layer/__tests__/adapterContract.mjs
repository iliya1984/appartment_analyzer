/**
 * The TargetAdapter contract (see adapters/index.mjs). Every adapter must pass it:
 *
 *   defineAdapterContract('postgres', () => createPostgresTarget(testConfig), { cleanup })
 *
 * It checks schema creation, exact round trips, full-refresh reruns, atomicity and the run log.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { expectedRead, realLoadSet } from '../../etls/__tests__/helpers.mjs';

/**
 * @param {string} name
 * @param {() => Promise<import('../adapters/index.mjs').TargetAdapter>} makeTarget
 * @param {{ cleanup?: (target: import('../adapters/index.mjs').TargetAdapter) => Promise<void> }} [hooks]
 */
export function defineAdapterContract(name, makeTarget, hooks = {}) {
  describe(`TargetAdapter contract: ${name}`, () => {
    /** @type {import('../adapters/index.mjs').TargetAdapter} */
    let target;
    const base = realLoadSet();
    const lottery = base.project.lottery_no;

    beforeAll(async () => {
      target = await makeTarget();
      await target.ensureSchema({ recreate: true });
    });
    afterAll(async () => {
      await hooks.cleanup?.(target);
      await target.close();
    });

    it('creates the schema idempotently and starts empty', async () => {
      await target.ensureSchema({});
      await target.ensureSchema({});
      expect(await target.readProject(lottery)).toBeNull();
    });

    it('round-trips a load set exactly', async () => {
      expect(await target.replaceProject(base)).toEqual({ buildings: 15, apartments: 406 });
      expect(await target.readProject(lottery)).toEqual(expectedRead(base));
    });

    it('gives the same state when the same set is loaded again', async () => {
      await target.replaceProject(base);
      await target.replaceProject(base);
      expect(await target.readProject(lottery)).toEqual(expectedRead(base));
    });

    it('replaces everything on a rerun with changed data (no leftovers)', async () => {
      const changed = structuredClone(base);
      changed.apartments = changed.apartments.filter((a) => a.building_code !== 'C14');
      changed.buildings = changed.buildings.filter((b) => b.code !== 'C14');
      const first = changed.apartments[0];
      if (!first) throw new Error('no apartments');
      first.price = 1_234_567;
      changed.project.developer = 'changed developer';
      await target.replaceProject(changed);
      const read = await target.readProject(lottery);
      expect(read).toEqual(expectedRead(changed));
      expect(read?.apartments).toHaveLength(406 - 13);

      await target.replaceProject(base); // and back
      expect(await target.readProject(lottery)).toEqual(expectedRead(base));
    });

    it('keeps the previous data when a load fails (atomic)', async () => {
      const broken = structuredClone(base);
      const dup = broken.apartments[0];
      if (!dup) throw new Error('no apartments');
      broken.apartments.push({ ...dup, source_row: 9999 }); // duplicate primary key
      broken.project.developer = 'must not be stored';
      await expect(target.replaceProject(broken)).rejects.toThrow();
      expect(await target.readProject(lottery)).toEqual(expectedRead(base));
    });

    it('keeps other lotteries untouched', async () => {
      const other = structuredClone(base);
      const otherNo = lottery + 1;
      other.project.lottery_no = otherNo;
      for (const r of [...other.buildings, ...other.apartments]) r.lottery_no = otherNo;
      await target.replaceProject(other);
      await target.replaceProject(base);
      expect((await target.readProject(otherNo))?.apartments).toHaveLength(406);
      expect(await target.readProject(lottery)).toEqual(expectedRead(base));
    });

    it('records runs, newest first', async () => {
      const at = new Date('2026-03-04T05:06:07.890Z');
      const id = await target.startRun({
        started_at: at,
        source_file: 'x.xlsx',
        source_sha256: 'a'.repeat(64),
        target: name,
      });
      await target.finishRun(id, {
        finished_at: at,
        status: 'success',
        lottery_no: lottery,
        buildings: 15,
        apartments: 406,
        message: null,
      });
      const [latest] = await target.listRuns(1);
      expect(latest).toMatchObject({
        id,
        status: 'success',
        source_file: 'x.xlsx',
        apartments: 406,
        lottery_no: lottery,
      });
      expect(latest?.started_at).toEqual(at);
    });

    it('drops all data on recreate', async () => {
      await target.ensureSchema({ recreate: true });
      expect(await target.readProject(lottery)).toBeNull();
      expect(await target.listRuns()).toEqual([]);
    });
  });
}

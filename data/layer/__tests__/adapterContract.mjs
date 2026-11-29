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

    describe('apartment notes', () => {
      const ofType = (planType) =>
        base.apartments
          .filter((a) => a.plan_type === planType)
          .map((a) => `${a.building_code}-${a.unit_no}`);
      const t5c = base.apartments.find((a) => a.plan_type === 'T-T5C');
      if (!t5c) throw new Error('fixture has no T-T5C apartment');
      const self = { lotteryNo: lottery, buildingCode: t5c.building_code, unitNo: t5c.unit_no };
      const other = base.apartments.find((a) => a.plan_type !== 'T-T5C');
      if (!other) throw new Error('fixture has one plan type only');
      const otherApt = {
        lotteryNo: lottery,
        buildingCode: other.building_code,
        unitNo: other.unit_no,
      };
      const change = (where, noteCode, checked, appliesToPlanType = false) =>
        target.changeNote({ ...where, noteCode, checked, appliesToPlanType });
      /** "building-unit:state" for one note, sorted. */
      const states = async (noteCode) =>
        (await target.readNotes(lottery)).notes
          .filter((n) => n.note_code === noteCode)
          .map((n) => `${n.building_code}-${n.unit_no}:${n.applies_to_plan_type ? 'type' : 'own'}`)
          .sort();
      const allType = (planType) =>
        ofType(planType)
          .map((id) => `${id}:type`)
          .sort();

      beforeAll(async () => {
        await target.replaceProject(base);
      });

      it('reads the active note kinds in display order and no notes at first', async () => {
        const { kinds, notes } = await target.readNotes(lottery);
        expect(kinds.map((k) => [k.code, k.label])).toEqual([
          ['garbage_chute', 'פיר אשפה צמוד לדירה'],
          ['open_view', 'נוף פתוח'],
        ]);
        expect(notes).toEqual([]);
      });

      it('checks and unchecks a note on one apartment only', async () => {
        await change(self, 'open_view', true);
        expect(await states('open_view')).toEqual([`${self.buildingCode}-${self.unitNo}:own`]);
        expect(await states('garbage_chute')).toEqual([]);
        await change(self, 'open_view', false);
        expect(await states('open_view')).toEqual([]);
      });

      it('applies a type-wide note to every apartment of the type, and returns them', async () => {
        const res = await change(self, 'garbage_chute', true, true);
        expect(res.planType).toBe('T-T5C');
        expect(res.notes).toHaveLength(ofType('T-T5C').length);
        expect(res.notes.every((n) => n.applies_to_plan_type && n.plan_type === 'T-T5C')).toBe(
          true,
        );
        expect(await states('garbage_chute')).toEqual(allType('T-T5C'));
      });

      it('unchecking the type box keeps the note on this apartment only', async () => {
        await change(self, 'garbage_chute', true, false);
        expect(await states('garbage_chute')).toEqual([`${self.buildingCode}-${self.unitNo}:own`]);
      });

      it('unchecking the note of a type-wide group removes it from the whole type', async () => {
        await change(self, 'garbage_chute', true, true);
        const res = await change(self, 'garbage_chute', false);
        expect(res.notes).toEqual([]);
        expect(await states('garbage_chute')).toEqual([]);
      });

      it('keeps other plan types and other notes untouched', async () => {
        await change(otherApt, 'garbage_chute', true);
        await change(self, 'garbage_chute', true, true);
        await change(self, 'open_view', true);
        await change(self, 'garbage_chute', false);
        expect(await states('garbage_chute')).toEqual([
          `${otherApt.buildingCode}-${otherApt.unitNo}:own`,
        ]);
        expect(await states('open_view')).toEqual([`${self.buildingCode}-${self.unitNo}:own`]);
        await change(otherApt, 'garbage_chute', false);
        await change(self, 'open_view', false);
      });

      it('rejects an unknown apartment or note kind and changes nothing', async () => {
        await expect(change({ ...self, unitNo: 9999 }, 'open_view', true)).rejects.toMatchObject({
          name: 'NoteNotFoundError',
        });
        await expect(change(self, 'no_such_note', true)).rejects.toMatchObject({
          name: 'NoteNotFoundError',
        });
        expect((await target.readNotes(lottery)).notes).toEqual([]);
      });

      it('survives an ETL rerun and a recreate of the ETL tables', async () => {
        await change(self, 'garbage_chute', true, true);
        await target.replaceProject(base);
        expect(await states('garbage_chute')).toEqual(allType('T-T5C'));
        await target.ensureSchema({ recreate: true });
        await target.replaceProject(base);
        expect(await states('garbage_chute')).toEqual(allType('T-T5C'));
      });

      it('re-applies a type-wide note after a reload changes the type', async () => {
        // Move one T-T5C apartment to another type and one other apartment into T-T5C.
        const moved = structuredClone(base);
        const leaving = moved.apartments.find(
          (a) =>
            a.plan_type === 'T-T5C' &&
            !(a.building_code === self.buildingCode && a.unit_no === self.unitNo),
        );
        const joining = moved.apartments.find((a) => a.plan_type !== 'T-T5C');
        if (!leaving || !joining) throw new Error('fixture');
        leaving.plan_type = 'T-T5A';
        joining.plan_type = 'T-T5C';
        await target.replaceProject(moved);
        const expected = moved.apartments
          .filter((a) => a.plan_type === 'T-T5C')
          .map((a) => `${a.building_code}-${a.unit_no}:type`);
        expected.push(`${leaving.building_code}-${leaving.unit_no}:own`); // keeps it, not its new type
        expect(await states('garbage_chute')).toEqual(expected.sort());

        // Back to the original types: the stored type-wide rows cover the whole type again.
        await target.replaceProject(base);
        expect(await states('garbage_chute')).toEqual(allType('T-T5C'));
        await change(self, 'garbage_chute', false);
        expect(await states('garbage_chute')).toEqual([]);
      });
    });

    it('drops all ETL data on recreate', async () => {
      await target.ensureSchema({ recreate: true });
      expect(await target.readProject(lottery)).toBeNull();
      expect(await target.listRuns()).toEqual([]);
    });
  });
}

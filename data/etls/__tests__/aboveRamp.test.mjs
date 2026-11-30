/**
 * The ramp workbook (core/aboveRamp.mjs): parsing, validation, the read-only "above_ramp" note
 * and the pipeline.
 */
import { describe, expect, it } from 'vitest';
import { createTarget } from '../../layer/adapters/index.mjs';
import {
  ABOVE_RAMP_CODE,
  RAMP_HEADERS,
  applyAboveRampNotes,
  parseRampBuffer,
  readRampFile,
} from '../core/aboveRamp.mjs';
import { runEtl } from '../core/pipeline.mjs';
import { ValidationError } from '../core/transform.mjs';
import { FIXTURE_RAMP, FIXTURE_WORKBOOK, realLoadSet, workbookBuffer } from './helpers.mjs';

const xlsx = (...rows) => workbookBuffer({ רמפה: [RAMP_HEADERS, ...rows] });
const NOW = new Date('2026-01-02T03:04:05.678Z');

describe('parseRampBuffer', () => {
  it('reads the rows keyed by building and unit, skipping blank rows', () => {
    const { rows } = parseRampBuffer(
      xlsx(['A1', 1, 1, 'כן'], [], ['c3', '04', 0, ' לא ']),
      'x.xlsx',
    );
    expect(Object.fromEntries(rows)).toEqual({
      'A1-1': { floor: 1, aboveRamp: true },
      'C3-4': { floor: 0, aboveRamp: false },
    });
  });

  it('reads the frozen copy of the real file', async () => {
    const { rows } = await readRampFile(FIXTURE_RAMP);
    expect(rows.size).toBe(406);
    expect(rows.get('A1-1')).toEqual({ floor: 1, aboveRamp: true });
  });

  it.each([
    [
      'a wrong header',
      workbookBuffer({
        s: [
          ['building', 'unit'],
          ['A1', 1],
        ],
      }),
      /header/,
    ],
    ['a bad yes/no', xlsx(['A1', 1, 1, 'אולי']), /row 2: "אולי" is not כן \/ לא/],
    ['a bad building', xlsx(['1A', 1, 1, 'כן']), /row 2: "1A" is not a building code/],
    ['a duplicate', xlsx(['A1', 1, 1, 'כן'], ['A1', 1, 1, 'לא']), /A1-1 appears twice/],
    ['no rows', xlsx(), /no rows/],
  ])('rejects %s', (_, buffer, error) => {
    expect(() => parseRampBuffer(buffer, 'x.xlsx')).toThrow(ValidationError);
    expect(() => parseRampBuffer(buffer, 'x.xlsx')).toThrow(error);
  });
});

describe('applyAboveRampNotes', () => {
  it('writes one read-only note per apartment with a row and warns about the rest', () => {
    const set = realLoadSet();
    const [a, b, c] = set.apartments;
    if (!a || !b || !c) throw new Error('no apartments');
    const source = {
      fileName: 'r.xlsx',
      rows: new Map([
        [`${a.building_code}-${a.unit_no}`, { floor: a.floor, aboveRamp: true }],
        [`${b.building_code}-${b.unit_no}`, { floor: b.floor + 1, aboveRamp: false }],
        ['Z9-1', { floor: 0, aboveRamp: true }],
      ]),
    };
    expect(applyAboveRampNotes(set, source, NOW)).toEqual({ yes: 1, no: 1 });
    expect(set.computedNotes.codes).toEqual(expect.arrayContaining([ABOVE_RAMP_CODE]));
    const rows = set.computedNotes.rows.filter((r) => r.note_code === ABOVE_RAMP_CODE);
    expect(rows).toEqual([
      {
        lottery_no: a.lottery_no,
        building_code: a.building_code,
        unit_no: a.unit_no,
        note_code: ABOVE_RAMP_CODE,
        applies_to_plan_type: false,
        plan_type: a.plan_type,
        is_read_only: true,
        value: 'כן',
        updated_at: NOW,
      },
      expect.objectContaining({ unit_no: b.unit_no, value: 'לא' }),
    ]);
    expect(set.warnings.join('\n')).toMatch(/no ramp row for 404 apartment/);
    expect(set.warnings.join('\n')).toMatch(/1 row\(s\) match no apartment.*Z9-1/);
    expect(set.warnings.join('\n')).toMatch(/floor differs .* 1 apartment/);
  });
});

describe('runEtl with the ramp workbook', () => {
  it('stores a note on every apartment of the real data', async () => {
    const target = await createTarget('memory');
    const { set } = await runEtl({ file: FIXTURE_WORKBOOK, rampFile: FIXTURE_RAMP, target });
    expect(set.warnings.filter((w) => w.includes('almogim_ramp'))).toEqual([]);
    const { kinds, notes } = await target.readNotes(set.project.lottery_no);
    expect(kinds.map((k) => k.code)).toContain(ABOVE_RAMP_CODE);
    const ramp = notes.filter((n) => n.note_code === ABOVE_RAMP_CODE);
    expect(ramp).toHaveLength(406);
    expect(new Set(ramp.map((n) => n.value))).toEqual(new Set(['כן', 'לא']));
  });

  it('fails before writing when the workbook is invalid', async () => {
    await expect(
      runEtl({
        file: FIXTURE_WORKBOOK,
        rampXlsx: { buffer: xlsx(['A1', 'x', 1, 'כן']), fileName: 'bad.xlsx' },
        dryRun: true,
      }),
    ).rejects.toThrow(/not a unit number/);
  });
});

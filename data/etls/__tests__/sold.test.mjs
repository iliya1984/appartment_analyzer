/**
 * The sold CSV (core/sold.mjs): parsing, validation, the read-only "sold" note and the pipeline.
 */
import { describe, expect, it } from 'vitest';
import { createTarget } from '../../layer/adapters/index.mjs';
import { runEtl } from '../core/pipeline.mjs';
import { SOLD_CODE, SOLD_HEADERS, applySoldNotes, parseSoldCsv } from '../core/sold.mjs';
import { ValidationError } from '../core/transform.mjs';
import { FIXTURE_WORKBOOK, realLoadSet } from './helpers.mjs';

const csv = (...lines) => ['﻿' + SOLD_HEADERS.join(','), ...lines].join('\r\n');
const NOW = new Date('2026-01-02T03:04:05.678Z');

describe('parseSoldCsv', () => {
  it('reads the rows keyed by building and unit, skipping blank lines', () => {
    const { rows } = parseSoldCsv(csv('A1,1,כן', '', 'c3,04, לא '), 'x.csv');
    expect(Object.fromEntries(rows)).toEqual({ 'A1-1': true, 'C3-4': false });
  });

  it.each([
    ['a wrong header', 'building,unit\nA1,1', /header/],
    ['a bad yes/no', csv('A1,1,אולי'), /line 2: "אולי" is not כן \/ לא/],
    ['a bad building', csv('1A,1,כן'), /line 2: "1A" is not a building code/],
    ['a bad unit', csv('A1,x,כן'), /line 2: "x" is not a unit number/],
    ['a duplicate', csv('A1,1,כן', 'A1,1,לא'), /A1-1 appears twice/],
    ['no rows', csv(), /no rows/],
  ])('rejects %s', (_, text, error) => {
    expect(() => parseSoldCsv(text, 'x.csv')).toThrow(ValidationError);
    expect(() => parseSoldCsv(text, 'x.csv')).toThrow(error);
  });
});

describe('applySoldNotes', () => {
  it('writes לא for every apartment, then כן for the sold ones, and warns about the rest', () => {
    const set = realLoadSet();
    const [a, b] = set.apartments;
    if (!a || !b) throw new Error('no apartments');
    const source = {
      fileName: 's.csv',
      rows: new Map([
        [`${a.building_code}-${a.unit_no}`, true],
        [`${b.building_code}-${b.unit_no}`, false],
        ['Z9-1', true],
      ]),
    };
    expect(applySoldNotes(set, source, NOW)).toEqual({ yes: 1, no: 405 });
    const rows = set.computedNotes.rows.filter((r) => r.note_code === SOLD_CODE);
    expect(rows).toHaveLength(406);
    expect(rows[0]).toEqual({
      lottery_no: a.lottery_no,
      building_code: a.building_code,
      unit_no: a.unit_no,
      note_code: SOLD_CODE,
      applies_to_plan_type: false,
      plan_type: a.plan_type,
      is_read_only: true,
      value: 'כן',
      updated_at: NOW,
    });
    expect(rows[1]).toEqual(expect.objectContaining({ unit_no: b.unit_no, value: 'לא' }));
    expect(set.warnings.join('\n')).toMatch(/no row for 404 apartment\(s\), stored as not sold/);
    expect(set.warnings.join('\n')).toMatch(/1 row\(s\) match no apartment.*Z9-1/);
  });
});

describe('runEtl with the sold CSV', () => {
  it('replaces the sold notes on every run', async () => {
    const target = await createTarget('memory');
    const run = (text) =>
      runEtl({ file: FIXTURE_WORKBOOK, soldCsv: { text, fileName: 's.csv' }, target });
    const soldIds = async (lottery) =>
      (await target.readNotes(lottery)).notes
        .filter((n) => n.note_code === SOLD_CODE && n.value === 'כן')
        .map((n) => `${n.building_code}-${n.unit_no}`);
    const { set } = await run(csv('A1,1,כן', 'A1,2,כן'));
    const lottery = set.project.lottery_no;
    const { kinds, notes } = await target.readNotes(lottery);
    expect(kinds.map((k) => k.code)).toContain(SOLD_CODE);
    expect(notes.filter((n) => n.note_code === SOLD_CODE)).toHaveLength(406);
    expect(await soldIds(lottery)).toEqual(['A1-1', 'A1-2']);
    // The next file un-sells A1-1: everything is reset to לא first.
    await run(csv('A1,1,לא', 'A1,3,כן'));
    expect(await soldIds(lottery)).toEqual(['A1-3']);
  });

  it('fails before writing when the CSV is invalid', async () => {
    await expect(
      runEtl({
        file: FIXTURE_WORKBOOK,
        soldCsv: { text: csv('A1,x,כן'), fileName: 'bad.csv' },
        dryRun: true,
      }),
    ).rejects.toThrow(/not a unit number/);
  });
});

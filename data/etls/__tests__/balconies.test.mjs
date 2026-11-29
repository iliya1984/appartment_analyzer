/**
 * The balcony directions CSV (core/balconies.mjs): parsing, validation, merging into the load
 * set, and the pipeline (validated before the target is touched, stored with the apartments).
 */
import { describe, expect, it } from 'vitest';
import { createTarget } from '../../layer/adapters/index.mjs';
import { applyBalconyDirections, parseBalconyCsv, readBalconyFile } from '../core/balconies.mjs';
import { runEtl } from '../core/pipeline.mjs';
import { ValidationError } from '../core/transform.mjs';
import { FIXTURE_BALCONIES, FIXTURE_WORKBOOK, realLoadSet } from './helpers.mjs';

const HEADER = 'שם בניין,מספר דירה,כיוון מרפסת';
const csv = (...lines) => [HEADER, ...lines].join('\r\n');

describe('parseBalconyCsv', () => {
  it('reads a BOM, CRLF, Hebrew directions and blank lines into compass codes', () => {
    const { directions } = parseBalconyCsv(
      `${String.fromCharCode(0xfeff)}${csv('A1,1,צפון', 'A1,2, מערב ', '', 'b2,3,דרום', 'B2,4,מזרח', '')}`,
      'x.csv',
    );
    expect(Object.fromEntries(directions)).toEqual({
      'A1-1': 'N',
      'A1-2': 'W',
      'B2-3': 'S',
      'B2-4': 'E',
    });
  });

  it('reads the frozen copy of the real file', async () => {
    const { directions } = await readBalconyFile(FIXTURE_BALCONIES);
    expect(directions.size).toBe(392);
    expect(new Set(directions.values())).toEqual(new Set(['N', 'E', 'S', 'W']));
  });

  it.each([
    ['a wrong header', 'building,unit,direction\nA1,1,צפון', /header/],
    ['an unknown direction', csv('A1,1,צפון־מזרח'), /line 2: "צפון־מזרח" is not a direction/],
    ['a bad unit number', csv('A1,1.5,צפון'), /line 2: "1.5" is not a unit number/],
    ['a bad building code', csv('בניין,1,צפון'), /line 2: .* is not a building code/],
    [
      'a duplicate apartment',
      csv('A1,1,צפון', 'A1,01,דרום'),
      /A1-1 appears twice \(lines 2 and 3\)/,
    ],
    ['no rows', csv(), /no rows/],
  ])('rejects %s', (_, text, message) => {
    expect(() => parseBalconyCsv(text, 'x.csv')).toThrow(ValidationError);
    expect(() => parseBalconyCsv(text, 'x.csv')).toThrow(message);
  });
});

describe('applyBalconyDirections', () => {
  it('sets every apartment and warns about missing and unknown keys', () => {
    const set = realLoadSet();
    const { matched } = applyBalconyDirections(
      set,
      parseBalconyCsv(csv('A1,1,צפון', 'A1,2,מערב', 'Z9,1,דרום'), 'x.csv'),
    );
    expect(matched).toBe(2);
    expect(set.apartments.slice(0, 3).map((a) => a.balcony_direction)).toEqual(['N', 'W', null]);
    expect(set.warnings).toContainEqual(
      expect.stringMatching(
        /^x\.csv: no balcony direction for 404 apartment\(s\): A1-3, .*\(404\)$/,
      ),
    );
    expect(set.warnings).toContain('x.csv: 1 row(s) match no apartment (ignored): Z9-1');
  });
});

describe('runEtl with balcony directions', () => {
  it('stores the directions with the apartments', async () => {
    const target = await createTarget('memory');
    await runEtl({ file: FIXTURE_WORKBOOK, balconyFile: FIXTURE_BALCONIES, target });
    const { apartments } = await target.readProject(2181);
    expect(apartments.filter((a) => a.balcony_direction !== null)).toHaveLength(392);
    expect(apartments.find((a) => a.building_code === 'A1' && a.unit_no === 1)).toMatchObject({
      balcony_direction: 'N',
    });
  });

  it('leaves the directions null without a CSV', async () => {
    const { set } = await runEtl({ file: FIXTURE_WORKBOOK, dryRun: true });
    expect(set.apartments.every((a) => a.balcony_direction === null)).toBe(true);
  });

  it('fails before the target is touched when the CSV is invalid', async () => {
    const target = await createTarget('memory');
    await expect(
      runEtl({
        file: FIXTURE_WORKBOOK,
        balconyCsv: { text: csv('A1,1,למעלה'), fileName: 'bad.csv' },
        target,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    // Not even the schema was created.
    await expect(target.listRuns()).rejects.toThrow(/ensureSchema/);
  });
});

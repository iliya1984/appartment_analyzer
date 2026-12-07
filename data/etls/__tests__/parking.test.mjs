/**
 * The parking CSV (core/parking.mjs): parsing, validation, the apartment columns and the pipeline.
 */
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createTarget } from '../../layer/adapters/index.mjs';
import { toDatasetPayload } from '../../layer/rawRows.mjs';
import {
  PARKING_HEADERS,
  applyParking,
  parkingFloorText,
  parseParkingCsv,
  parseParkingFloors,
  parseParkingSpots,
  readParkingFile,
} from '../core/parking.mjs';
import { runEtl } from '../core/pipeline.mjs';
import { ValidationError } from '../core/transform.mjs';
import { FIXTURE_WORKBOOK, realLoadSet } from './helpers.mjs';

/** A frozen copy of data/files/parking/parking_info.csv (all 406 apartments). */
const FIXTURE_PARKING = fileURLToPath(
  new URL('../../../fixtures/parking_info.csv', import.meta.url),
);

const header =
  '﻿' + PARKING_HEADERS.map((h) => (h.includes('"') ? `"${h.replace(/"/g, '""')}"` : h)).join(',');
const csv = (...lines) => [header, ...lines].join('\r\n');

describe('parseParkingFloors', () => {
  it.each([
    ['-1', [-1]],
    ['1-', [-1]],
    ['-2', [-2]],
    ['(-2),(-1)', [-2, -1]],
    ['-1 / -2', [-1, -2]],
    ['(-2) + (-1)', [-2, -1]],
  ])('reads "%s"', (text, floors) => {
    expect(parseParkingFloors(text)).toEqual(floors);
  });

  it.each(['', 'x', '-1-', '--1'])('rejects "%s"', (text) => {
    expect(parseParkingFloors(text)).toBeNull();
  });
});

describe('parseParkingSpots', () => {
  it('reads spots joined by "+", one spot, or none', () => {
    expect(parseParkingSpots('46+47')).toEqual({ spots: [46, 47], dash: false });
    expect(parseParkingSpots(' 46 ')).toEqual({ spots: [46], dash: false });
    expect(parseParkingSpots('')).toEqual({ spots: [], dash: false });
  });

  it('reads two spots joined by "-" and flags it', () => {
    expect(parseParkingSpots('115-120')).toEqual({ spots: [115, 120], dash: true });
  });

  it('rejects anything else', () => {
    expect(parseParkingSpots('46,47')).toBeNull();
    expect(parseParkingSpots('a+b')).toBeNull();
  });
});

describe('parseParkingCsv', () => {
  it('reads the rows keyed by building and unit, one level per spot', () => {
    const { rows, warnings } = parseParkingCsv(
      csv('A1,211,1,2,46+47,-1', '', 'b4,211,14,2,142+143,"(-2),(-1)"', 'C3,211,2,1,7,1-'),
      'p.csv',
    );
    expect(Object.fromEntries(rows)).toEqual({
      'A1-1': { plot: 211, count: 2, spots: [46, 47], floors: [-1, -1] },
      'B4-14': { plot: 211, count: 2, spots: [142, 143], floors: [-2, -1] },
      'C3-2': { plot: 211, count: 1, spots: [7], floors: [-1] },
    });
    expect(warnings).toEqual([]);
  });

  it('warns about a spot list joined by "-"', () => {
    const { rows, warnings } = parseParkingCsv(csv('B5,211,20,2,115-120,-1'), 'p.csv');
    expect(rows.get('B5-20')?.spots).toEqual([115, 120]);
    expect(warnings.join('\n')).toMatch(/line 2: "115-120" is read as the spots 115 and 120/);
  });

  it('accepts an apartment without spots', () => {
    const { rows } = parseParkingCsv(csv('A1,211,1,0,,'), 'p.csv');
    expect(rows.get('A1-1')).toEqual({ plot: 211, count: 0, spots: [], floors: [] });
  });

  it.each([
    ['a wrong header', 'a,b,c\nA1,211,1,2,1+2,-1', /header/],
    ['a bad building', csv('1A,211,1,2,1+2,-1'), /"1A" is not a building code/],
    ['a bad plot', csv('A1,x,1,2,1+2,-1'), /"x" is not a plot number/],
    ['a bad unit', csv('A1,211,x,2,1+2,-1'), /"x" is not a unit number/],
    ['a bad spot list', csv('A1,211,1,2,1/2,-1'), /not a list of spots/],
    ['a count that differs', csv('A1,211,1,1,1+2,-1'), /is 1, but "1\+2" lists 2 spot/],
    ['three spots', csv('A1,211,1,3,1+2+3,-1'), /at most 2 spots/],
    ['a spot twice', csv('A1,211,1,2,5+5,-1'), /lists a spot twice/],
    ['a bad level', csv('A1,211,1,2,1+2,קרקע'), /not a parking level/],
    ['a level above ground', csv('A1,211,1,2,1+2,1'), /not a parking level/],
    ['three levels for two spots', csv('A1,211,1,2,1+2,"-1,-2,-1"'), /one per spot/],
    ['a duplicate', csv('A1,211,1,2,1+2,-1', 'A1,211,1,2,3+4,-1'), /A1-1 appears twice/],
    ['no rows', csv(), /no rows/],
  ])('rejects %s', (_, text, error) => {
    expect(() => parseParkingCsv(text, 'p.csv')).toThrow(ValidationError);
    expect(() => parseParkingCsv(text, 'p.csv')).toThrow(error);
  });

  it('reads the frozen copy of the real file', async () => {
    const { rows, warnings } = await readParkingFile(FIXTURE_PARKING);
    expect(rows.size).toBe(406);
    expect(rows.get('A1-1')).toEqual({ plot: 211, count: 2, spots: [46, 47], floors: [-1, -1] });
    expect(rows.get('A1-56')?.floors).toEqual([-1, -1]); // "1-"
    expect(rows.get('B9-15')?.floors).toEqual([-1, -2]); // "-1 / -2"
    expect(warnings).toHaveLength(1); // B5-20 "115-120"
  });
});

describe('parkingFloorText', () => {
  it('stores one level, or one per spot when they differ', () => {
    expect(parkingFloorText([-1, -1])).toBe('-1');
    expect(parkingFloorText([-2])).toBe('-2');
    expect(parkingFloorText([-2, -1])).toBe('-2,-1');
    expect(parkingFloorText([])).toBeNull();
  });
});

describe('applyParking', () => {
  it('sets the three columns and warns about the mismatches', () => {
    const set = realLoadSet();
    const [a, b, c] = set.apartments;
    if (!a || !b || !c) throw new Error('no apartments');
    const plotOf = (x) => set.buildings.find((bl) => bl.code === x.building_code)?.plot;
    const row = (x, spots, floors, extra = {}) => [
      `${x.building_code}-${x.unit_no}`,
      { plot: plotOf(x), count: x.parking, spots, floors, ...extra },
    ];
    const source = {
      fileName: 'p.csv',
      warnings: ['an earlier warning'],
      rows: new Map([
        row(a, [10, 11], [-2, -1]),
        row(b, [10], [-2], { count: 9, plot: 1 }),
        ['Z9-1', { plot: 1, count: 1, spots: [1], floors: [-1] }],
      ]),
    };
    expect(applyParking(set, source)).toEqual({ matched: 2 });
    expect([a.parking_1, a.parking_2, a.parking_floor]).toEqual([10, 11, '-2,-1']);
    expect([b.parking_1, b.parking_2, b.parking_floor]).toEqual([10, null, '-2']);
    expect([c.parking_1, c.parking_2, c.parking_floor]).toEqual([null, null, null]);
    const w = set.warnings.join('\n');
    expect(w).toMatch(/an earlier warning/);
    expect(w).toMatch(/no parking for 404 apartment/);
    expect(w).toMatch(/1 row\(s\) match no apartment.*Z9-1/);
    expect(w).toMatch(/the plot differs from the workbook for 1 apartment/);
    expect(w).toMatch(/the number of spots differs from the workbook for 1 apartment/);
  });

  it('warns about a spot given to two apartments', () => {
    const set = realLoadSet();
    const [a, b] = set.apartments;
    if (!a || !b) throw new Error('no apartments');
    const plot = set.buildings.find((bl) => bl.code === a.building_code)?.plot;
    const r = { plot, count: a.parking, spots: [5], floors: [-1] };
    applyParking(set, {
      fileName: 'p.csv',
      warnings: [],
      rows: new Map([
        [`${a.building_code}-${a.unit_no}`, r],
        [`${b.building_code}-${b.unit_no}`, r],
      ]),
    });
    expect(set.warnings.join('\n')).toMatch(/1 spot\(s\) are given to more than one apartment/);
  });
});

describe('runEtl with the parking CSV', () => {
  it('stores the spots and sends them to the site', async () => {
    const target = await createTarget('memory');
    const { set } = await runEtl({ file: FIXTURE_WORKBOOK, parkingFile: FIXTURE_PARKING, target });
    const read = await target.readProject(set.project.lottery_no);
    const a1 = read.apartments.find((x) => x.building_code === 'A1' && x.unit_no === 1);
    expect([a1?.parking_1, a1?.parking_2, a1?.parking_floor]).toEqual([46, 47, '-1']);
    const b4 = read.apartments.find((x) => x.building_code === 'B4' && x.unit_no === 14);
    expect(b4?.parking_floor).toBe('-2,-1');
    const { rows } = toDatasetPayload(read);
    const row = rows.find((r) => r[0] === 'A1' && r[2] === 1);
    expect(row?.slice(17)).toEqual([46, 47, '-1']);
  });

  it('fails before writing when the CSV is invalid', async () => {
    await expect(
      runEtl({
        file: FIXTURE_WORKBOOK,
        parkingCsv: { text: csv('A1,211,x,2,1+2,-1'), fileName: 'bad.csv' },
        dryRun: true,
      }),
    ).rejects.toThrow(/not a unit number/);
  });
});

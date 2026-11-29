/**
 * The air directions CSV (core/airDirections.mjs): parsing, validation, merging the five columns
 * into the load set, the read-only "air_directions" note (type-wide when uniform), and the
 * pipeline.
 */
import { describe, expect, it } from 'vitest';
import { createTarget } from '../../layer/adapters/index.mjs';
import {
  AIR_DIRECTIONS_CODE,
  AIR_HEADERS,
  applyAirDirectionNotes,
  applyAirDirections,
  parseAirDirectionsCsv,
  readAirDirectionsFile,
} from '../core/airDirections.mjs';
import { runEtl } from '../core/pipeline.mjs';
import { ValidationError } from '../core/transform.mjs';
import { FIXTURE_AIR, FIXTURE_WORKBOOK, realLoadSet } from './helpers.mjs';

const csv = (...lines) => [AIR_HEADERS.join(','), ...lines].join('\r\n');
const NOW = new Date('2026-01-02T03:04:05.678Z');

describe('parseAirDirectionsCsv', () => {
  it('reads a BOM, CRLF and blank lines into the five columns', () => {
    const { rows } = parseAirDirectionsCsv(
      `${String.fromCharCode(0xfeff)}${csv('C3,0,1,T-G5I,לא,כן,כן,כן,3', '', 'c3,1,04,T-T5.5J, כן ,לא,לא,לא,1', '')}`,
      'x.csv',
    );
    expect(Object.fromEntries(rows)).toEqual({
      'C3-1': {
        floor: 0,
        planType: 'T-G5I',
        air_east: false,
        air_west: true,
        air_north: true,
        air_south: true,
        air_directions: 3,
      },
      'C3-4': {
        floor: 1,
        planType: 'T-T5.5J',
        air_east: true,
        air_west: false,
        air_north: false,
        air_south: false,
        air_directions: 1,
      },
    });
  });

  it('reads the frozen copy of the real file', async () => {
    const { rows } = await readAirDirectionsFile(FIXTURE_AIR);
    expect(rows.size).toBe(406);
    expect(new Set([...rows.values()].map((r) => r.air_directions))).toEqual(new Set([1, 2, 3, 4]));
  });

  it.each([
    ['a wrong header', 'building,floor,unit\nC3,0,1', /header/],
    ['a bad yes/no', csv('C3,0,1,T-G5I,אולי,כן,כן,כן,3'), /line 2: "אולי" is not כן \/ לא/],
    ['a bad count', csv('C3,0,1,T-G5I,לא,כן,כן,כן,5'), /line 2: "5" is not a number/],
    [
      'a count that disagrees with the flags',
      csv('C3,0,1,T-G5I,לא,כן,כן,כן,2'),
      /line 2: מספר כיווני אוויר is 2, but 3 direction\(s\) are marked כן/,
    ],
    ['a bad unit number', csv('C3,0,x,T-G5I,לא,כן,כן,כן,3'), /"x" is not a unit number/],
    ['a bad floor', csv('C3,קרקע,1,T-G5I,לא,כן,כן,כן,3'), /"קרקע" is not a floor/],
    [
      'a duplicate apartment',
      csv('C3,0,1,T-G5I,לא,כן,כן,כן,3', 'C3,0,01,T-G5I,לא,כן,כן,כן,3'),
      /C3-1 appears twice \(lines 2 and 3\)/,
    ],
    ['no rows', csv(), /no rows/],
  ])('rejects %s', (_, text, message) => {
    expect(() => parseAirDirectionsCsv(text, 'x.csv')).toThrow(ValidationError);
    expect(() => parseAirDirectionsCsv(text, 'x.csv')).toThrow(message);
  });
});

describe('applyAirDirections', () => {
  it('sets the columns and warns about missing, unknown and mismatched rows', () => {
    const set = realLoadSet();
    const [a, b] = set.apartments;
    if (!a || !b) throw new Error('no apartments');
    const row = (x, floor, plan, flags, n) =>
      `${x.building_code},${floor},${x.unit_no},${plan},${flags},${n}`;
    const { matched } = applyAirDirections(
      set,
      parseAirDirectionsCsv(
        csv(
          row(a, a.floor, a.plan_type, 'כן,לא,כן,לא', 2),
          row(b, b.floor + 1, b.plan_type, 'לא,לא,לא,לא', 0),
          'Z9,0,1,T-T4A,כן,כן,כן,כן,4',
        ),
        'x.csv',
      ),
    );
    expect(matched).toBe(2);
    expect(set.apartments[0]).toMatchObject({
      air_east: true,
      air_west: false,
      air_north: true,
      air_south: false,
      air_directions: 2,
    });
    expect(set.apartments[1]).toMatchObject({ air_east: false, air_directions: 0 });
    expect(set.apartments[2]).toMatchObject({ air_east: null, air_directions: null });
    expect(set.warnings).toContainEqual(
      expect.stringMatching(/^x\.csv: no air directions for 404 apartment\(s\): .*\(404\)$/),
    );
    expect(set.warnings).toContain('x.csv: 1 row(s) match no apartment (ignored): Z9-1');
    expect(set.warnings).toContain(
      `x.csv: floor or plan type differs from the workbook for 1 apartment(s): ${b.building_code}-${b.unit_no}`,
    );
  });
});

describe('applyAirDirectionNotes', () => {
  const apt = (unit_no, plan_type, air_directions) => ({
    lottery_no: 2181,
    building_code: 'A1',
    unit_no,
    plan_type,
    air_directions,
  });
  const notesOf = (apartments) => {
    const set = /** @type {any} */ ({ apartments, warnings: [] });
    const result = applyAirDirectionNotes(set, NOW);
    return { set, result };
  };

  it('writes one read-only note per known count, type-wide when the type is uniform', () => {
    const { set, result } = notesOf([
      apt(1, 'T-T4A', 3),
      apt(2, 'T-T4A', 3),
      apt(3, 'T-T5B', 2),
      apt(4, 'T-T5B', 3),
      apt(5, 'T-T6C', 2),
      apt(6, 'T-T6C', null),
    ]);
    expect(result).toEqual({
      notes: 5,
      uniformTypes: ['T-T4A'],
      mixedTypes: ['T-T5B', 'T-T6C'],
    });
    expect(set.computedNotes.codes).toEqual([AIR_DIRECTIONS_CODE]);
    expect(set.computedNotes.rows.map((r) => [r.unit_no, r.value, r.applies_to_plan_type])).toEqual(
      [
        [1, '3', true],
        [2, '3', true],
        [3, '2', false],
        [4, '3', false],
        [5, '2', false], // its type has an apartment with no count, so it is not known to be uniform
      ],
    );
    expect(set.computedNotes.rows[0]).toEqual({
      lottery_no: 2181,
      building_code: 'A1',
      unit_no: 1,
      note_code: AIR_DIRECTIONS_CODE,
      applies_to_plan_type: true,
      plan_type: 'T-T4A',
      is_read_only: true,
      value: '3',
      updated_at: NOW,
    });
  });

  it('keeps the computed notes of other codes', () => {
    const set = /** @type {any} */ ({
      apartments: [apt(1, 'T-T4A', 2)],
      warnings: [],
      computedNotes: { codes: ['view_type'], rows: [{ note_code: 'view_type' }] },
    });
    applyAirDirectionNotes(set, NOW);
    expect(set.computedNotes.codes).toEqual(['view_type', AIR_DIRECTIONS_CODE]);
    expect(set.computedNotes.rows.map((r) => r.note_code)).toEqual([
      'view_type',
      AIR_DIRECTIONS_CODE,
    ]);
  });
});

describe('runEtl with air directions', () => {
  it('stores the columns and the notes, uniform types type-wide', async () => {
    const target = await createTarget('memory');
    await runEtl({ file: FIXTURE_WORKBOOK, airFile: FIXTURE_AIR, target });
    const { apartments } = await target.readProject(2181);
    expect(apartments.filter((a) => a.air_directions !== null)).toHaveLength(406);
    for (const a of apartments)
      expect(a.air_directions).toBe(
        [a.air_east, a.air_west, a.air_north, a.air_south].filter(Boolean).length,
      );

    const { kinds, notes } = await target.readNotes(2181);
    expect(kinds.map((k) => k.code)).toContain(AIR_DIRECTIONS_CODE);
    const air = notes.filter((n) => n.note_code === AIR_DIRECTIONS_CODE);
    expect(air).toHaveLength(406);
    expect(air.every((n) => n.is_read_only)).toBe(true);
    // Type-wide exactly where every apartment of the type has the same count.
    const byType = Map.groupBy(apartments, (a) => a.plan_type);
    for (const n of air) {
      const counts = new Set(byType.get(n.plan_type)?.map((a) => a.air_directions));
      expect(n.applies_to_plan_type).toBe(counts.size === 1);
    }
    expect(air.some((n) => n.applies_to_plan_type)).toBe(true);
    expect(air.some((n) => !n.applies_to_plan_type)).toBe(true);
  });

  it('leaves the columns null without a CSV', async () => {
    const { set } = await runEtl({ file: FIXTURE_WORKBOOK, dryRun: true });
    expect(set.apartments.every((a) => a.air_directions === null)).toBe(true);
  });

  it('fails before the target is touched when the CSV is invalid', async () => {
    const target = await createTarget('memory');
    await expect(
      runEtl({
        file: FIXTURE_WORKBOOK,
        airCsv: { text: csv('C3,0,1,T-G5I,לא,כן,כן,כן,1'), fileName: 'bad.csv' },
        target,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(target.listRuns()).rejects.toThrow(/ensureSchema/);
  });
});

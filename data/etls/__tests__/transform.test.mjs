import { describe, expect, it } from 'vitest';
import { META, RAW } from '../../../src/test/fixtures/apartments.fixture';
import { toDatasetPayload } from '../../layer/rawRows.mjs';
import {
  APARTMENTS_SHEET,
  SUMMARY_SHEET,
  ValidationError,
  normLabel,
  splitStorageFloor,
  transform,
} from '../core/transform.mjs';
import { LOADED_AT, extractedFrom, realLoadSet, realSheets } from './helpers.mjs';

const run = (sheets) => transform(extractedFrom(sheets), { loadedAt: LOADED_AT });

/** Applies `edit` to a copy of the real sheets and returns the thrown validation errors. */
function errorsFor(edit) {
  const sheets = realSheets();
  edit(sheets);
  try {
    run(sheets);
  } catch (e) {
    if (e instanceof ValidationError) return e.errors;
    throw e;
  }
  return [];
}

/** Header index of a column in the apartments sheet. */
const colOf = (sheets, header) =>
  sheets[APARTMENTS_SHEET][0].findIndex((h) => normLabel(h) === header);

describe('transform: the real workbook', () => {
  const set = realLoadSet();

  it('loads every apartment, building and the project facts', () => {
    expect(set.apartments).toHaveLength(406);
    expect(set.buildings).toHaveLength(15);
    expect(set.apartments.filter((a) => a.is_target_price)).toHaveLength(325);
    expect(set.apartments.filter((a) => a.price === null)).toHaveLength(81);
    expect(set.project).toMatchObject({
      lottery_no: 2181,
      compound_no: 73438,
      city: 'חיפה',
      developer: META.dev,
      base_price_per_sqm: META.base,
      declared_units_total: 406,
      declared_target_units: 325,
      declared_target_share: 0.8,
      declared_target_area_total: 15097.59,
      loaded_at: LOADED_AT,
    });
    expect(set.warnings).toEqual([]);
  });

  it('keeps the summary sheet building order and declared figures', () => {
    expect(set.buildings.map((b) => b.code).slice(0, 4)).toEqual(['A1', 'B4', 'B5', 'B6']);
    expect(set.buildings[0]).toEqual({
      lottery_no: 2181,
      code: 'A1',
      plot: 211,
      display_order: 1,
      units: 82,
      declared_units: 82,
      declared_target_share: 0.866,
      declared_avg_area: 114.68,
    });
  });

  it('round-trips to the rows the site used to ship (frozen fixture), row for row', () => {
    const payload = toDatasetPayload(set);
    // The 16th element (balcony direction) comes from the CSV, not the workbook.
    expect(payload.rows.map((r) => r.slice(0, 15))).toEqual(RAW);
    expect(payload.rows.every((r) => r[15] === null)).toBe(true);
    expect(payload.meta).toEqual({ ...META, file: 'real.xlsx' });
    expect(payload.source).toMatchObject({ city: 'חיפה', compoundNo: 73438 });
  });

  it('records where each row came from', () => {
    expect(set.apartments[0]).toMatchObject({ source_row: 2, building_code: 'A1', unit_no: 1 });
    expect(set.apartments.at(-1)?.source_row).toBe(407);
  });
});

describe('transform: tolerant to edits in Excel', () => {
  it('finds columns by header text, in any order', () => {
    const sheets = realSheets();
    sheets[APARTMENTS_SHEET] = sheets[APARTMENTS_SHEET].map((r) => [...r].reverse());
    expect(run(sheets).apartments).toEqual(realLoadSet().apartments);
  });

  it('skips blank rows but keeps true row numbers', () => {
    const sheets = realSheets();
    sheets[APARTMENTS_SHEET].splice(2, 0, [null, null], ['  ', null]);
    const set = run(sheets);
    expect(set.apartments).toHaveLength(406);
    expect(set.apartments[1]?.source_row).toBe(5);
  });

  it('warns about (and ignores) extra columns', () => {
    const sheets = realSheets();
    sheets[APARTMENTS_SHEET].forEach((r, i) => r.push(i === 0 ? 'הערות' : 'x'));
    expect(run(sheets).warnings).toEqual([`${APARTMENTS_SHEET}: column "הערות" is not loaded`]);
  });

  it('accepts Hebrew punctuation variants in labels', () => {
    const sheets = realSheets();
    sheets[APARTMENTS_SHEET][0] = sheets[APARTMENTS_SHEET][0].map((h) =>
      String(h).replace(/"/g, '״'),
    );
    sheets[SUMMARY_SHEET] = sheets[SUMMARY_SHEET].map((r) => [
      String(r[0] ?? '').replace(/'/g, '׳'),
      ...r.slice(1),
    ]);
    expect(run(sheets).apartments).toHaveLength(406);
  });

  it('parses numbers typed as text and normalizes storage floors', () => {
    const sheets = realSheets();
    const row = sheets[APARTMENTS_SHEET][1];
    row[colOf(sheets, 'מחיר דירה סופי (₪)')] = '1,791,623 ₪';
    row[colOf(sheets, 'קומת מחסן')] = '-2.00';
    const a = run(sheets).apartments[0];
    expect(a).toMatchObject({
      price: 1791623,
      storage_floor: '-2',
      storage_level: '-2',
      storage_sub: '',
    });
  });

  it('defaults optional cells (free-market apartment without price, no storage)', () => {
    const sheets = realSheets();
    const row = sheets[APARTMENTS_SHEET].find((r) => r[11] === 'לא');
    if (!row) throw new Error('no free-market row');
    row[colOf(sheets, 'מספר מחסן')] = null;
    row[colOf(sheets, 'קומת מחסן')] = null;
    const a = run(sheets).apartments.find((x) => x.price === null && x.storage_no === '');
    expect(a).toMatchObject({ storage_floor: '', storage_level: '', storage_sub: '' });
  });
});

describe('transform: validation errors stop the run', () => {
  it('reports a missing sheet', () => {
    expect(errorsFor((s) => delete s[SUMMARY_SHEET])).toEqual([
      expect.stringContaining(`sheet "${SUMMARY_SHEET}" not found`),
    ]);
  });

  it('reports missing required columns', () => {
    const errors = errorsFor((s) => {
      s[APARTMENTS_SHEET] = s[APARTMENTS_SHEET].map((r) => r.slice(0, 12));
    });
    expect(errors).toEqual([expect.stringMatching(/missing column\(s\): "מחיר דירה סופי \(₪\)"/)]);
  });

  it('reports bad cells with their spreadsheet row', () => {
    const errors = errorsFor((s) => {
      s[APARTMENTS_SHEET][5][colOf(s, 'מכירה במסגרת מחיר מטרה')] = 'אולי';
      s[APARTMENTS_SHEET][6][colOf(s, 'שטח דירה (מ"ר)')] = 'abc';
      s[APARTMENTS_SHEET][7][colOf(s, 'קומה')] = null;
    });
    expect(errors).toEqual([
      'דירות row 6: "מכירה במסגרת מחיר מטרה": "אולי" is not כן / לא',
      'דירות row 7: "שטח דירה (מ"ר)": "abc" is not a number',
      'דירות row 8: "קומה" is empty',
    ]);
  });

  it('requires a price for target-price apartments and positive values', () => {
    const errors = errorsFor((s) => {
      s[APARTMENTS_SHEET][1][colOf(s, 'מחיר דירה סופי (₪)')] = null;
      s[APARTMENTS_SHEET][2][colOf(s, 'שטח דירה (מ"ר)')] = 0;
    });
    expect(errors).toEqual([
      'דירות row 2 (A1-1): a target-price apartment needs a price',
      'דירות row 3 (A1-2): area must be positive',
    ]);
  });

  it('rejects duplicate apartments and a building on two plots', () => {
    const errors = errorsFor((s) => {
      s[APARTMENTS_SHEET][3][colOf(s, 'מספר דירה')] = 1;
      s[APARTMENTS_SHEET][4][colOf(s, 'מספר מגרש בתב"ע')] = 999;
    });
    expect(errors).toEqual([
      'apartment A1-1 appears twice (rows 2 and 4)',
      'building A1 has more than one plot: 211, 999',
    ]);
  });

  it('requires the lottery number and base price in the summary', () => {
    const errors = errorsFor((s) => {
      s[SUMMARY_SHEET] = s[SUMMARY_SHEET].filter(
        (r) => !["מס' הגרלה", 'מחיר למ"ר כולל מע"מ בש"ח (ללא הנחה)'].includes(normLabel(r[0])),
      );
    });
    expect(errors).toEqual([
      `${SUMMARY_SHEET}: "מס' הגרלה" is missing`,
      `${SUMMARY_SHEET}: "מחיר למ"ר כולל מע"מ בש"ח (ללא הנחה)" is missing`,
    ]);
  });
});

describe('transform: warnings do not stop the run', () => {
  it('flags summary counts that disagree with the apartments sheet', () => {
    const sheets = realSheets();
    sheets[APARTMENTS_SHEET].splice(1, 1); // delete A1-1 without fixing the summary
    const set = run(sheets);
    expect(set.apartments).toHaveLength(405);
    expect(set.warnings).toEqual([
      'building A1: the summary says 82 units, the apartments sheet has 81',
      'the summary says 406 units, the apartments sheet has 405',
      'the summary says 325 target-price units, the apartments sheet has 324',
    ]);
  });

  it('flags a building missing from either sheet and a shared storage unit', () => {
    const sheets = realSheets();
    const code = colOf(sheets, 'מספר/שם מבנה');
    sheets[APARTMENTS_SHEET] = sheets[APARTMENTS_SHEET].map((r, i) =>
      i > 0 && r[code] === 'C14' ? r.with(code, 'Z9') : r,
    );
    sheets[APARTMENTS_SHEET][2][colOf(sheets, 'מספר מחסן')] =
      sheets[APARTMENTS_SHEET][1][colOf(sheets, 'מספר מחסן')];
    const set = run(sheets);
    expect(set.buildings.at(-1)).toMatchObject({
      code: 'Z9',
      display_order: 15,
      declared_units: null,
    });
    expect(set.warnings).toEqual([
      'building A1: storage 14 is assigned to apartments 1 and 2',
      `${SUMMARY_SHEET}: building C14 has no apartments (skipped)`,
      `${SUMMARY_SHEET}: building Z9 is not in the building table`,
    ]);
  });
});

describe('splitStorageFloor', () => {
  it.each([
    ['קרקע עליון', 'קרקע', 'עליון'],
    ['קרקע תחתון', 'קרקע', 'תחתון'],
    ['קרקע', 'קרקע', ''],
    ['-1', '-1', ''],
    ['', '', ''],
  ])('%s', (floor, level, sub) => {
    expect(splitStorageFloor(floor)).toEqual({ storage_level: level, storage_sub: sub });
  });

  it('rejects unknown text', () => {
    expect(() => splitStorageFloor('גג')).toThrow('not a storage floor');
  });
});

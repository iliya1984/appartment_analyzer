import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parkingSheet, parkingSheets, parkingSheetKey } from '@/data/parking/sheets';

const ROOT = process.cwd();

/** fixtures/parking_info.csv (frozen copy of data/files/parking/parking_info.csv) → spots. */
function assignedSpots() {
  const lines = readFileSync(join(ROOT, 'fixtures', 'parking_info.csv'), 'utf8')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .slice(1)
    .filter(Boolean);
  return lines.flatMap((line) => {
    // building, plot, unit, count, spots, level (the level may be quoted and hold commas)
    const m = /^(?<b>[^,]+),(?<plot>\d+),(?<unit>\d+),\d+,(?<spots>[^,]*),(?<level>.*)$/.exec(line);
    if (!m?.groups) throw new Error(`bad line: ${line}`);
    const { b, plot, unit, spots, level } = m.groups;
    const floors = (level ?? '').replace(/"/g, '').match(/\(?-?\d+-?\)?/g) ?? [];
    const levels = floors.map((f) => -Number(f.replace(/[()-]/g, '')));
    return (spots ?? '').split(/[+-]/).map((s, k) => ({
      apartment: `${b}-${unit}`,
      plot: Number(plot),
      spot: Number(s),
      floor: levels[levels.length === 1 ? 0 : k] ?? 0,
    }));
  });
}

describe('parking sheets (npm run parking:build)', () => {
  it('has the six parking levels of plots 211, 214 and 215', () => {
    expect(Object.keys(parkingSheets).sort()).toEqual(
      ['211/-1', '211/-2', '214/-1', '214/-2', '215/-1', '215/-2'].sort(),
    );
    expect(parkingSheetKey(211, -1)).toBe('211/-1');
    expect(parkingSheet(211, -1)).not.toBeNull();
    expect(parkingSheet(999, -1)).toBeNull();
  });

  it('has a rendered image of every sheet', () => {
    for (const s of Object.values(parkingSheets))
      expect(existsSync(join(ROOT, 'resources', 'parking_rendered', `${s.image}.webp`))).toBe(true);
  });

  it('finds every spot that the parking file assigns to an apartment', () => {
    const missing = assignedSpots()
      .filter((a) => !parkingSheet(a.plot, a.floor)?.spots[String(a.spot)])
      .map((a) => `${a.apartment}: ${a.plot}/${a.floor}/${a.spot}`);
    expect(missing).toEqual([]);
  });
});

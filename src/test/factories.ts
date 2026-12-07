import { buildDataset } from '@/domain/dataset';
import type { BalconyDirection, Dataset, ProjectMeta, RawRow } from '@/domain/types';

export const testMeta: ProjectMeta = {
  dev: 'יזם בדיקה',
  lottery: 1234,
  base: 15000,
  file: 'test.xlsx',
};

export interface RowInput {
  building?: string;
  plot?: number;
  unit?: number;
  plan?: string;
  sale?: string;
  floor?: number;
  rooms?: number;
  area?: number;
  outdoor?: number;
  storageArea?: number;
  parking?: number;
  target?: 0 | 1;
  price?: number | null;
  storageNo?: string;
  storageFloor?: string;
  /** Left out of the row (the 15-element workbook shape) when undefined. */
  balcony?: BalconyDirection | null;
  /** The air-directions count; left out when undefined (then balcony defaults to null). */
  air?: number | null;
  /**
   * The parking spots and their level text ("-1", "-2,-1"); when set the row has all 20 elements
   * (balcony and air default to null).
   */
  parkingSpots?: { p1: number | null; p2: number | null; floor: string | null };
}

/** A RawRow with sensible defaults (a 4-room regular apartment in A1). */
export function row(r: RowInput = {}): RawRow {
  const base = [
    r.building ?? 'A1',
    r.plot ?? 211,
    r.unit ?? 1,
    r.plan ?? 'T-T4A',
    r.sale ?? 'A',
    r.floor ?? 1,
    r.rooms ?? 4,
    r.area ?? 100,
    r.outdoor ?? 12,
    r.storageArea ?? 6,
    r.parking ?? 1,
    r.target ?? 1,
    r.price === undefined ? 1_500_000 : r.price,
    r.storageNo ?? '1',
    r.storageFloor ?? '-1',
  ] as const;
  if (r.parkingSpots) {
    const { p1, p2, floor } = r.parkingSpots;
    return [...base, r.balcony ?? null, r.air ?? null, p1, p2, floor];
  }
  if (r.air !== undefined) return [...base, r.balcony ?? null, r.air];
  return r.balcony === undefined ? base : [...base, r.balcony];
}

export const dataset = (rows: RawRow[]): Dataset => buildDataset(rows, testMeta);

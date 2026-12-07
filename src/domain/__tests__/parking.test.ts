import { describe, expect, it } from 'vitest';
import { rawRowSchema } from '@/domain/datasetPayload';
import { parkingLevels, parseParkingFloors, parseParkingSpots } from '@/domain/parking';
import { dataset, row } from '@/test/factories';

describe('parseParkingFloors', () => {
  it('reads one level, or one per spot', () => {
    expect(parseParkingFloors('-1')).toEqual([-1]);
    expect(parseParkingFloors('-2,-1')).toEqual([-2, -1]);
  });

  it('gives nothing for a missing or bad text', () => {
    expect(parseParkingFloors(null)).toEqual([]);
    expect(parseParkingFloors('')).toEqual([]);
    expect(parseParkingFloors('קרקע')).toEqual([]);
    expect(parseParkingFloors('1')).toEqual([]);
  });
});

describe('parseParkingSpots', () => {
  it('pairs each spot with its level', () => {
    expect(parseParkingSpots(46, 47, '-1')).toEqual([
      { number: 46, floor: -1 },
      { number: 47, floor: -1 },
    ]);
    expect(parseParkingSpots(142, 143, '-2,-1')).toEqual([
      { number: 142, floor: -2 },
      { number: 143, floor: -1 },
    ]);
  });

  it('leaves out missing spots and spots without a level', () => {
    expect(parseParkingSpots(7, null, '-2')).toEqual([{ number: 7, floor: -2 }]);
    expect(parseParkingSpots(7, 8, null)).toEqual([]);
    expect(parseParkingSpots(null, null, null)).toEqual([]);
  });
});

describe('parkingLevels', () => {
  it('lists the levels once, in spot order', () => {
    expect(parkingLevels(parseParkingSpots(1, 2, '-1'))).toEqual([-1]);
    expect(parkingLevels(parseParkingSpots(1, 2, '-2,-1'))).toEqual([-2, -1]);
  });
});

describe('parking spots in the dataset', () => {
  it('reads the 18th–20th row elements, and none from older rows', () => {
    const ds = dataset([
      row({ unit: 1, parkingSpots: { p1: 46, p2: 47, floor: '-1' } }),
      row({ unit: 2, balcony: 'N' }),
    ]);
    expect(ds.apartments.find((a) => a.number === 1)?.parkingSpots).toEqual([
      { number: 46, floor: -1 },
      { number: 47, floor: -1 },
    ]);
    expect(ds.apartments.find((a) => a.number === 2)?.parkingSpots).toEqual([]);
  });

  it('accepts the 20-element rows from the API', () => {
    const r = row({ parkingSpots: { p1: 1, p2: null, floor: '-2' } });
    expect(r).toHaveLength(20);
    expect(rawRowSchema.parse(r)).toEqual(r);
    expect(() => rawRowSchema.parse([...r.slice(0, 17), 0, null, '-1'])).toThrow();
  });
});

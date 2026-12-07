/**
 * Parking spots: the database sends an apartment's two spot numbers and their level as text
 * ("-1", or one level per spot when they differ: "-2,-1"; data/etls/core/parking.mjs).
 */
import type { ParkingSpot } from './types';

/** The levels of the parking-floor text, one per spot; [] when it is not a list of levels. */
export function parseParkingFloors(text: string | null | undefined): number[] {
  if (!text) return [];
  const floors = text.split(',').map((p) => Number(p.trim()));
  return floors.every((f) => Number.isInteger(f) && f < 0) ? floors : [];
}

/**
 * An apartment's spots, in order. A spot without a known level is left out (the site can only
 * show a spot on a parking sheet when it knows the level).
 */
export function parseParkingSpots(
  parking1: number | null | undefined,
  parking2: number | null | undefined,
  floorText: string | null | undefined,
): ParkingSpot[] {
  const floors = parseParkingFloors(floorText);
  const spots: ParkingSpot[] = [];
  [parking1, parking2].forEach((number, k) => {
    const floor = floors[floors.length === 1 ? 0 : k];
    if (number != null && floor !== undefined) spots.push({ number, floor });
  });
  return spots;
}

/** The levels of the spots, without repeats, in spot order ([-2, -1]). */
export const parkingLevels = (spots: readonly ParkingSpot[]): number[] => [
  ...new Set(spots.map((s) => s.floor)),
];

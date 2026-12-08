/**
 * One row of the contractor's price workbook ("דירות" sheet), in column order:
 * [building, plot, unitNo, planType, saleType, floor, rooms, area, outdoorArea, storageArea,
 *  parking, isTargetPrice (1|0), price | null, storageNo, storageFloor, balconyDirection?,
 *  airDirections?, parking1?, parking2?, parkingFloor?]
 * balconyDirection, airDirections and the parking spots come from the database (the ETL merges
 * data/files/balcony_directions.csv, almogim_2181_air_directions_v.csv and
 * parking/parking_info.csv); rows parsed from an uploaded workbook have none of them.
 * parkingFloor is the level ("-1"), or one level per spot when they differ ("-2,-1").
 */
export type RawRow = readonly [
  building: string,
  plot: number,
  unitNo: number,
  planType: string,
  saleType: string,
  floor: number,
  rooms: number,
  area: number,
  outdoorArea: number,
  storageArea: number,
  parking: number,
  isTargetPrice: 0 | 1,
  price: number | null,
  storageNo: string,
  storageFloor: string,
  balconyDirection?: BalconyDirection | null | undefined,
  airDirections?: number | null | undefined,
  parking1?: number | null | undefined,
  parking2?: number | null | undefined,
  parkingFloor?: string | null | undefined,
];

/** One of an apartment's parking spots: its number on the parking sheet and its level (-1, -2). */
export interface ParkingSpot {
  number: number;
  floor: number;
}

/** The balcony directions, in compass (clockwise) order. */
export const BALCONY_DIRECTIONS = ['N', 'E', 'S', 'W'] as const;
/** Compass direction the balcony faces, in clockwise order from north. */
export type BalconyDirection = (typeof BALCONY_DIRECTIONS)[number];

export interface ProjectMeta {
  /** Developer / contractor name. */
  dev: string;
  lottery: number;
  /** Base price per m² incl. VAT, before discount (₪). */
  base: number;
  /** Source workbook file name. */
  file: string;
}

/** Third letter of the plan type: T = regular, G = garden, P = penthouse. */
export type ApartmentKind = 'T' | 'G' | 'P';
export type PriceCategory = 'target' | 'free';
/** 'קרקע' (ground) or a numeric level such as '-1'. */
export type StorageFloor = string;
export type StorageSub = '' | 'עליון' | 'תחתון';

export interface StorageUnit {
  no: string;
  area: number;
  floor: StorageFloor;
  sub: StorageSub;
}

/** How a priced apartment compares with its peer group (same plan, or same rooms + kind). */
export interface PeerComparison {
  key: string;
  /** Hebrew label used in sentences, e.g. "מתוכנית T-T5A". */
  label: string;
  /** Mean price per m² of the group. */
  mean: number;
  /** pricePerSqm / mean - 1. */
  delta: number;
  /** 1 = cheapest per m² in the group. */
  rank: number;
  size: number;
  min: number;
  max: number;
  /** Mean outdoor area (balcony / garden) of the group. */
  meanOutdoor: number;
}

export interface Apartment {
  id: string;
  building: string;
  plot: number;
  number: number;
  planType: string;
  saleType: string;
  floor: number;
  rooms: number;
  /** min(6, floor(rooms)) — used by the rooms filter and peer grouping. */
  roomsBucket: number;
  area: number;
  outdoor: number;
  kind: ApartmentKind;
  parking: number;
  category: PriceCategory;
  price: number | null;
  pricePerSqm: number | null;
  storage: StorageUnit;
  /** Null when the database has no direction for the apartment. */
  balconyDirection: BalconyDirection | null;
  /** How many directions the apartment is open to (0–4); null when the database has none. */
  airDirections: number | null;
  /** The apartment's parking spots, in order; empty when the database has none. */
  parkingSpots: ParkingSpot[];
  isTopFloor: boolean;
  isBottomFloor: boolean;
  comparison: PeerComparison | null;
}

export interface BuildingStats {
  id: string;
  units: number;
  plot: number;
  floorMin: number;
  floorMax: number;
  targetUnits: number;
  avgArea: number;
  priceMin: number | null;
  priceMax: number | null;
  avgStorageArea: number;
}

export interface Dataset {
  meta: ProjectMeta;
  apartments: readonly Apartment[];
  byId: ReadonlyMap<string, Apartment>;
  /** Building ids in display order (letter, then number). */
  buildings: readonly string[];
  buildingStats: ReadonlyMap<string, BuildingStats>;
}

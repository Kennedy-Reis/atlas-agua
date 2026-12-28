/**
 * The map in plain data, copied from godot/src/rules/world_layout.gd so that both
 * scenes describe the same place. tests/layout.test.ts compares the two files.
 *
 * Metres, x to the east and z to the south. Rectangles are [x, z, width, depth].
 */
export type Rect = readonly [x: number, z: number, width: number, depth: number];
export type Spot = readonly [x: number, z: number];
export type Point = readonly [x: number, y: number, z: number];

export const CHUNK_WATERFRONT = 0;
export const CHUNK_INLAND = 1;
export const CHUNK_NAMES = ['Orla', 'Centro'] as const;

export const BOUNDARY_Z = -10;
/** A chunk opens this close to the boundary and closes only beyond KEEP_MARGIN. */
export const LOAD_MARGIN = 14;
export const KEEP_MARGIN = 22;

export const WATER_Y = -1.6;
export const PIER_Y = -0.6;
export const GROUND: Rect = [-48, -80, 96, 120];
export const GANGWAY: Rect = [25.3, 40, 3.4, 10];
export const PONTOON: Rect = [14, 50, 32, 7];
export const TICKET_OFFICE: Rect = [36, 50.8, 6, 3];

export const BOAT_CENTER: Point = [29, WATER_Y, 60.6];
export const DECK_Y = -0.25;
export const DECK: Rect = [20, 58.7, 17, 3.8];
export const DECK_SPOT: Point = [24, DECK_Y, 60.4];
export const PIER_SPOT: Point = [24, PIER_Y, 55.6];
export const EMBARK_RANGE = 3.2;

export const SPAWN: Point = [-14, 0, 37];
export const SPAWN_YAW = Math.PI + 0.35;
export const VENDOR: Spot = [-13.6, 28.6];

export const MARKET: Rect = [-36, 10, 30, 16];
export const CUSTOMS_HOUSE: Rect = [34, 12, 14, 13];
export const THEATRE: Rect = [12, -100, 30, 20];
export const THEATRE_STEPS: Rect = [20, -80, 14, 2.4];
export const PLAZA: Rect = [-10, -80, 58, 16];
export const MONUMENT: Spot = [27, -71];

export const BLOCKS_WATERFRONT: readonly Rect[] = [
  [-48, -9, 43, 11],
  [3, -9, 19, 11],
  [32, -9, 16, 11],
];
export const BLOCKS_INLAND: readonly Rect[] = [
  [-48, -26, 43, 15],
  [3, -26, 19, 15],
  [32, -26, 16, 15],
  [-48, -56, 43, 22],
  [3, -56, 19, 22],
  [32, -56, 16, 22],
  [-48, -80, 38, 16],
  [-10, -94, 20, 14],
  [43, -94, 5, 14],
];
/** Out of reach, on both sides of the map and behind the theatre. */
export const BLOCKS_BEYOND: readonly Rect[] = [
  [-78, 10, 29, 16], [-78, -9, 30, 11], [-78, -26, 30, 15],
  [-78, -56, 30, 22], [-78, -80, 30, 16],
  [49, 12, 29, 13], [48, -9, 30, 11], [48, -26, 30, 15],
  [48, -56, 30, 22], [49, -80, 29, 16],
  [-78, -120, 156, 14],
];

export const STALLS: readonly Rect[] = [
  [6.2, 15, 3.6, 1.6],
  [13.2, 15, 3.6, 1.6],
  [6.2, 22.4, 3.6, 1.6],
  [13.2, 22.4, 3.6, 1.6],
];
export const VENDOR_STAND: Rect = [-12.7, 27.4, 2.6, 1.3];

export const STREET_LAMPS: readonly Spot[] = [
  [-32, 38.6], [-22, 38.6], [-6, 38.6], [4, 38.6],
  [16, 38.6], [23.4, 38.6], [30.6, 38.6], [42, 38.6],
  [-30, 9.2], [-12, 9.2], [5, 10], [20, 11], [33, 10],
  [22.8, -5], [31.2, -5], [-4.3, -5], [2.3, -5],
  [22.8, -18], [31.2, -18], [-4.3, -18], [2.3, -18],
  [-20, -26.8], [12, -33.2], [40, -26.8],
  [22.8, -45], [31.2, -45], [-4.3, -45], [2.3, -45],
  [-24, -56.8], [12, -56.8], [40, -56.8],
  [16, -65.5], [38, -65.5],
];
export const TREES: readonly Spot[] = [
  [-40, 37.6], [-28, 37.6], [-1, 37.8], [10, 37.6],
  [36, 37.6], [-45.5, 22], [-45.5, 13],
  [4, -68], [14, -72], [42, -68], [44, -76], [6, -76],
  [-5, -70],
];
export const GATE_POSTS: readonly Spot[] = [
  [22.5, BOUNDARY_Z], [31.5, BOUNDARY_Z],
  [-4.5, BOUNDARY_Z], [2.5, BOUNDARY_Z],
];
export const POST_HALF = 0.2;

export const WAYPOINTS: readonly Spot[] = [
  [-43, 34], [-21, 32], [-1, 34], [11.5, 33],
  [27, 35], [44, 34],
  [-42, 6], [-1, 6], [11.5, 7], [27, 6], [42, 6],
  [-1, 19.5], [8, 19.5], [15, 19.5], [27, 19.5],
  [-1, -30], [27, -30], [-42, -30], [42, -30],
  [-1, -60], [27, -60], [-42, -60], [42, -60],
  [20, -70], [27, -75.4], [34, -70],
];
export const STREETS: readonly (readonly [number, number])[] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5],
  [0, 6], [6, 7], [7, 8], [8, 9], [9, 10],
  [2, 11], [11, 7], [11, 12], [12, 13], [13, 14],
  [14, 4], [14, 9],
  [7, 15], [9, 16],
  [17, 15], [15, 16], [16, 18],
  [15, 19], [16, 20], [21, 19], [19, 20], [20, 22],
  [20, 23], [20, 25], [23, 24], [24, 25],
];
/** Waypoints where people rest: market, port gate, stalls, monument and theatre. */
export const STOPS: readonly number[] = [1, 4, 12, 13, 23, 24, 25];

export interface HouseRowPlan {
  /** Index of the first house in HOUSE_COLORS; each next house is three further. */
  readonly firstColor: number;
  readonly heights: readonly number[];
}

/**
 * Godot draws these from its own random generator, seeded with the rectangle.
 * They are written down here so that both scenes show the same houses.
 */
export const HOUSE_ROWS: ReadonlyMap<Rect, HouseRowPlan> = new Map(
  (
    [
      [BLOCKS_WATERFRONT[0], 0, [8.8, 9.4, 8.8, 5, 9.4, 9.4]],
      [BLOCKS_WATERFRONT[1], 0, [9.4, 8.8, 5.6]],
      [BLOCKS_WATERFRONT[2], 0, [5, 9.4]],
      [BLOCKS_INLAND[0], 6, [8.2, 5.6, 8.2, 5, 9.4, 9.4]],
      [BLOCKS_INLAND[1], 3, [9.4, 5.6, 8.2]],
      [BLOCKS_INLAND[2], 7, [5, 5]],
      [BLOCKS_INLAND[3], 1, [9.4, 8.2, 8.8, 5.6, 5.6, 9.4]],
      [BLOCKS_INLAND[4], 6, [5.6, 8.2, 9.4]],
      [BLOCKS_INLAND[5], 7, [9.4, 8.8]],
      [BLOCKS_INLAND[6], 2, [8.8, 8.2, 8.8, 5.6, 8.8]],
      [BLOCKS_INLAND[7], 5, [9.4, 5, 5.6]],
      [BLOCKS_INLAND[8], 1, [8.2]],
      [BLOCKS_BEYOND[0], 0, [8.8, 8.2, 9.4, 5]],
      [BLOCKS_BEYOND[1], 3, [9.4, 8.8, 5, 8.2]],
      [BLOCKS_BEYOND[2], 3, [9.4, 5, 5.6, 9.4]],
      [BLOCKS_BEYOND[3], 7, [5.6, 5, 8.2, 8.2]],
      [BLOCKS_BEYOND[4], 5, [8.8, 9.4, 8.2, 8.8]],
      [BLOCKS_BEYOND[5], 0, [9.4, 8.8, 8.8, 9.4]],
      [BLOCKS_BEYOND[6], 1, [8.2, 8.8, 8.8, 5]],
      [BLOCKS_BEYOND[7], 5, [5.6, 8.2, 8.2, 8.8]],
      [BLOCKS_BEYOND[8], 3, [9.4, 8.8, 5, 8.2]],
      [BLOCKS_BEYOND[9], 5, [9.4, 5.6, 8.8, 5]],
      [BLOCKS_BEYOND[10], 0, [
        8.8, 8.8, 8.2, 8.8, 8.8, 9.4, 5.6, 8.8, 5.6, 9.4, 5,
        9.4, 5.6, 8.8, 5, 8.2, 5, 5, 8.2, 5, 9.4,
      ]],
    ] as const
  ).map(([rect, firstColor, heights]) => [rect, {firstColor, heights}]),
);

export function centerOf([x, z, width, depth]: Rect): Spot {
  return [x + width / 2, z + depth / 2];
}

export function contains([x, z, width, depth]: Rect, spot: Spot, grow = 0): boolean {
  return (
    spot[0] > x - grow && spot[0] < x + width + grow &&
    spot[1] > z - grow && spot[1] < z + depth + grow
  );
}

export function chunkAt(z: number): number {
  return z >= BOUNDARY_Z ? CHUNK_WATERFRONT : CHUNK_INLAND;
}

/** Whether a chunk should be open for a player at z. */
export function wantsChunk(chunk: number, z: number, alreadyOpen: boolean): boolean {
  const margin = alreadyOpen ? KEEP_MARGIN : LOAD_MARGIN;
  return chunk === CHUNK_WATERFRONT ? z > BOUNDARY_Z - margin : z < BOUNDARY_Z + margin;
}

export function propsIn(spots: readonly Spot[], chunk: number): Spot[] {
  return spots.filter((spot) => chunkAt(spot[1]) === chunk);
}

function around([x, z]: Spot, half: number): Rect {
  return [x - half, z - half, half * 2, half * 2];
}

/** Everything that stops a walker, in one chunk. */
export function solids(chunk: number): Rect[] {
  const large: Rect[] =
    chunk === CHUNK_WATERFRONT
      ? [...BLOCKS_WATERFRONT, MARKET, CUSTOMS_HOUSE, VENDOR_STAND, TICKET_OFFICE, ...STALLS]
      : [...BLOCKS_INLAND, THEATRE, THEATRE_STEPS, around(MONUMENT, 1.5)];
  const posts = [STREET_LAMPS, TREES, GATE_POSTS].flatMap((spots) => propsIn(spots, chunk));
  return [...large, ...posts.map((spot) => around(spot, POST_HALF))];
}

export function heightAt([, z]: Spot): number {
  const along = (z - GANGWAY[1]) / GANGWAY[3];
  return PIER_Y * Math.min(1, Math.max(0, along));
}

/** Name shown on screen for the place around the player. */
export function placeName([x, z]: Spot, aboard: boolean): string {
  if (aboard) return 'Barco regional · Rio Negro';
  if (z > 40) return 'Porto Flutuante';
  if (z < -64) return 'Largo de São Sebastião · Teatro Amazonas';
  if (z < BOUNDARY_Z) return 'Centro Histórico';
  if (x < 1 && z > 10) return 'Mercado Adolpho Lisboa';
  if (x < 21 && z > 10) return 'Feira da Manaus Moderna';
  if (z <= 10) return 'Rua dos Barés';
  return 'Orla do Rio Negro';
}

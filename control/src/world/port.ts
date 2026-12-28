/** Floating pier and the white regional riverboat with blue trim. */
import {Matrix4, type Object3D} from 'three';
import {
  BOAT_CENTER, DECK_Y, GANGWAY, PIER_Y, PONTOON, TICKET_OFFICE, WATER_Y, centerOf, type Point,
} from '../layout.ts';
import {MeshBuilder, at, facing} from '../meshBuilder.ts';
import {
  BOAT_BLUE, CLAY_TILE, DARK_WOOD, GLASS, GOLD, HULL_RED, IRON, MARKET_YELLOW, MOSAIC_BLUE,
  MOSAIC_GREEN, MOSAIC_RED, MOSAIC_YELLOW, STEEL, WHITE, WOOD, darkened,
} from '../palette.ts';
import {SignLabel, signBoard} from './signs.ts';

const HALF_LENGTH = 11;
const HULL_TOP = 1.75;
const FLOOR = DECK_Y - WATER_Y;

export function paintPier(builder: MeshBuilder, parent: Object3D): void {
  const y = PIER_Y;
  paintGangway(builder);
  const [px, pz, width, depth] = PONTOON;
  const [middleX, middleZ] = centerOf(PONTOON);
  builder.box([middleX, y - 0.25, middleZ], [width, 0.25, depth], WOOD);
  for (let i = 0; i < 16; i++) {
    builder.box([px + 1 + i * 2, y - 0.02, middleZ], [0.08, 0.04, depth], DARK_WOOD);
  }
  // Steel floats: the pier rises and falls with the river.
  for (let i = 0; i < 6; i++) {
    builder.box([px + 2.8 + i * 5.3, WATER_Y - 0.4, middleZ], [3.2, 1.2, depth + 0.6], STEEL);
  }
  for (const x of [16, 21, 27, 33, 39, 44.5]) {
    builder.prism([x, y, pz + depth - 0.4], 0.2, 0.26, 0.5, 8, IRON);
  }
  paintOffice(builder, parent);
  const posts = 39.6;
  for (const x of [24.9, 29.1]) {
    builder.box([x, 0, posts], [0.24, 4.6, 0.24], IRON);
  }
  for (const turn of [0, 2]) {
    const frame = facing([27, 4.1, posts + (turn === 0 ? 0.08 : -0.08)], turn);
    parent.add(signBoard(builder, frame, 'PORTO FLUTUANTE', [5, 0.95], 0.5));
  }
}

function paintGangway(builder: MeshBuilder): void {
  const y = PIER_Y;
  const [west, near, width, depth] = GANGWAY;
  const [east, far] = [west + width, near + depth];
  builder.quad([west, y, far], [east, y, far], [east, 0, near], [west, 0, near], WOOD);
  for (let i = 0; i < 9; i++) {
    const along = (i + 0.5) / 9;
    builder.box(
      [(west + east) / 2, y * along - 0.02, near + depth * along], [width, 0.06, 0.12], DARK_WOOD,
    );
  }
  for (const x of [west + 0.06, east - 0.06]) {
    for (let i = 0; i < 5; i++) {
      const along = i / 4;
      builder.box([x, y * along, near + depth * along], [0.1, 1, 0.1], GOLD);
    }
    const [a, b, c, d]: Point[] = [
      [x, y + 1, far], [x, y + 0.88, far], [x, 0.88, near], [x, 1, near],
    ];
    builder.quad(a, b, c, d, GOLD);
    builder.quad(d, c, b, a, GOLD);
  }
}

function paintOffice(builder: MeshBuilder, parent: Object3D): void {
  const [x, z] = centerOf(TICKET_OFFICE);
  const [, , width, depth] = TICKET_OFFICE;
  builder.box([x, PIER_Y, z], [width, 2.8, depth], MARKET_YELLOW);
  builder.gable([x, PIER_Y + 2.8, z], [width + 0.8, 1.1, depth + 0.8], CLAY_TILE, true);
  builder.frame = at(x, PIER_Y, z + depth / 2 + 0.02);
  for (const side of [-1.8, 1.8]) {
    builder.panel([side, 1, 0], 1.6, 1, WHITE);
    builder.panel([side, 1.08, 0.02], 1.44, 0.84, GLASS);
  }
  builder.frame = new Matrix4();
  const frame = at(x, PIER_Y + 2.4, z + depth / 2 + 0.08);
  parent.add(signBoard(builder, frame, 'PASSAGENS', [2.8, 0.55], 0.32, BOAT_BLUE));
}

/** Hull, main deck and hammocks: what stays visible while aboard. */
export function paintHull(builder: MeshBuilder): void {
  builder.frame = at(...BOAT_CENTER);
  // Outline from stern to bow as [x, half beam].
  const outline = [[-HALF_LENGTH, 1.9], [-9, 2.3], [6, 2.3], [9, 1.4], [HALF_LENGTH, 0.05]] as const;
  const bands = [
    {low: -0.5, high: 0.25, beamLow: 0.8, beamHigh: 0.88, color: HULL_RED},
    {low: 0.25, high: 1.3, beamLow: 0.88, beamHigh: 1, color: WHITE},
    {low: 1.3, high: HULL_TOP, beamLow: 1, beamHigh: 1, color: BOAT_BLUE},
  ];
  for (const {low, high, beamLow, beamHigh, color} of bands) {
    for (let i = 0; i < outline.length - 1; i++) {
      const [px, pz] = outline[i];
      const [qx, qz] = outline[i + 1];
      builder.quad(
        [px, low, pz * beamLow], [qx, low, qz * beamLow],
        [qx, high, qz * beamHigh], [px, high, pz * beamHigh], color,
      );
      builder.quad(
        [qx, low, -qz * beamLow], [px, low, -pz * beamLow],
        [px, high, -pz * beamHigh], [qx, high, -qz * beamHigh], color,
      );
    }
    const [sternX, sternZ] = outline[0];
    builder.quad(
      [sternX, low, -sternZ * beamLow], [sternX, low, sternZ * beamLow],
      [sternX, high, sternZ * beamHigh], [sternX, high, -sternZ * beamHigh], color,
    );
  }
  // Inner side of the bulwark, and the deck.
  for (let i = 0; i < outline.length - 1; i++) {
    const [px, pz] = outline[i];
    const [qx, qz] = outline[i + 1];
    builder.quad(
      [qx, FLOOR, qz * 0.97], [px, FLOOR, pz * 0.97], [px, HULL_TOP, pz], [qx, HULL_TOP, qz], WHITE,
    );
    builder.quad(
      [px, FLOOR, -pz * 0.97], [qx, FLOOR, -qz * 0.97],
      [qx, HULL_TOP, -qz], [px, HULL_TOP, -pz], WHITE,
    );
    builder.quad([px, FLOOR, pz], [qx, FLOOR, qz], [qx, FLOOR, -qz], [px, FLOOR, -pz], WOOD);
  }
  [MOSAIC_RED, MOSAIC_YELLOW, MOSAIC_BLUE, MOSAIC_GREEN].forEach((color, i) => {
    paintHammock(builder, [0.2 + i * 1.3, FLOOR + 1.45, -0.9], color);
  });
}

function paintHammock(builder: MeshBuilder, [x, y, z]: Point, color: number): void {
  let [previousY, previousZ] = [y, z - 1.1];
  for (let i = 1; i <= 6; i++) {
    const sag = Math.sin((i / 6) * Math.PI);
    const [nextY, nextZ] = [y - sag * 0.75, z - 1.1 + (2.2 * i) / 6];
    const half = 0.12 + sag * 0.3;
    const near: [Point, Point] = [[x - half, nextY, nextZ], [x + half, nextY, nextZ]];
    const far: [Point, Point] = [[x - half, previousY, previousZ], [x + half, previousY, previousZ]];
    builder.quad(near[0], near[1], far[1], far[0], color);
    builder.quad(far[0], far[1], near[1], near[0], darkened(color, 0.2));
    [previousY, previousZ] = [nextY, nextZ];
  }
}

/** Upper deck, wheelhouse and roof: hidden while the player walks below them. */
export function paintSuperstructure(builder: MeshBuilder): void {
  const boat = at(...BOAT_CENTER);
  builder.frame = boat;
  const upper = FLOOR + 2.4;
  for (const level of [FLOOR, upper]) {
    for (const x of [-9, -6, -3, 0, 3, 5.6]) {
      for (const z of [-2.1, 2.1]) {
        builder.box([x, level, z], [0.12, 2.4, 0.12], WHITE);
      }
    }
  }
  for (const y of [upper, upper + 2.3]) {
    builder.box([-1.6, y, 0], [16, 0.14, 4.7], WHITE, true);
    builder.box([-1.6, y + 0.02, 0], [16.1, 0.24, 4.8], BOAT_BLUE, true);
  }
  for (const z of [-2.2, 2.2]) {
    for (const y of [0.55, 0.95]) {
      builder.box([-1.6, upper + y, z], [15.6, 0.07, 0.07], BOAT_BLUE, true);
    }
  }
  // Cabins aft, wheelhouse ahead.
  builder.box([-6, upper + 0.2, 0], [5, 2.1, 3.4], WHITE);
  builder.box([4.4, upper + 0.2, 0], [3, 2.1, 3.4], WHITE);
  for (const turn of [0, 2]) {
    builder.frame = boat.clone().multiply(facing([0, 0, 0], turn));
    const mirror = turn === 0 ? 1 : -1;
    for (const x of [-7.6, -6, -4.4, 3.7, 5.1]) {
      builder.panel([x * mirror, upper + 1, 1.72], 0.9, 0.8, BOAT_BLUE);
      builder.panel([x * mirror, upper + 1.08, 1.74], 0.74, 0.64, GLASS);
    }
  }
  builder.frame = boat.clone().multiply(facing([5.92, upper + 1, 0], 1));
  builder.panel([0, 0, 0], 2.8, 0.9, GLASS);
  builder.frame = boat;
  builder.prism([-4, upper + 2.5, 0], 0.35, 0.3, 1.4, 8, BOAT_BLUE);
  builder.prism([4.4, upper + 2.5, 0], 0.05, 0.04, 2.2, 5, STEEL);
}

export function addBoatName(parent: Object3D): void {
  const [x, y, z] = BOAT_CENTER;
  for (const turn of [0, 2]) {
    const frame = facing([x + 3.6, y + 0.95, z + (turn === 0 ? 2.36 : -2.36)], turn);
    parent.add(new SignLabel(frame, 'RIO NEGRO', 0.42, BOAT_BLUE));
  }
}

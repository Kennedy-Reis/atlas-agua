/**
 * Teatro Amazonas: salmon-pink walls, white trim and columns, and the dome with
 * its mosaic of coloured tiles.
 */
import type {Object3D} from 'three';
import {THEATRE, centerOf} from '../layout.ts';
import {at, facing, type MeshBuilder} from '../meshBuilder.ts';
import {
  DARK_WOOD, GLASS, GOLD, MOSAIC_BLUE, MOSAIC_GREEN, MOSAIC_RED, MOSAIC_YELLOW, STONE,
  THEATRE_PINK, THEATRE_ROSE, WHITE, lightened,
} from '../palette.ts';
import {SignLabel} from './signs.ts';

const PLINTH = 1.6;
const BODY_TOP = 12;
const DOME_Y = 18.6;
const [CENTER_X, CENTER_Z] = centerOf(THEATRE);

export function theatreSteps(builder: MeshBuilder, parent: Object3D): (() => void)[] {
  return [
    () => paintTheatreMasses(builder),
    () => paintDome(builder, 9, 28),
    () => paintPortico(builder),
    () => paintFrontWindows(builder),
    () => paintSideWindows(builder, 1),
    () => paintSideWindows(builder, 3),
    () => {
      const frame = at(CENTER_X, 11.6, CENTER_Z + 10.06);
      parent.add(new SignLabel(frame, 'TEATRO AMAZONAS', 0.62, DARK_WOOD));
    },
  ];
}

export function paintTheatreMasses(builder: MeshBuilder): void {
  builder.frame = at(CENTER_X, 0, CENTER_Z);
  builder.box([0, 0, 0], [30, PLINTH, 20], STONE);
  builder.box([0, PLINTH, -0.8], [28, 10.4, 17], THEATRE_PINK);
  builder.box([0, BODY_TOP, -0.8], [29, 0.5, 18], WHITE, true);
  builder.box([0, BODY_TOP + 0.5, -1.5], [17, 3.6, 13], THEATRE_ROSE);
  builder.box([0, BODY_TOP + 4.1, -1.5], [18, 0.4, 14], WHITE, true);
  // Drum and lantern.
  builder.prism([0, 16.5, -1.5], 6.5, 6.2, 2.1, 16, WHITE);
  builder.prism([0, DOME_Y + 6, -1.5], 1.1, 1, 1.6, 8, WHITE);
  builder.prism([0, DOME_Y + 7.6, -1.5], 1.35, 0, 1.5, 8, GOLD);
  builder.prism([0, DOME_Y + 9, -1.5], 0.1, 0, 1.6, 4, GOLD);
}

export function paintDome(builder: MeshBuilder, rings: number, segments: number): void {
  builder.frame = at(CENTER_X, 0, CENTER_Z);
  builder.dome([0, DOME_Y, -1.5], 6.1, 6.4, rings, segments, mosaicTile);
}

/** Diamonds of yellow, blue and red over green, above a yellow and blue band. */
function mosaicTile(ring: number, segment: number): number {
  if (ring === 0) return segment % 2 === 0 ? MOSAIC_YELLOW : MOSAIC_BLUE;
  if ((ring + segment) % 4 === 0 || (ring - segment + 28) % 4 === 0) return MOSAIC_YELLOW;
  if (ring % 4 === 2 && segment % 4 === 0) return MOSAIC_RED;
  if (ring % 2 === 1 && segment % 4 === 2) return MOSAIC_BLUE;
  return MOSAIC_GREEN;
}

export function paintPortico(builder: MeshBuilder): void {
  builder.frame = at(CENTER_X, 0, CENTER_Z);
  // Steps down to the square.
  for (let i = 0; i < 4; i++) {
    const depth = 2.4 - i * 0.6;
    builder.box(
      [0, 0, 10 + depth / 2], [14 - i * 0.6, 0.4 * (i + 1), depth], lightened(STONE, 0.06 * i),
    );
  }
  // Two floors of columns ahead of a recessed wall.
  for (const x of [-6.2, -3.9, -1.6, 1.6, 3.9, 6.2]) {
    builder.prism([x, PLINTH, 9.4], 0.38, 0.32, 4.6, 8, WHITE);
    builder.prism([x, 6.8, 9.4], 0.34, 0.28, 4.4, 8, WHITE);
  }
  builder.box([0, 6.2, 8.9], [14, 0.6, 2.1], WHITE, true);
  builder.box([0, 11.2, 8.9], [14.4, 0.8, 2.2], WHITE, true);
  builder.gable([0, 12, 8.9], [14.6, 2.9, 2.2], WHITE);
  builder.triangle([-5.6, 12.35, 10.03], [5.6, 12.35, 10.03], [0, 14.4, 10.03], THEATRE_PINK);
  builder.disc([0, 13.1, 10.06], 0.6, GOLD);
  for (const x of [-6.6, 6.6]) {
    builder.prism([x, 12.4, 9.2], 0.3, 0.12, 1.5, 6, WHITE);
  }
}

function paintFrontWindows(builder: MeshBuilder): void {
  builder.frame = at(CENTER_X, 0, CENTER_Z + 7.73);
  for (const x of [-4.9, -2.75, 0, 2.75, 4.9]) {
    builder.arch([x, PLINTH, 0], 1.3, 3.9, WHITE, DARK_WOOD);
    builder.arch([x, 7, 0], 1.2, 3.4, WHITE, GLASS);
  }
  for (const x of [-12.2, -9.2, 9.2, 12.2]) {
    paintWindowPair(builder, x);
  }
  paintBalustrade(builder, 28.6);
}

function paintSideWindows(builder: MeshBuilder, quarterTurns: number): void {
  const out = quarterTurns === 1 ? 14.03 : -14.03;
  builder.frame = facing([CENTER_X + out, 0, CENTER_Z - 0.8], quarterTurns);
  for (const x of [-6.6, -3.3, 0, 3.3, 6.6]) {
    paintWindowPair(builder, x);
  }
  paintBalustrade(builder, 17.6);
}

function paintWindowPair(builder: MeshBuilder, x: number): void {
  builder.arch([x, 2.6, 0], 1.3, 2.9, WHITE, GLASS);
  builder.arch([x, 7.4, 0], 1.3, 3, WHITE, GLASS);
  builder.panel([x + 1.5, PLINTH, 0.02], 0.35, 10.4, WHITE);
  builder.box([x, 7, 0.25], [2, 0.2, 0.5], WHITE, true);
}

function paintBalustrade(builder: MeshBuilder, width: number): void {
  builder.panel([0, 6.2, 0.03], width - 0.8, 0.4, WHITE);
  builder.box([0, 13.2, 0.1], [width, 0.2, 0.3], WHITE, true);
  const posts = Math.round(width / 1.6);
  for (let i = 0; i <= posts; i++) {
    builder.box([width * (i / posts - 0.5), 12.5, 0.1], [0.2, 0.7, 0.2], WHITE);
  }
}

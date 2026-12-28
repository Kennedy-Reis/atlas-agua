/**
 * Mercado Adolpho Lisboa: mustard walls with terracotta trim, a clock tower over
 * the arched entrance and long clay-tile roofs.
 */
import type {Matrix4, Object3D} from 'three';
import {MARKET, centerOf, type Point} from '../layout.ts';
import {at, facing, type MeshBuilder} from '../meshBuilder.ts';
import {
  CLAY_RIDGE, CLAY_TILE, DARK_WOOD, GOLD, IRON, MARKET_YELLOW, MOSAIC_BLUE, MOSAIC_RED,
  MOSAIC_YELLOW, SIGN_GREEN, STONE, TERRACOTTA, WHITE,
} from '../palette.ts';
import {signBoard} from './signs.ts';

const HALL_HEIGHT = 7.6;
const WING_HEIGHT = 5.2;
const TOWER_HEIGHT = 12.4;
/** The tower stands this far ahead of the walls, on the river side. */
const TOWER_AHEAD = 0.15;
const FANLIGHT = [MOSAIC_RED, MOSAIC_YELLOW, MOSAIC_BLUE, MOSAIC_YELLOW, MOSAIC_RED];
const [CENTER_X, CENTER_Z] = centerOf(MARKET);
const [, , WIDTH, DEPTH] = MARKET;
const TOWER_Z = DEPTH / 2 - 2 + TOWER_AHEAD;

function wall(origin: Point, quarterTurns: number): Matrix4 {
  return at(CENTER_X, 0, CENTER_Z).multiply(facing(origin, quarterTurns));
}

export function marketSteps(builder: MeshBuilder, parent: Object3D): (() => void)[] {
  return [
    () => paintMarketMasses(builder),
    () => paintFront(builder, 0),
    () => paintFront(builder, 2),
    () => paintSides(builder),
    () => paintTower(builder),
    () => addSigns(builder, parent),
  ];
}

/** Walls, roofs and tower: enough to know the building from far away. */
export function paintMarketMasses(builder: MeshBuilder): void {
  builder.frame = at(CENTER_X, 0, CENTER_Z);
  builder.box([0, 0, 0], [WIDTH, 0.5, DEPTH], STONE);
  builder.box([0, 0, 0], [10, HALL_HEIGHT, DEPTH - 0.4], MARKET_YELLOW);
  paintRoof(builder, [0, HALL_HEIGHT], [10.8, 2.8, DEPTH]);
  for (const side of [-1, 1]) {
    builder.box([side * 9.9, 0, 0], [9.8, WING_HEIGHT, DEPTH - 0.8], MARKET_YELLOW);
    paintRoof(builder, [side * 9.9, WING_HEIGHT], [10.4, 2.3, DEPTH - 0.4]);
  }
  builder.box([0, 0, TOWER_Z], [4.6, TOWER_HEIGHT, 4], MARKET_YELLOW);
  builder.box([0, TOWER_HEIGHT, TOWER_Z], [5.3, 0.4, 4.7], WHITE, true);
  builder.prism([0, TOWER_HEIGHT + 0.4, TOWER_Z], 3.6, 0, 3.2, 4, CLAY_TILE, Math.PI / 4);
  builder.prism([0, TOWER_HEIGHT + 3.4, TOWER_Z], 0.12, 0, 1.6, 5, GOLD);
}

/** Gable roof with its ridge toward the river, and rows of tiles drawn on it. */
function paintRoof(
  builder: MeshBuilder, [x, y]: readonly [number, number], [width, height, depth]: Point,
): void {
  builder.gable([x, y, 0], [width, height, depth], CLAY_TILE);
  builder.box([x, y + height - 0.12, 0], [0.4, 0.25, depth], CLAY_RIDGE);
  for (const side of [-1, 1]) {
    for (const along of [0.25, 0.5, 0.75]) {
      builder.box(
        [x + (side * width * along) / 2, y + height * (1 - along) - 0.06, 0],
        [0.16, 0.12, depth], CLAY_RIDGE,
      );
    }
  }
}

function paintFront(builder: MeshBuilder, quarterTurns: number): void {
  builder.frame = wall([0, 0, 0], quarterTurns);
  const z = DEPTH / 2;
  const gateZ = quarterTurns === 0 ? z + TOWER_AHEAD + 0.03 : z - 0.17;
  builder.arch([0, 0, gateZ], 2.9, 5.2, WHITE, DARK_WOOD, 0.3);
  builder.fan([0, 3.75, gateZ + 0.07], 1.4, FANLIGHT, 10);
  for (let bar = 0; bar < 4; bar++) {
    builder.panel([-1.05 + bar * 0.7, 0, gateZ + 0.06], 0.1, 3.7, IRON);
  }
  const hallZ = z - 0.17;
  for (const x of [-3.7, 3.7]) {
    builder.arch([x, 0.5, hallZ], 1.3, 3.6, WHITE, IRON);
    builder.panel([x * 1.28, 0, hallZ + 0.02], 0.5, HALL_HEIGHT, TERRACOTTA);
  }
  builder.box([0, HALL_HEIGHT - 0.3, z - 0.2], [10.6, 0.35, 0.7], TERRACOTTA, true);
  for (const side of [-1, 1]) {
    paintWing(builder, side * 9.9, z - 0.38);
  }
}

function paintWing(builder: MeshBuilder, wingX: number, z: number): void {
  for (const x of [-2.9, 0, 2.9]) {
    builder.arch([wingX + x, 0.5, z], 1.5, 3.3, WHITE, IRON);
  }
  for (const x of [-4.6, 4.6]) {
    builder.panel([wingX + x, 0, z + 0.02], 0.5, WING_HEIGHT, TERRACOTTA);
  }
  builder.box([wingX, WING_HEIGHT - 0.3, z + 0.1], [10.2, 0.35, 0.6], TERRACOTTA, true);
  // Pediment over the wing, with a round window.
  const [y, front] = [WING_HEIGHT, z + 0.24];
  builder.triangle(
    [wingX - 4.7, y, front], [wingX + 4.7, y, front], [wingX, y + 2.05, front], MARKET_YELLOW,
  );
  builder.disc([wingX, y + 0.75, front + 0.03], 0.5, WHITE);
  builder.disc([wingX, y + 0.75, front + 0.05], 0.36, IRON);
}

function paintSides(builder: MeshBuilder): void {
  for (const turn of [1, 3]) {
    builder.frame = wall([turn === 1 ? 14.82 : -14.82, 0, 0], turn);
    for (const x of [-6, -3, 0, 3, 6]) {
      builder.arch([x, 0.8, 0], 1.4, 3, WHITE, IRON);
    }
    builder.panel([0, WING_HEIGHT - 0.5, 0.01], 15, 0.4, TERRACOTTA);
  }
}

function paintTower(builder: MeshBuilder): void {
  for (let turn = 0; turn < 4; turn++) {
    const out = turn % 2 === 0 ? 2.02 : 2.32;
    builder.frame = at(CENTER_X, 0, CENTER_Z + TOWER_Z)
      .multiply(facing([0, 0, 0], turn))
      .multiply(at(0, 0, out));
    const clockY = TOWER_HEIGHT - 2;
    builder.disc([0, clockY, 0], 1.35, TERRACOTTA, 18);
    builder.disc([0, clockY, 0.03], 1.12, WHITE, 18);
    // Hands at ten past ten.
    paintHand(builder, [0, clockY, 0.06], (150 * Math.PI) / 180, 0.6);
    paintHand(builder, [0, clockY, 0.06], (30 * Math.PI) / 180, 0.85);
    for (const x of [-1.85, 1.85]) {
      builder.panel([x, 7.6, 0.02], 0.4, TOWER_HEIGHT - 7.6, TERRACOTTA);
    }
    builder.panel([0, TOWER_HEIGHT - 4.1, 0.03], 4, 0.3, TERRACOTTA);
  }
}

function paintHand(builder: MeshBuilder, [x, y, z]: Point, angle: number, length: number): void {
  const [dx, dy] = [Math.cos(angle) * length, Math.sin(angle) * length];
  const [ax, ay] = [-Math.sin(angle) * 0.06, Math.cos(angle) * 0.06];
  builder.quad(
    [x - ax, y - ay, z], [x + dx - ax, y + dy - ay, z],
    [x + dx + ax, y + dy + ay, z], [x + ax, y + ay, z], SIGN_GREEN,
  );
}

function addSigns(builder: MeshBuilder, parent: Object3D): void {
  for (const turn of [0, 2]) {
    const out = turn === 0 ? DEPTH / 2 + TOWER_AHEAD + 0.1 : DEPTH / 2 - 0.1;
    const frame = wall([0, 6.55, turn === 0 ? out : -out], turn);
    parent.add(signBoard(builder, frame, 'MERCADO\nADOLPHO LISBOA', [5.4, 1.5], 0.46));
  }
}

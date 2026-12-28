/** Small open-air fair: striped awnings over crates of regional produce. */
import {Matrix4, type Object3D} from 'three';
import {STALLS, VENDOR_STAND, centerOf, type Rect} from '../layout.ts';
import {at, facing, type MeshBuilder} from '../meshBuilder.ts';
import {AWNINGS, DARK_WOOD, GOODS, WHITE, WOOD} from '../palette.ts';
import {signBoard} from './signs.ts';

export function fairSteps(builder: MeshBuilder, parent: Object3D): (() => void)[] {
  return [
    ...STALLS.map((rect, i) => () => paintStall(builder, rect, i)),
    () => paintStall(builder, VENDOR_STAND, 0),
    () => addSign(builder, parent),
  ];
}

function paintStall(builder: MeshBuilder, rect: Rect, index: number): void {
  const [middleX, middleZ] = centerOf(rect);
  const [, , width, depth] = rect;
  builder.frame = at(middleX, 0, middleZ);
  builder.box([0, 0, 0], [width, 0.85, depth], WOOD);
  for (const x of [-width / 2 + 0.06, width / 2 - 0.06]) {
    for (const z of [-depth / 2 + 0.06, depth / 2 - 0.06]) {
      builder.box([x, 0, z], [0.1, 2.35, 0.1], DARK_WOOD);
    }
  }
  const stripes = 7;
  const stripe = (width + 0.6) / stripes;
  for (let i = 0; i < stripes; i++) {
    const color = i % 2 === 0 ? AWNINGS[index % 4] : WHITE;
    const x = (i - (stripes - 1) / 2) * stripe;
    builder.gable([x, 2.3, 0], [stripe, 0.75, depth + 1.1], color, true);
    for (const side of [-1, 1]) {
      builder.box([x, 2.08, (side * (depth + 1.06)) / 2], [stripe, 0.24, 0.04], color, true);
    }
  }
  const crates = 3;
  for (let i = 0; i < crates; i++) {
    const x = width * ((i + 0.5) / crates - 0.5);
    const goods = GOODS[(index * 2 + i) % GOODS.length];
    builder.box([x, 0.85, 0], [width / crates - 0.14, 0.16, depth - 0.3], DARK_WOOD);
    for (const dx of [-0.24, 0.24]) {
      for (const dz of [-0.36, 0, 0.36]) {
        builder.prism([x + dx, 1, dz], 0.2, 0.08, 0.24, 6, goods);
      }
    }
  }
}

function addSign(builder: MeshBuilder, parent: Object3D): void {
  builder.frame = new Matrix4();
  const [, z, , depth] = STALLS[2];
  const front = z + depth - 0.2;
  for (const x of [9.7, 13.3]) {
    builder.box([x, 0, front], [0.16, 4.7, 0.16], DARK_WOOD);
  }
  for (const turn of [0, 2]) {
    const frame = facing([11.5, 4, front + (turn === 0 ? 0.08 : -0.08)], turn);
    parent.add(signBoard(builder, frame, 'FEIRA DA\nMANAUS MODERNA', [5, 1.5], 0.46));
  }
}

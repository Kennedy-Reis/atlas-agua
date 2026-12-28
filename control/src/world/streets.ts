/** Houses, lamps, trees, shop signs, street plates, customs house and monument. */
import {Matrix4, type Object3D} from 'three';
import {
  BOUNDARY_Z, CHUNK_WATERFRONT, CUSTOMS_HOUSE, HOUSE_ROWS, MONUMENT, STREET_LAMPS, TREES, centerOf,
  propsIn, type Point, type Rect, type Spot,
} from '../layout.ts';
import {at, facing, type MeshBuilder} from '../meshBuilder.ts';
import {
  BOAT_BLUE, BRICK, CLAY_TILE, DARK_LEAF, DARK_WOOD, GLASS, HOUSES, IRON, LAMP_GLOW, LEAF, STONE,
  TERRACOTTA, WHITE, darkened, lightened,
} from '../palette.ts';
import {signBoard, textWidth} from './signs.ts';

/** Text, position on the wall, quarter turns (0 south, 1 east, 2 north, 3 west). */
type Plate = readonly [text: string, spot: Point, turn: number, isStreet?: boolean];

const PLATES: readonly Plate[] = [
  ['CAFÉ REGIONAL', [-30, 3.75, 2.1], 0],
  ['ARMARINHO', [-15, 3.75, 2.1], 0],
  ['REDES E CORDAS', [12.5, 3.75, 2.1], 0],
  ['FARMÁCIA', [40, 3.75, 2.1], 0],
  ['ALFÂNDEGA', [41, 6.9, 25.3], 0],
  ['Rua dos Barés', [6, 3, 2.08], 0, true],
  ['Av. Eduardo Ribeiro', [22.08, 3, 0.2], 1, true],
  ['Rua Marechal Deodoro', [-4.92, 3, 0.2], 1, true],
  ['TACACÁ E AÇAÍ', [12.5, 3.75, -33.9], 0],
  ['LIVRARIA', [40, 3.75, -33.9], 0],
  ['PADARIA', [-20, 3.75, -26.1], 2],
  ['ARTESANATO', [12.5, 3.75, -56.1], 2],
  ['Rua Saldanha Marinho', [6, 3, -33.92], 0, true],
  ['Rua Dez de Julho', [19, 3, -56.08], 2, true],
  ['Av. Eduardo Ribeiro', [22.08, 3, -36], 1, true],
  ['Av. Eduardo Ribeiro', [31.92, 3, -24], 3, true],
];

export function signSteps(
  builder: MeshBuilder, parent: Object3D, chunk: number,
): (() => void)[] {
  const isHere = ([, [, , z]]: Plate): boolean => (z >= BOUNDARY_Z) === (chunk === CHUNK_WATERFRONT);
  return PLATES.filter(isHere).map(([text, spot, turn, isStreet = false]) => () => {
    const letters = isStreet ? 0.24 : 0.42;
    const size = [textWidth(text, letters) + 0.45, letters * 1.9] as const;
    const color = isStreet ? BOAT_BLUE : TERRACOTTA;
    parent.add(signBoard(builder, facing(spot, turn), text, size, letters, color));
  });
}

export function propSteps(builder: MeshBuilder, chunk: number): (() => void)[] {
  return [
    ...propsIn(STREET_LAMPS, chunk).map((spot) => () => paintLamp(builder, spot)),
    ...propsIn(TREES, chunk).map((spot) => () => paintTree(builder, spot)),
  ];
}

/** Cast-iron lamp with two globes. */
function paintLamp(builder: MeshBuilder, [x, z]: Spot): void {
  builder.frame = at(x, 0, z);
  builder.prism([0, 0, 0], 0.2, 0.12, 0.6, 6, IRON);
  builder.prism([0, 0.6, 0], 0.07, 0.06, 3.4, 5, IRON);
  builder.box([0, 3.75, 0], [1.1, 0.08, 0.08], IRON, true);
  for (const side of [-0.5, 0.5]) {
    builder.prism([side, 3.83, 0], 0.12, 0.2, 0.2, 6, LAMP_GLOW);
    builder.prism([side, 4.03, 0], 0.2, 0, 0.22, 6, IRON);
  }
}

function paintTree(builder: MeshBuilder, [x, z]: Spot): void {
  builder.frame = new Matrix4().makeRotationY(x * 1.7).setPosition(x, 0, z);
  builder.prism([0, 0, 0], 0.2, 0.13, 2.4, 6, DARK_WOOD);
  builder.prism([0, 2, 0], 0.9, 1.9, 0.9, 7, DARK_LEAF);
  builder.prism([0, 2.9, 0], 1.9, 1.2, 1.1, 7, LEAF);
  builder.prism([0, 4, 0], 1.2, 0, 0.8, 7, lightened(LEAF, 0.12));
}

/** Column with a globe, standing for the monument to the opening of the ports. */
export function paintMonument(builder: MeshBuilder): void {
  builder.frame = at(MONUMENT[0], 0, MONUMENT[1]);
  builder.prism([0, 0, 0], 1.7, 1.6, 0.35, 8, STONE);
  builder.prism([0, 0.35, 0], 1.2, 1.1, 0.35, 8, lightened(STONE, 0.1));
  builder.box([0, 0.7, 0], [1.2, 1.5, 1.2], WHITE);
  builder.prism([0, 2.2, 0], 0.36, 0.28, 3, 8, WHITE);
  builder.prism([0, 5.2, 0], 0.2, 0.5, 0.35, 8, IRON);
  builder.prism([0, 5.55, 0], 0.5, 0.2, 0.4, 8, IRON);
}

/** Customs house on the waterfront, in bands of brick. */
export function paintCustomsHouse(builder: MeshBuilder): void {
  const [x, z] = centerOf(CUSTOMS_HOUSE);
  const [, , width, depth] = CUSTOMS_HOUSE;
  builder.frame = new Matrix4();
  builder.box([x, 0, z], [width, 9, depth], BRICK);
  builder.box([x, 9, z], [width + 0.5, 0.5, depth + 0.5], WHITE, true);
  for (let turn = 0; turn < 4; turn++) {
    const [side, out] = turn % 2 === 0 ? [width, depth / 2] : [depth, width / 2];
    builder.frame = facing([x, 0, z], turn).multiply(at(0, 0, out + 0.02));
    for (const y of [1.2, 4.4, 8.2]) {
      builder.panel([0, y, 0], side, 0.25, WHITE);
    }
    for (let i = 0; i < 4; i++) {
      const along = side * ((i + 0.5) / 4 - 0.5);
      builder.arch([along, 1.5, 0.02], 1.2, 2.6, WHITE, GLASS);
      builder.arch([along, 4.9, 0.02], 1.1, 1.7, WHITE, GLASS);
    }
  }
}

interface House {
  readonly center: Spot;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly color: number;
}

/** A block of old town houses, one step each. The plain version is for the distance. */
export function houseSteps(builder: MeshBuilder, rect: Rect, detailed: boolean): (() => void)[] {
  const plan = HOUSE_ROWS.get(rect);
  if (plan === undefined) throw new Error(`No houses planned for ${rect.join(', ')}`);
  const count = plan.heights.length;
  const width = rect[2] / count;
  return plan.heights.map((height, i) => () => {
    const house: House = {
      center: [rect[0] + width * (i + 0.5), centerOf(rect)[1]],
      width,
      height,
      depth: rect[3],
      color: HOUSES[(plan.firstColor + i * 3) % HOUSES.length],
    };
    paintHouse(builder, house);
    if (detailed) paintHouseDetails(builder, house, i === 0, i === count - 1);
  });
}

function paintHouse(builder: MeshBuilder, {center, width, height, depth, color}: House): void {
  builder.frame = new Matrix4();
  builder.box([center[0], 0, center[1]], [width, height, depth], color);
  builder.gable([center[0], height, center[1]], [width, 1.8, depth], CLAY_TILE, true);
}

function paintHouseDetails(
  builder: MeshBuilder, house: House, isFirst: boolean, isLast: boolean,
): void {
  const {center: [x, z], width, height, depth} = house;
  builder.box([x, height - 0.35, z], [width, 0.35, depth + 0.5], WHITE, true);
  const [halfDepth, halfWidth] = [depth / 2 + 0.02, width / 2 + 0.02];
  paintFacade(builder, facing([x, 0, z + halfDepth], 0), width, house);
  paintFacade(builder, facing([x, 0, z - halfDepth], 2), width, house);
  if (isLast) paintFacade(builder, facing([x + halfWidth, 0, z], 1), depth, house);
  if (isFirst) paintFacade(builder, facing([x - halfWidth, 0, z], 3), depth, house);
}

function paintFacade(
  builder: MeshBuilder, frame: Matrix4, width: number, {height, color}: House,
): void {
  builder.frame = frame;
  builder.panel([0, 0, 0], width, 0.7, darkened(color, 0.35));
  const bays = Math.max(2, Math.round(width / 2.6));
  const shutter = color >> 16 > (color & 255) ? IRON : DARK_WOOD;
  for (let bay = 0; bay < bays; bay++) {
    const x = width * ((bay + 0.5) / bays - 0.5);
    const isDoor = bay % 2 === 0;
    builder.arch(
      [x, isDoor ? 0.03 : 0.95, 0.02], 1.1, isDoor ? 2.9 : 1.9, WHITE, isDoor ? shutter : GLASS,
      0.14,
    );
    if (height > 7) {
      builder.arch([x, 4.6, 0.02], 1, 2.2, WHITE, GLASS, 0.14);
      builder.box([x, 4.45, 0.2], [1.5, 0.12, 0.4], WHITE, true);
    }
  }
}

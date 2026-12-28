/** Where a person may stand and how far a step can go. No scene objects here. */
import {
  CHUNK_INLAND, CHUNK_WATERFRONT, DECK, GANGWAY, GROUND, PONTOON, contains, solids, type Point,
  type Rect, type Spot,
} from '../layout.ts';

export const BODY_RADIUS = 0.32;
/** The invisible limits of the Godot scene are walls 0.2 m thick, centred on the edge. */
const LIMIT_HALF = 0.1;
const EDGE = BODY_RADIUS + LIMIT_HALF;
/** Longest move tested at once, thinner than any wall. */
const STEP = 0.25;

const WALLS = [...solids(CHUNK_WATERFRONT), ...solids(CHUNK_INLAND)];

function inset([x, z, width, depth]: Rect, left: number, right = left, near = left, far = near): Rect {
  return [x + left, z + near, width - left - right, depth - near - far];
}

/** Floors for the centre of a body. The gangway reaches into both of its neighbours. */
const FLOORS: readonly Rect[] = [
  inset(GROUND, EDGE),
  inset(GANGWAY, EDGE, EDGE, -EDGE - 0.1),
  inset(PONTOON, EDGE),
];
const DECK_FLOOR = inset(DECK, EDGE);

export function canStand(spot: Spot, aboard: boolean): boolean {
  if (aboard) return contains(DECK_FLOOR, spot);
  return (
    FLOORS.some((floor) => contains(floor, spot)) &&
    !WALLS.some((wall) => contains(wall, spot, BODY_RADIUS))
  );
}

/** Moves one axis at a time, so that a body slides along walls. */
export function slide(from: Spot, dx: number, dz: number, aboard: boolean): Spot {
  const pieces = Math.max(1, Math.ceil(Math.hypot(dx, dz) / STEP));
  let spot = from;
  for (let i = 0; i < pieces; i++) {
    spot = reach(spot, [dx / pieces, 0], aboard);
    spot = reach(spot, [0, dz / pieces], aboard);
  }
  return spot;
}

/** The farthest free point of a short move along one axis. */
function reach([x, z]: Spot, [dx, dz]: Spot, aboard: boolean): Spot {
  if (canStand([x + dx, z + dz], aboard)) return [x + dx, z + dz];
  let [free, blocked] = [0, 1];
  for (let i = 0; i < 8; i++) {
    const middle = (free + blocked) / 2;
    if (canStand([x + dx * middle, z + dz * middle], aboard)) free = middle;
    else blocked = middle;
  }
  return [x + dx * free, z + dz * free];
}

/** Buildings are 12 m high for the camera; stalls, lamps and trees 2 m, as in Godot. */
function wallTop([, , width, depth]: Rect): number {
  return width > 4 && depth > 4 ? 12 : 2;
}

/**
 * How far a camera can go from `origin` along `direction` (length 1) before it
 * touches a building, up to `length`.
 */
export function clearDistance(origin: Point, direction: Point, length: number, radius = 0.25): number {
  let nearest = length;
  for (const wall of WALLS) {
    const [x, z, width, depth] = wall;
    const low = [x - radius, -2 - radius, z - radius];
    const high = [x + width + radius, wallTop(wall) + radius, z + depth + radius];
    let [enter, leave] = [0, nearest];
    for (let axis = 0; axis < 3 && enter <= leave; axis++) {
      if (Math.abs(direction[axis]) < 1e-9) {
        if (origin[axis] < low[axis] || origin[axis] > high[axis]) leave = -1;
        continue;
      }
      const a = (low[axis] - origin[axis]) / direction[axis];
      const b = (high[axis] - origin[axis]) / direction[axis];
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    if (enter <= leave) nearest = enter;
  }
  return nearest;
}

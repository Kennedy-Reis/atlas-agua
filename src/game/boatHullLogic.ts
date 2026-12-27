/** Collision of a boat-shaped body against the shores. No three.js, no engine state. */
import {
  blockedFraction,
  isPointFree,
  moveWithCollisions,
  resolvePoint,
  type CircleCollider,
  type CollisionWorld,
  type Point2,
} from './collisionLogic';

/** Seen from above, the hull is a row of circles along its keel: stern, middle and bow. */
export const HULL_RADIUS = 1.5;
export const HULL_OFFSETS: readonly number[] = [-1.4, 0, 1.8];
/** Farthest hull point from the center; clear at this radius means clear at any heading. */
export const HULL_REACH = 3.3;

const BOAT_MAX_STEP = 1;
/** Colliders farther than this are ignored, so a single move must stay below NEARBY - HULL_REACH. */
const NEARBY = 14;

/** Center of the boat and its heading (three.js rotation.y convention, bow at +Z). */
export interface BoatPlacement extends Point2 {
  yaw: number;
}

/**
 * Shifts every collider back by each hull offset. A hull circle touches the
 * land exactly when the boat center touches the shifted copy, so the plain
 * circle solver can move the whole hull at a fixed heading.
 */
function hullWorld(boat: BoatPlacement, world: CollisionWorld, reach = NEARBY): CollisionWorld {
  const sin = Math.sin(boat.yaw);
  const cos = Math.cos(boat.yaw);
  const colliders: CircleCollider[] = [];
  for (const c of world.colliders) {
    const range = c.r + reach;
    if (Math.abs(c.x - boat.x) > range || Math.abs(c.z - boat.z) > range) continue;
    for (const offset of HULL_OFFSETS) {
      colliders.push({ x: c.x - sin * offset, z: c.z - cos * offset, r: c.r });
    }
  }
  return { colliders, bounds: world.bounds };
}

export function isBoatFree(boat: BoatPlacement, world: CollisionWorld): boolean {
  return isPointFree(boat, HULL_RADIUS, hullWorld(boat, world));
}

/** Nearest free water at the same heading, from anywhere; null when there is none. */
export function settleBoat(boat: BoatPlacement, world: CollisionWorld): BoatPlacement | null {
  const spot = resolvePoint(boat, HULL_RADIUS, hullWorld(boat, world, Infinity));
  return spot.settled ? { x: spot.x, z: spot.z, yaw: boat.yaw } : null;
}

/** Turns in place. The shore pushes the hull away, or stops the turn when there is no room. */
export function turnBoat(boat: BoatPlacement, angle: number, world: CollisionWorld): BoatPlacement {
  const turned = { x: boat.x, z: boat.z, yaw: boat.yaw + angle };
  const spot = resolvePoint(turned, HULL_RADIUS, hullWorld(turned, world));
  return spot.settled ? { x: spot.x, z: spot.z, yaw: turned.yaw } : boat;
}

/** Moves at a fixed heading, sliding along the shore. `blocked` is the share (0..1) lost to it. */
export function moveBoat(
  boat: BoatPlacement,
  dx: number,
  dz: number,
  world: CollisionWorld,
): BoatPlacement & { blocked: number } {
  const intended = { x: boat.x + dx, z: boat.z + dz };
  const actual = moveWithCollisions(boat, intended, HULL_RADIUS, hullWorld(boat, world), BOAT_MAX_STEP);
  return { ...actual, yaw: boat.yaw, blocked: blockedFraction(boat, intended, actual) };
}

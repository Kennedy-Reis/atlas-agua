import {
  MUNICIPALITIES,
  PIER_WIDTH,
  WORLD_BOUNDS,
  WORLD_COLLECTIBLE_PAGES,
  WORLD_FISHING_SPOTS,
  WORLD_FORAGE_SPOTS,
  WORLD_FOREST_CENTERS,
  WORLD_FOREST_CHESTS,
  WORLD_NPCS,
  WORLD_PIERS,
  WORLD_RIVER_POIS,
  WORLD_TREASURE_CRATES,
} from '../data/worldData';
import type { MunicipalityId } from '../types/game';
import type { CircleCollider, CollisionWorld, Point2, WalkZone } from './collisionLogic';
import { MUNICIPALITY_BIOMES } from './survivalLogic';

export const PLAYER_RADIUS = 0.4;
/** Below the thinnest trunk, so no frame can step over one. */
export const PLAYER_MAX_STEP = 0.2;
export const BOAT_MAX_STEP = 1;
/** Distance to the center of an uncut vine wall at which the player stops. */
export const VINE_BLOCK_RADIUS = 2.2;

/**
 * NPCs, piers, pickups and spots the player walks up to, in world coordinates. Shrines
 * and market stalls are left out: they are solid and used from their edge.
 */
const INTERACTIVE_POINTS: readonly Point2[] = [
  ...[...WORLD_NPCS, ...WORLD_COLLECTIBLE_PAGES].map(({ municipality, offset }) => {
    const [x, z] = MUNICIPALITIES[municipality].islandCenter;
    return { x: x + offset[0], z: z + offset[1] };
  }),
  ...[
    ...WORLD_FOREST_CHESTS,
    ...WORLD_FORAGE_SPOTS,
    ...WORLD_FISHING_SPOTS,
    ...WORLD_TREASURE_CRATES,
  ].map(({ pos }) => ({ x: pos[0], z: pos[1] })),
  ...Object.values(MUNICIPALITIES).map(({ pierPosition: [x, z] }) => ({ x, z })),
];

/** True when the collider would keep the player from standing on an interactive point. */
export function blocksInteractivePoint(c: CircleCollider): boolean {
  return INTERACTIVE_POINTS.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + PLAYER_RADIUS);
}

/**
 * Every scene builder passes its prop colliders through here before returning
 * them. A dropped circle leaves its prop decorative there; other circles of the
 * same prop stay solid.
 */
export function keepInteractivePointsClear(colliders: readonly CircleCollider[]): CircleCollider[] {
  return colliders.filter((c) => !blocksInteractivePoint(c));
}

/** Land and pier deck the player can walk on in a municipality. */
export function getWalkZones(id: MunicipalityId): WalkZone[] {
  const m = MUNICIPALITIES[id];
  const forest = WORLD_FOREST_CENTERS[id];
  const pier = WORLD_PIERS[id];
  return [
    { kind: 'circle', x: m.islandCenter[0], z: m.islandCenter[1], r: m.islandRadius - 0.4 },
    { kind: 'circle', x: forest[0], z: forest[1], r: MUNICIPALITY_BIOMES[id].forestRadius - 0.5 },
    {
      kind: 'rect',
      x: pier.center[0],
      z: pier.center[1],
      yaw: pier.yaw,
      halfWidth: PIER_WIDTH / 2 - PLAYER_RADIUS,
      halfLength: pier.length / 2 - PLAYER_RADIUS,
    },
  ];
}

/**
 * Shores that stop a boat. The radii already include the hull clearance, so
 * boats are resolved against this world as points (body radius 0).
 */
export function createBoatWorld(): CollisionWorld {
  const colliders: CircleCollider[] = [];
  for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
    const m = MUNICIPALITIES[id];
    const forest = WORLD_FOREST_CENTERS[id];
    colliders.push(
      { x: m.islandCenter[0], z: m.islandCenter[1], r: m.islandRadius + 3.2 },
      { x: forest[0], z: forest[1], r: MUNICIPALITY_BIOMES[id].forestRadius + 3.0 },
    );
  }
  for (const poi of WORLD_RIVER_POIS) {
    colliders.push({ x: poi.pos[0], z: poi.pos[1], r: poi.radius + 2.6 });
  }
  return { colliders, bounds: WORLD_BOUNDS };
}

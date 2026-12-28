import { MANAUS_LANDMARKS } from '../data/manausLandmarks';
import {
  getPoiDock,
  MUNICIPALITIES,
  PIER_WIDTH,
  POI_DOCK_LENGTH,
  POI_DOCK_WIDTH,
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
import {
  deckColliders,
  type CircleCollider,
  type CollisionWorld,
  type Point2,
  type WalkZone,
} from './collisionLogic';
import {
  getLandmarkBoatColliders,
  getLandmarkInteractPoint,
  getLandmarkWalkZones,
} from './landmarkLogic';
import { MUNICIPALITY_BIOMES } from './survivalLogic';

export const PLAYER_RADIUS = 0.4;
/** Below the thinnest trunk, so no frame can step over one. */
export const PLAYER_MAX_STEP = 0.2;
/** Distance to the center of an uncut vine wall at which the player stops. */
export const VINE_BLOCK_RADIUS = 2.2;

/**
 * NPCs, piers, pickups, landmark entrances and spots the player walks up to, in
 * world coordinates. Shrines and market stalls are left out: they are solid and
 * used from their edge.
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
  ...MANAUS_LANDMARKS.map(getLandmarkInteractPoint),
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
    ...(id === 'manaus' ? getLandmarkWalkZones(PLAYER_RADIUS) : []),
  ];
}

/**
 * Radius of the visible beach, relative to the nominal land radius, where the
 * sloping meshes meet water 0.2 below its mean level (a common wave trough).
 */
const ISLAND_SHORE = 1.163;
const FOREST_SHORE = 1.133;
const POI_SHORE = 1.27;
/** Room for the boulders that stick out of the beach. */
const SHORE_CLEARANCE = 0.4;

/**
 * Everything solid for a boat: beaches, piers, the floating port, river
 * communities and their docks. The radii describe the land itself; the hull
 * shape comes from boatHullLogic. `riverbanks` are the hills at the edge of the
 * map, which only their scene builder can place.
 */
export function createBoatWorld(riverbanks: readonly CircleCollider[] = []): CollisionWorld {
  const colliders: CircleCollider[] = [...riverbanks, ...getLandmarkBoatColliders()];
  for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
    const m = MUNICIPALITIES[id];
    const forest = WORLD_FOREST_CENTERS[id];
    const pier = WORLD_PIERS[id];
    colliders.push(
      {
        x: m.islandCenter[0],
        z: m.islandCenter[1],
        r: m.islandRadius * ISLAND_SHORE + SHORE_CLEARANCE,
      },
      {
        x: forest[0],
        z: forest[1],
        r: MUNICIPALITY_BIOMES[id].forestRadius * FOREST_SHORE + SHORE_CLEARANCE,
      },
      ...deckColliders(pier.center[0], pier.center[1], pier.yaw, PIER_WIDTH / 2, pier.length / 2),
    );
  }
  for (const poi of WORLD_RIVER_POIS) {
    const dock = getPoiDock(poi);
    colliders.push(
      { x: poi.pos[0], z: poi.pos[1], r: poi.radius * POI_SHORE + SHORE_CLEARANCE },
      ...deckColliders(dock.x, dock.z, dock.yaw, POI_DOCK_WIDTH / 2, POI_DOCK_LENGTH / 2),
    );
  }
  return { colliders, bounds: WORLD_BOUNDS };
}

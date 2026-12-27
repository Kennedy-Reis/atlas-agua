import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import {
  MUNICIPALITIES,
  WORLD_BLOCKED_TRAILS,
  WORLD_COLLECTIBLE_PAGES,
  WORLD_FISHING_SPOTS,
  WORLD_FORAGE_SPOTS,
  WORLD_FOREST_CHESTS,
  WORLD_MARKET_STALLS,
  WORLD_PIERS,
  WORLD_TREASURE_CRATES,
} from '../data/worldData';
import type { MunicipalityId } from '../types/game';
import { buildEnhancedAmazonProps } from './amazonEnvironment';
import { isPointFree, moveWithCollisions, type CollisionWorld, type Point2 } from './collisionLogic';
import { buildForestPeninsulasAndWildlife } from './forestExplorerAssets';
import { getMissionWaypoints } from './missionLogic';
import {
  buildMunicipalityLandmarks,
  buildRainforestInstances,
  type ProceduralTexturePack,
} from './proceduralAssets';
import { buildTradeAndFishingWorld } from './tradeWorldAssets';
import {
  createBoatWorld,
  getWalkZones,
  PLAYER_MAX_STEP,
  PLAYER_RADIUS,
  VINE_BLOCK_RADIUS,
} from './worldCollision';

const IDS = Object.keys(MUNICIPALITIES) as MunicipalityId[];

// The real scene builders run without a renderer; only the textures need stubs.
const texture = new THREE.Texture() as THREE.CanvasTexture;
const textures: ProceduralTexturePack = {
  woodPlanks: texture,
  islandGrass: texture,
  carvedStone: texture,
  thatchRoof: texture,
  dispose: () => {},
};
const scene = new THREE.Scene();
const props = [
  ...buildMunicipalityLandmarks(scene, textures).colliders,
  ...buildRainforestInstances(scene).colliders,
  ...buildEnhancedAmazonProps(scene, textures).colliders,
  ...buildForestPeninsulasAndWildlife(scene, textures).colliders,
  ...buildTradeAndFishingWorld(scene, textures).colliders,
];

/** Same world the engine builds, with every vine wall still uncut. */
function footWorld(id: MunicipalityId): CollisionWorld {
  const vines = WORLD_BLOCKED_TRAILS.map(({ pos }) => ({
    x: pos[0],
    z: pos[1],
    r: VINE_BLOCK_RADIUS - PLAYER_RADIUS,
  }));
  return { colliders: [...props, ...vines], zones: getWalkZones(id) };
}

/** Where the player appears after docking, fainting or an invalid save. */
function portSpawn(id: MunicipalityId): Point2 {
  const { islandCenter: c, pierPosition: p } = MUNICIPALITIES[id];
  const len = Math.hypot(c[0] - p[0], c[1] - p[1]);
  return { x: p[0] + ((c[0] - p[0]) / len) * 5.2, z: p[1] + ((c[1] - p[1]) / len) * 5.2 };
}

const at = (id: MunicipalityId, offset: readonly [number, number]): Point2 => ({
  x: MUNICIPALITIES[id].islandCenter[0] + offset[0],
  z: MUNICIPALITIES[id].islandCenter[1] + offset[1],
});
const point = (pos: readonly [number, number]): Point2 => ({ x: pos[0], z: pos[1] });

interface Goal extends Point2 {
  name: string;
  /** Interaction distance used by the engine. */
  range: number;
  /** The object itself is solid, so only its surroundings must be reachable. */
  solid?: boolean;
}

// NPC and shrine offsets mirror setupNpcsPickupsAndCrates in the engine.
const NPCS: Record<MunicipalityId, [number, number]> = {
  manaus: [5.5, 9.5],
  careiro: [9, -5],
  novo_airao: [8, 9],
  parintins: [-10, -2],
};
const SHRINES: Partial<Record<MunicipalityId, [number, number]>> = {
  careiro: [0, -3],
  novo_airao: [-2, -3],
  parintins: [-1, -1],
};

function goalsOf(id: MunicipalityId): Goal[] {
  const here = <T extends { municipality: MunicipalityId }>(list: readonly T[]) =>
    list.filter((item) => item.municipality === id);
  const shrine = SHRINES[id];
  return [
    { name: 'npc', ...at(id, NPCS[id]), range: 4.8 },
    { name: 'pier', ...point(MUNICIPALITIES[id].pierPosition), range: 7.5 },
    ...(shrine ? [{ name: 'shrine', ...at(id, shrine), range: 6.6, solid: true }] : []),
    ...here(WORLD_COLLECTIBLE_PAGES).map((p) => ({
      name: p.pageId,
      ...at(id, p.offset),
      range: 3.8,
    })),
    ...here(WORLD_FOREST_CHESTS).map((c) => ({ name: c.id, ...point(c.pos), range: 3.9 })),
    ...here(WORLD_FORAGE_SPOTS).map((s) => ({ name: s.id, ...point(s.pos), range: 3.6 })),
    ...here(WORLD_FISHING_SPOTS).map((s) => ({ name: s.id, ...point(s.pos), range: 4.5 })),
    ...here(WORLD_MARKET_STALLS).map((s) => ({
      name: s.id,
      ...point(s.pos),
      range: 4.8,
      solid: true,
    })),
    ...here(WORLD_BLOCKED_TRAILS).map((t) => ({
      name: t.id,
      ...point(t.pos),
      range: 4.4,
      solid: true,
    })),
  ];
}

/** Flood fill over a half-unit grid, starting where the player spawns. */
function reachablePoints(id: MunicipalityId): Point2[] {
  const world = footWorld(id);
  const start = portSpawn(id);
  const cell = 0.5;
  const seen = new Set<string>(['0,0']);
  const queue: Array<[number, number]> = [[0, 0]];
  const reached: Point2[] = [];
  while (queue.length > 0) {
    const [i, j] = queue.pop()!;
    const p = { x: start.x + i * cell, z: start.z + j * cell };
    if (!isPointFree(p, PLAYER_RADIUS, world)) continue;
    reached.push(p);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${i + di},${j + dj}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push([i + di, j + dj]);
    }
  }
  return reached;
}

test('the scene builders register the large static objects', () => {
  const hits = (x: number, z: number) => props.some((c) => Math.hypot(c.x - x, c.z - z) < c.r);
  assert.ok(hits(0, -6), 'palafita');
  assert.ok(hits(6, 7), 'port stall');
  assert.ok(hits(-9, -11), 'theater');
  assert.ok(hits(-11, 10), 'watchtower');
  assert.ok(hits(191, 59), 'extra house');
  for (const stall of WORLD_MARKET_STALLS) assert.ok(hits(...stall.pos), stall.id);
  assert.ok(props.length > 60, `expected trunks and boulders too, got ${props.length}`);
});

test('every spawn point is free', () => {
  for (const id of IDS) {
    assert.ok(isPointFree(portSpawn(id), PLAYER_RADIUS, footWorld(id)), `${id} port`);
  }
  assert.ok(isPointFree({ x: 0, z: 10 }, PLAYER_RADIUS, footWorld('manaus')), 'new game');
});

test('no prop covers an NPC, page, chest, fruit or fishing spot', () => {
  for (const id of IDS) {
    for (const goal of goalsOf(id)) {
      if (goal.solid) continue;
      const cover = props.find((c) => Math.hypot(c.x - goal.x, c.z - goal.z) < c.r);
      assert.equal(cover, undefined, `${goal.name} is inside a collider`);
    }
  }
});

test('everything interactive can be reached on foot from the port', () => {
  for (const id of IDS) {
    const reached = reachablePoints(id);
    const goals = goalsOf(id);
    for (const crate of WORLD_TREASURE_CRATES) {
      const onLand = getWalkZones(id).some(
        (zone) => zone.kind === 'circle' && Math.hypot(crate.pos[0] - zone.x, crate.pos[1] - zone.z) <= zone.r,
      );
      if (onLand) goals.push({ name: crate.id, ...point(crate.pos), range: 2.6 });
    }
    for (const goal of goals) {
      assert.ok(
        reached.some((p) => Math.hypot(p.x - goal.x, p.z - goal.z) < goal.range),
        `${goal.name} cannot be reached in ${id}`,
      );
    }
  }
});

test('the pier can be walked to its tip but not off its sides', () => {
  for (const id of IDS) {
    const { center, yaw, length } = WORLD_PIERS[id];
    const world = footWorld(id);
    const along = { x: Math.sin(yaw), z: Math.cos(yaw) };
    const { islandCenter } = MUNICIPALITIES[id];
    const outward =
      along.x * (center[0] - islandCenter[0]) + along.z * (center[1] - islandCenter[1]) > 0 ? 1 : -1;
    const reach = outward * (length / 2 - 0.6);
    const tip = { x: center[0] + along.x * reach, z: center[1] + along.z * reach };
    assert.ok(isPointFree(tip, PLAYER_RADIUS, world), `${id} tip`);
    for (const side of [-1, 1]) {
      const overboard = { x: tip.x + along.z * 6 * side, z: tip.z - along.x * 6 * side };
      const p = moveWithCollisions(tip, overboard, PLAYER_RADIUS, world, PLAYER_MAX_STEP);
      const across = (p.x - center[0]) * along.z - (p.z - center[1]) * along.x;
      assert.ok(Math.abs(across) <= 2.1, `${id} lets the player walk on water`);
    }
  }
});

test('docks, race gates and river crates stay open to the boat', () => {
  const world = createBoatWorld();
  for (const id of IDS) {
    assert.ok(isPointFree(point(MUNICIPALITIES[id].boatDockPosition), 0, world), `${id} dock`);
  }
  for (const phase of ['fase1_corrida', 'fase4_comboio'] as const) {
    for (const gate of getMissionWaypoints(phase)) {
      assert.ok(isPointFree(point(gate), 0, world), `${phase} gate ${gate}`);
    }
  }
  for (const id of ['crate_rio_negro', 'crate_encontro']) {
    const crate = WORLD_TREASURE_CRATES.find((c) => c.id === id)!;
    assert.ok(isPointFree(point(crate.pos), 0, world), id);
  }
});

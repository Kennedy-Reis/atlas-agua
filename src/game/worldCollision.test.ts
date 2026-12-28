import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import {
  getPoiDock,
  ITACOATIARA_ARRIVAL_RADIUS,
  ITACOATIARA_POI,
  MUNICIPALITIES,
  PIER_WIDTH,
  WORLD_BLOCKED_TRAILS,
  WORLD_BOUNDS,
  WORLD_COLLECTIBLE_PAGES,
  WORLD_FISHING_SPOTS,
  WORLD_FORAGE_SPOTS,
  WORLD_FOREST_CENTERS,
  WORLD_FOREST_CHESTS,
  WORLD_MARKET_STALLS,
  WORLD_PIERS,
  WORLD_RIVER_POIS,
  WORLD_TREASURE_CRATES,
} from '../data/worldData';
import type { MunicipalityId } from '../types/game';
import { buildEnhancedAmazonProps, buildRiverJourneyPois } from './amazonEnvironment';
import {
  HULL_REACH,
  isBoatFree,
  moveBoat,
  settleBoat,
  turnBoat,
  type BoatPlacement,
} from './boatHullLogic';
import { isPointFree, moveWithCollisions, type CollisionWorld, type Point2 } from './collisionLogic';
import { buildForestPeninsulasAndWildlife } from './forestExplorerAssets';
import {
  computeBoatStats,
  getMissionStart,
  getMissionTargets,
  getMissionWaypoints,
  getPursuerSetup,
} from './missionLogic';
import {
  buildIslandMesh,
  buildMunicipalityLandmarks,
  buildRainforestInstances,
  type ProceduralTexturePack,
} from './proceduralAssets';
import { buildManausLandmarks } from './manausLandmarkAssets';
import { MUNICIPALITY_BIOMES } from './survivalLogic';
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
const rainforest = buildRainforestInstances(scene);
const enhanced = buildEnhancedAmazonProps(scene, textures);
const props = [
  ...buildMunicipalityLandmarks(scene, textures).colliders,
  ...rainforest.colliders,
  ...enhanced.colliders,
  ...buildForestPeninsulasAndWildlife(scene, textures).colliders,
  ...buildTradeAndFishingWorld(scene, textures).colliders,
  ...buildManausLandmarks(scene, texture).colliders,
];
const riverPois = buildRiverJourneyPois(scene, textures);

// Every visible piece of ground, to check the boat against what the player sees.
const ground: THREE.Object3D[] = scene.children.filter((o) =>
  /^(forest_(ground|rim|neck)_|river_poi_land$|riverbanks$)/.test(o.name),
);
for (const id of IDS) {
  const island = buildIslandMesh(id, textures);
  scene.add(island);
  ground.push(island);
}
scene.updateMatrixWorld(true);
const raycaster = new THREE.Raycaster();
const DOWN = new THREE.Vector3(0, -1, 0);

/** Height of the ground seen from above, or -Infinity over open water. */
function groundAt({ x, z }: Point2): number {
  raycaster.set(new THREE.Vector3(x, 60, z), DOWN);
  return raycaster.intersectObjects(ground, true)[0]?.point.y ?? -Infinity;
}

const boatWorld = createBoatWorld(rainforest.riverbanks);

/** Points along the visible hull (side, forward), from buildAmazonBoatModel. */
const HULL_OUTLINE: ReadonlyArray<[number, number]> = [
  [0, 3.2],
  [1.05, 1.4],
  [-1.05, 1.4],
  [1.45, -0.5],
  [-1.45, -0.5],
  [1.45, -2.6],
  [-1.45, -2.6],
  [0, -2.85],
];

function hullOutline(boat: BoatPlacement): Point2[] {
  const sin = Math.sin(boat.yaw);
  const cos = Math.cos(boat.yaw);
  return HULL_OUTLINE.map(([side, forward]) => ({
    x: boat.x + side * cos + forward * sin,
    z: boat.z - side * sin + forward * cos,
  }));
}

function dockPlacement(id: MunicipalityId): BoatPlacement {
  const { boatDockPosition: dock, boatDockHeading: yaw } = MUNICIPALITIES[id];
  return { x: dock[0], z: dock[1], yaw };
}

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

test('the boat colliders cover every visible piece of ground', () => {
  // Islands, forests, river points and the hills at the edge of the map.
  assert.equal(ground.length, IDS.length * 4 + 2);
  const samples: Point2[] = [];
  for (let x: number = WORLD_BOUNDS.minX; x <= WORLD_BOUNDS.maxX; x += 3) {
    for (let z: number = WORLD_BOUNDS.minZ; z <= WORLD_BOUNDS.maxZ; z += 3) samples.push({ x, z });
  }
  for (const { x, z, r } of landmasses()) {
    for (let a = 0; a < Math.PI * 2; a += 0.05) {
      for (let k = 1; k < 1.35; k += 0.02) {
        samples.push({ x: x + Math.cos(a) * r * k, z: z + Math.sin(a) * r * k });
      }
    }
  }
  for (const p of samples) {
    if (!isPointFree(p, 0, boatWorld)) continue;
    assert.ok(groundAt(p) < 0, `uncovered ground at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
});

/** Nominal circles of every island, forest and river point. */
function landmasses(): Array<Point2 & { name: string; r: number }> {
  return [
    ...IDS.flatMap((id) => [
      { name: id, ...point(MUNICIPALITIES[id].islandCenter), r: MUNICIPALITIES[id].islandRadius },
      {
        name: `${id} forest`,
        ...point(WORLD_FOREST_CENTERS[id]),
        r: MUNICIPALITY_BIOMES[id].forestRadius,
      },
    ]),
    ...WORLD_RIVER_POIS.map((poi) => ({ name: poi.id, ...point(poi.pos), r: poi.radius })),
  ];
}

test('no part of the hull gets over land, whatever the approach', () => {
  for (const land of landmasses()) {
    let closest = Infinity;
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const start = land.r + 20;
      let boat: BoatPlacement = {
        x: land.x + Math.sin(angle) * start,
        z: land.z + Math.cos(angle) * start,
        yaw: angle + Math.PI, // straight at the land
      };
      if (!isBoatFree(boat, boatWorld)) continue; // other land on this side
      for (let step = 0; step < 100; step++) {
        boat = turnBoat(boat, Math.sin(step * 0.3) * 0.08, boatWorld);
        boat = moveBoat(boat, Math.sin(boat.yaw) * 0.5, Math.cos(boat.yaw) * 0.5, boatWorld);
        closest = Math.min(closest, Math.hypot(boat.x - land.x, boat.z - land.z));
        if (step % 10 !== 9) continue;
        for (const p of hullOutline(boat)) {
          assert.ok(groundAt(p) < 0, `${land.name}: hull over land from direction ${i}`);
        }
      }
    }
    assert.ok(closest < land.r * 1.27 + 5, `${land.name}: stopped too far out (${closest})`);
  }
});

test('the boat slides around a shore instead of sticking to it', () => {
  const { pos } = WORLD_RIVER_POIS.find((poi) => poi.id === 'poi_itacoatiara')!;
  let boat: BoatPlacement = { x: pos[0] + 28, z: pos[1] + 10, yaw: -Math.PI / 2 };
  assert.ok(isBoatFree(boat, boatWorld));
  for (let i = 0; i < 200; i++) boat = moveBoat(boat, -0.5, 0, boatWorld);
  assert.ok(boat.x < pos[0] - 20, `stuck at ${boat.x}`);
});

test('the docked boat is clear of the pier, can turn around and can leave', () => {
  for (const id of IDS) {
    const { center, yaw, length } = WORLD_PIERS[id];
    /** Inside the deck, minus the rounding of the hull and deck corners. */
    const overDeck = (p: Point2) => {
      const dx = p.x - center[0];
      const dz = p.z - center[1];
      const across = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const along = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      return Math.abs(across) < PIER_WIDTH / 2 - 0.7 && Math.abs(along) < length / 2 - 0.7;
    };
    const dock = dockPlacement(id);
    const ahead = { x: Math.sin(dock.yaw), z: Math.cos(dock.yaw) };
    assert.ok(isBoatFree(dock, boatWorld), `${id} dock`);
    assert.ok(hullOutline(dock).every((p) => groundAt(p) < 0), `${id} dock over land`);

    let leaving: BoatPlacement = dock;
    for (let i = 0; i < 36; i++) {
      const moved = moveBoat(leaving, ahead.x * 0.5, ahead.z * 0.5, boatWorld);
      assert.ok(moved.blocked < 1e-6, `${id}: the way out is blocked`);
      leaving = moved;
    }

    let astern: BoatPlacement = dock;
    for (let i = 0; i < 40; i++) {
      astern = moveBoat(astern, -ahead.x * 0.5, -ahead.z * 0.5, boatWorld);
      assert.ok(!hullOutline(astern).some(overDeck), `${id}: the boat crosses the pier`);
    }

    let turning: BoatPlacement = dock;
    for (let i = 0; i < 126; i++) {
      turning = turnBoat(turning, 0.05, boatWorld);
      assert.ok(isBoatFree(turning, boatWorld), `${id}: turning leaves the hull on the shore`);
    }
    assert.ok(Math.abs(turning.yaw - dock.yaw - 6.3) < 1e-6, `${id}: no room to turn`);
  }
});

test('saved positions on a shore or pier are moved to free water', () => {
  const saved: BoatPlacement[] = [
    { x: 0, z: 24.2, yaw: Math.PI }, // on top of the Manaus pier, bow inland
    { x: 0, z: 26.5, yaw: 0 },
    { x: -169, z: 119, yaw: -2.35 },
    { x: -135, z: -166, yaw: -0.78 },
    { x: 172, z: 45, yaw: 1.45 },
  ];
  for (const boat of saved) {
    const spot = settleBoat(boat, boatWorld);
    assert.ok(spot, `no free water near ${boat.x}, ${boat.z}`);
    assert.ok(isBoatFree(spot, boatWorld));
    assert.ok(Math.hypot(spot.x - boat.x, spot.z - boat.z) < 8);
  }
});

test('docks, gates, targets and river crates can be reached by boat', () => {
  // Flood fill with room for any heading, starting off the Manaus pier.
  const cell = 2;
  const start = { x: 0, z: 36 };
  const seen = new Set<string>(['0,0']);
  const queue: Array<[number, number]> = [[0, 0]];
  const reached: Point2[] = [];
  while (queue.length > 0) {
    const [i, j] = queue.pop()!;
    const p = { x: start.x + i * cell, z: start.z + j * cell };
    if (!isPointFree(p, HULL_REACH, boatWorld)) continue;
    reached.push(p);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${i + di},${j + dj}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push([i + di, j + dj]);
    }
  }
  // Interaction distances used by the engine; targets use the weakest sonar.
  const goals: Array<Point2 & { name: string; range: number }> = [
    ...IDS.map((id) => ({
      name: `${id} dock`,
      ...point(MUNICIPALITIES[id].boatDockPosition),
      range: 8,
    })),
    ...(['fase1_corrida', 'fase4_comboio', 'itacoatiara_chase'] as const).flatMap((phase) =>
      getMissionWaypoints(phase).map((gate) => ({
        name: `${phase} gate ${gate}`,
        ...point(gate),
        range: 7.8,
      })),
    ),
    ...(['fase2_interceptar', 'fase3_bloqueio', 'fase5_megadraga'] as const).flatMap((phase) =>
      getMissionTargets(phase).map(({ id, x, z }) => ({ name: id, x, z, range: 14.5 })),
    ),
    ...WORLD_TREASURE_CRATES.filter(({ id }) =>
      ['crate_rio_negro', 'crate_encontro'].includes(id),
    ).map((crate) => ({ name: crate.id, ...point(crate.pos), range: 4.8 })),
    // Well inside the arrival radius, so that sailing up to the beacon always opens the chapter.
    {
      name: 'Itacoatiara',
      ...point(ITACOATIARA_POI.pos),
      range: ITACOATIARA_ARRIVAL_RADIUS - 5,
    },
  ];
  for (const goal of goals) {
    assert.ok(
      reached.some((p) => Math.hypot(p.x - goal.x, p.z - goal.z) < goal.range),
      `${goal.name} cannot be reached by boat`,
    );
  }
});

test('the Itacoatiara lighthouse stands on the islet and only shines once lit', () => {
  const [x, z] = ITACOATIARA_POI.pos;
  const tower = scene.getObjectByName('lighthouse_itacoatiara')!;
  assert.deepEqual([tower.position.x, tower.position.z], [x, z]);
  assert.ok(Math.abs(tower.position.y - groundAt({ x, z })) < 0.5, 'the tower touches the ground');
  const dock = getPoiDock(ITACOATIARA_POI);
  assert.ok(Math.hypot(dock.x - x, dock.z - z) < ITACOATIARA_ARRIVAL_RADIUS, 'beacon in range');

  const beams = tower.getObjectByName('lighthouseBeams')!;
  assert.equal(beams.visible, false, 'dark at first');
  riverPois.itacoatiaraLighthouse.setLit(true);
  assert.equal(beams.visible, true);
  riverPois.itacoatiaraLighthouse.setLit(false);
  assert.equal(beams.visible, false, 'dark again in another story');
});

test('the story chase starts on open water, with the pursuers out of ramming range', () => {
  const start = getMissionStart('itacoatiara_chase')!;
  assert.ok(isPointFree(start, HULL_REACH, boatWorld), 'player start');
  for (const [x, z] of getPursuerSetup('itacoatiara_chase')!.starts) {
    assert.ok(isPointFree({ x, z }, HULL_REACH, boatWorld), `pursuer at ${x}, ${z}`);
    assert.ok(Math.hypot(x - start.x, z - start.z) > 20, `pursuer at ${x}, ${z} is too close`);
  }
});

test('the basic boat, fully loaded and without turbo, can finish the story chase in time', (t) => {
  // Same steering and acceleration as updateBoatMovement; the pursuers are not simulated.
  const dt = 1 / 30;
  const { maxSpeed } = computeBoatStats({ engineLevel: 1, hullLevel: 1, sonarLevel: 1 }, 1);
  let boat: BoatPlacement = getMissionStart('itacoatiara_chase')!;
  let speed = 0;
  let elapsed = 0;
  for (const [x, z] of getMissionWaypoints('itacoatiara_chase')) {
    while (Math.hypot(boat.x - x, boat.z - z) >= 7.8) {
      const bearing = Math.atan2(x - boat.x, z - boat.z) - boat.yaw;
      const error = Math.atan2(Math.sin(bearing), Math.cos(bearing));
      const throttle = Math.abs(error) > 0.6 ? 0.4 : 1;
      speed = THREE.MathUtils.damp(speed, maxSpeed * throttle, 3.2, dt);
      boat = turnBoat(boat, Math.max(-1.75 * dt, Math.min(1.75 * dt, error)), boatWorld);
      const step = speed * dt;
      boat = moveBoat(boat, Math.sin(boat.yaw) * step, Math.cos(boat.yaw) * step, boatWorld);
      for (const { pos, radius } of enhanced.whirlpools) {
        assert.ok(Math.hypot(boat.x - pos.x, boat.z - pos.z) > radius + 3.2, 'whirlpool on the route');
      }
      elapsed += dt;
      assert.ok(elapsed < 60, `out of time before gate ${x}, ${z}`);
    }
  }
  t.diagnostic(`perfect steering finishes in ${elapsed.toFixed(1)}s`);
  assert.ok(elapsed < 40, `too tight for a child: ${elapsed.toFixed(1)}s with perfect steering`);
});

test('ambient river traffic never crosses land', () => {
  enhanced.friendlyBoats.forEach((fb, route) => {
    for (let i = 0; i < 360; i++) {
      const a = (i / 180) * Math.PI;
      const boat = {
        x: fb.orbitCenter[0] + Math.cos(a) * fb.orbitRadiusX,
        z: fb.orbitCenter[1] + Math.sin(a) * fb.orbitRadiusZ,
      };
      assert.ok(isPointFree(boat, 4, boatWorld), `route ${route} hits land at ${boat.x}, ${boat.z}`);
    }
  });
});

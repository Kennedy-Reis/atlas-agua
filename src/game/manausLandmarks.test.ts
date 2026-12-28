import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { MANAUS_LANDMARKS } from '../data/manausLandmarks';
import {
  MUNICIPALITIES,
  WORLD_BLOCKED_TRAILS,
  WORLD_COLLECTIBLE_PAGES,
  WORLD_FISHING_SPOTS,
  WORLD_FORAGE_SPOTS,
  WORLD_FOREST_CHESTS,
  WORLD_MARKET_STALLS,
  WORLD_NPCS,
} from '../data/worldData';
import { buildEnhancedAmazonProps } from './amazonEnvironment';
import { isBoatFree, settleBoat } from './boatHullLogic';
import { isPointFree, type CollisionWorld, type Point2 } from './collisionLogic';
import { buildForestPeninsulasAndWildlife } from './forestExplorerAssets';
import {
  findLandmarkInReach,
  getLandmark,
  getLandmarkColliders,
  getLandmarkInteractPoint,
  landmarkToWorld,
} from './landmarkLogic';
import { buildManausLandmarks } from './manausLandmarkAssets';
import {
  buildMunicipalityLandmarks,
  buildRainforestInstances,
  type ProceduralTexturePack,
} from './proceduralAssets';
import { buildTradeAndFishingWorld } from './tradeWorldAssets';
import {
  createBoatWorld,
  getWalkZones,
  PLAYER_RADIUS,
  VINE_BLOCK_RADIUS,
} from './worldCollision';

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
const otherProps = [
  ...buildMunicipalityLandmarks(scene, textures).colliders,
  ...buildRainforestInstances(scene).colliders,
  ...buildEnhancedAmazonProps(scene, textures).colliders,
  ...buildForestPeninsulasAndWildlife(scene, textures).colliders,
  ...buildTradeAndFishingWorld(scene, textures).colliders,
];
const landmarks = buildManausLandmarks(scene, texture);
scene.updateMatrixWorld(true);

const world: CollisionWorld = {
  colliders: [
    ...otherProps,
    ...landmarks.colliders,
    ...WORLD_BLOCKED_TRAILS.map(({ pos: [x, z] }) => ({ x, z, r: VINE_BLOCK_RADIUS - PLAYER_RADIUS })),
  ],
  zones: getWalkZones('manaus'),
};

/** Points the player can walk to from the new game position. */
const reached: Point2[] = [];
{
  const cell = 0.4;
  const seen = new Set<string>(['0,0']);
  const queue: Array<[number, number]> = [[0, 0]];
  while (queue.length > 0) {
    const [i, j] = queue.pop()!;
    const p = { x: i * cell, z: 10 + j * cell };
    if (!isPointFree(p, PLAYER_RADIUS, world)) continue;
    reached.push(p);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${i + di},${j + dj}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push([i + di, j + dj]);
    }
  }
}

/** Ranges of evaluateInteractable in the engine; all of these win over a landmark. */
const [ix, iz] = MUNICIPALITIES.manaus.islandCenter;
const otherPrompts: Array<Point2 & { range: number }> = [
  { x: MUNICIPALITIES.manaus.pierPosition[0], z: MUNICIPALITIES.manaus.pierPosition[1], range: 7.5 },
  ...WORLD_NPCS.map((n) => ({ ...n, range: 4.8 })),
  ...WORLD_COLLECTIBLE_PAGES.map((p) => ({ ...p, range: 3.8 })),
].flatMap((o) =>
  'offset' in o
    ? o.municipality === 'manaus'
      ? [{ x: ix + o.offset[0], z: iz + o.offset[1], range: o.range }]
      : []
    : [o],
);
for (const [list, range] of [
  [WORLD_FOREST_CHESTS, 3.9],
  [WORLD_MARKET_STALLS, 4.8],
  [WORLD_FISHING_SPOTS, 4.5],
  [WORLD_FORAGE_SPOTS, 3.6],
  [WORLD_BLOCKED_TRAILS, 4.4],
] as const) {
  for (const { municipality, pos } of list) {
    if (municipality === 'manaus') otherPrompts.push({ x: pos[0], z: pos[1], range });
  }
}

test('Manaus has its five landmarks, each with a name, a sign and one short idea', () => {
  assert.deepEqual(
    MANAUS_LANDMARKS.map((l) => l.id).sort(),
    ['feira_manaus_moderna', 'igarape', 'mercado_adolpho_lisboa', 'porto_flutuante', 'teatro_amazonas'],
  );
  for (const { id, name, signLines, info } of MANAUS_LANDMARKS) {
    assert.equal(signLines.join(' ').toLowerCase(), name.toLowerCase(), id);
    assert.ok(info.length <= 180, `${id}: ${info.length} characters`);
  }
});

test('every landmark can be visited on foot, even before the pickups around it are taken', () => {
  for (const landmark of MANAUS_LANDMARKS) {
    const free = reached.some(
      (p) =>
        findLandmarkInReach(p)?.id === landmark.id &&
        otherPrompts.every((o) => Math.hypot(p.x - o.x, p.z - o.z) >= o.range),
    );
    assert.ok(free, landmark.id);
  }
});

test('landmarks are only offered nearby', () => {
  assert.equal(findLandmarkInReach({ x: 0, z: 10 }), null, 'new game position');
  for (const landmark of MANAUS_LANDMARKS) {
    assert.equal(findLandmarkInReach(getLandmarkInteractPoint(landmark))?.id, landmark.id);
  }
});

test('every landmark is solid and no collider was dropped to clear an interactive point', () => {
  assert.equal(landmarks.colliders.length, MANAUS_LANDMARKS.flatMap(getLandmarkColliders).length);
  for (const landmark of MANAUS_LANDMARKS) {
    for (const rect of landmark.solids) {
      const center = landmarkToWorld(landmark, rect.x, rect.z);
      assert.ok(!isPointFree(center, PLAYER_RADIUS, world), landmark.id);
    }
  }
});

test('landmarks do not overlap other solid props or each other', () => {
  MANAUS_LANDMARKS.forEach((landmark, i) => {
    const others = [
      ...otherProps,
      ...MANAUS_LANDMARKS.filter((_, j) => j !== i).flatMap(getLandmarkColliders),
    ];
    for (const c of getLandmarkColliders(landmark)) {
      const hit = others.find((o) => Math.hypot(o.x - c.x, o.z - c.z) < o.r + c.r);
      assert.equal(hit, undefined, `${landmark.id} overlaps ${JSON.stringify(hit)}`);
    }
  });
});

test('the floating port is walkable to its far end and stops the boat', () => {
  const port = getLandmark('porto_flutuante');
  const end = landmarkToWorld(port, 4.5, 1);
  assert.ok(reached.some((p) => Math.hypot(p.x - end.x, p.z - end.z) < 0.6), 'far end');
  const boatWorld = createBoatWorld();
  for (const rect of [...port.decks, ...port.moorings]) {
    const on = { ...landmarkToWorld(port, rect.x, rect.z), yaw: 0 };
    assert.ok(!isBoatFree(on, boatWorld), 'the boat goes through the port');
    // Saves made on this stretch of water before the port existed.
    const spot = settleBoat(on, boatWorld);
    assert.ok(spot && isBoatFree(spot, boatWorld), 'saved boat has nowhere to go');
  }
});

test('landmarks stay cheap: one draw call each plus the signs, two materials', (t) => {
  const meshes: THREE.Mesh[] = [];
  landmarks.group.traverse((o) => {
    if (o instanceof THREE.Mesh) meshes.push(o);
  });
  assert.equal(meshes.length, MANAUS_LANDMARKS.length + 1);
  assert.equal(new Set(meshes.map((m) => m.material)).size, 2);
  let total = 0;
  for (const { name, geometry } of meshes) {
    const position = geometry.getAttribute('position');
    assert.ok(position.array.every(Number.isFinite), name);
    const triangles = geometry.getIndex()!.count / 3;
    t.diagnostic(`${name}: ${triangles} triangles`);
    total += triangles;
  }
  t.diagnostic(`total: ${total} triangles`);
  assert.ok(total < 10000, `${total} triangles`);
});

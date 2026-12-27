import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyContactDrag,
  blockedFraction,
  boxColliders,
  isPointFree,
  moveWithCollisions,
  resolvePoint,
  type CollisionWorld,
  type Point2,
} from './collisionLogic';

const near = (actual: number, expected: number, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);

test('a body inside a collider is pushed out to its edge', () => {
  const world: CollisionWorld = { colliders: [{ x: 10, z: 5, r: 2 }] };
  const res = resolvePoint({ x: 11, z: 5 }, 0.5, world);
  assert.equal(res.settled, true);
  near(res.x, 12.5);
  near(res.z, 5);
});

test('a body exactly at the center still gets out', () => {
  const world: CollisionWorld = { colliders: [{ x: 0, z: 0, r: 2 }] };
  const res = resolvePoint({ x: 0, z: 0 }, 0.5, world);
  near(Math.hypot(res.x, res.z), 2.5);
});

test('a free body and a body resting on an edge are left alone', () => {
  const world: CollisionWorld = { colliders: [{ x: 0, z: 0, r: 2 }] };
  assert.equal(isPointFree({ x: 3, z: 0 }, 0.5, world), true);
  const edge = resolvePoint({ x: 1, z: 1 }, 0.5, world);
  assert.equal(isPointFree(edge, 0.5, world), true);
});

test('sliding keeps the tangential movement and drops only the inward part', () => {
  const world: CollisionWorld = { colliders: [{ x: 0, z: 0, r: 100 }] };
  const from = { x: 100.5, z: 0 };
  const to = { x: 100.4, z: 0.1 };
  const res = moveWithCollisions(from, to, 0.5, world, 0.2);
  near(res.z, 0.1, 1e-3);
  near(Math.hypot(res.x, res.z), 100.5, 1e-6);
});

test('walking into a trunk off-center slides around it', () => {
  const world: CollisionWorld = { colliders: [{ x: 0, z: 0, r: 0.5 }] };
  let p: Point2 = { x: 0.2, z: -3 };
  for (let i = 0; i < 90; i++) {
    p = moveWithCollisions(p, { x: p.x, z: p.z + 9.4 / 60 }, 0.4, world, 0.2);
    assert.ok(Math.hypot(p.x, p.z) >= 0.9 - 1e-5);
  }
  assert.ok(p.z > 1, `should have passed the trunk, stopped at z=${p.z}`);
});

test('no tunneling at the fastest walk and boat speeds with the longest frame', () => {
  const longestFrame = 0.05;
  const cases = [
    { speed: 13.4 * 1.18, body: 0.4, obstacle: 0.4, maxStep: 0.2 },
    { speed: 65, body: 0, obstacle: 8.6, maxStep: 1 },
  ];
  for (const { speed, body, obstacle, maxStep } of cases) {
    const world: CollisionWorld = { colliders: [{ x: 0, z: 0, r: obstacle }] };
    const min = body + obstacle;
    for (let phase = 0; phase < 10; phase++) {
      let p: Point2 = { x: 0, z: -min - 2 - phase * 0.1 };
      for (let i = 0; i < 100; i++) {
        p = moveWithCollisions(p, { x: 0, z: p.z + speed * longestFrame }, body, world, maxStep);
        assert.ok(p.z <= -min + 1e-5, `crossed the obstacle at speed ${speed}`);
      }
    }
  }
});

test('one oversized step cannot jump over an obstacle', () => {
  const world: CollisionWorld = { colliders: [{ x: 0, z: 0, r: 0.4 }] };
  const res = moveWithCollisions({ x: 0, z: -5 }, { x: 0, z: 5 }, 0.4, world, 0.2);
  assert.ok(res.z <= -0.8 + 1e-5);
});

test('a gap narrower than the body stops it instead of shaking or leaking through', () => {
  const world: CollisionWorld = {
    colliders: [
      { x: -1, z: 0, r: 0.9 },
      { x: 1, z: 0, r: 0.9 },
    ],
  };
  let p: Point2 = { x: 0, z: -4 };
  for (let i = 0; i < 120; i++) p = moveWithCollisions(p, { x: p.x, z: p.z + 0.15 }, 0.4, world, 0.2);
  assert.ok(p.z < 0);
  assert.equal(isPointFree(p, 0.4, world), true);
});

test('box colliders cover the box without leaving a gap a body could enter', () => {
  const world: CollisionWorld = { colliders: boxColliders(0, 0, 1.7, 0.75) };
  // Beyond this span the rounded ends let a body slide past, as intended.
  for (let x = -0.9; x <= 0.9; x += 0.05) {
    const res = moveWithCollisions({ x, z: -3 }, { x, z: 0 }, 0.4, world, 0.2);
    assert.ok(res.z < -0.9, `entered the box at x=${x.toFixed(2)}`);
  }
  const extent = Math.max(...world.colliders.map((c) => c.x + c.r));
  near(extent, 1.7);
});

test('leaving a zone slides along the margin instead of rejecting the step', () => {
  const world: CollisionWorld = { colliders: [], zones: [{ kind: 'circle', x: 0, z: 0, r: 20 }] };
  let p: Point2 = { x: 20, z: 0 };
  for (let i = 0; i < 60; i++) p = moveWithCollisions(p, { x: p.x + 0.1, z: p.z + 0.1 }, 0.4, world, 0.2);
  assert.ok(p.z > 4, 'tangential movement must survive');
  near(Math.hypot(p.x, p.z), 20, 1e-6);
});

test('zones form a union, including a rotated deck', () => {
  const yaw = Math.PI / 2; // the deck length points along +x
  const world: CollisionWorld = {
    colliders: [],
    zones: [
      { kind: 'circle', x: 0, z: 0, r: 5 },
      { kind: 'rect', x: 7, z: 0, yaw, halfWidth: 1, halfLength: 4 },
    ],
  };
  assert.equal(isPointFree({ x: 10, z: 0.5 }, 0.4, world), true);
  const side = resolvePoint({ x: 10, z: 3 }, 0.4, world);
  near(side.x, 10);
  near(side.z, 1);
});

test('world bounds stop one axis and keep the other', () => {
  const world: CollisionWorld = {
    colliders: [],
    bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
  };
  const res = moveWithCollisions({ x: 9.9, z: 0 }, { x: 11.9, z: 2 }, 0, world, 1);
  near(res.x, 10);
  near(res.z, 2);
});

test('blocked fraction tells head-on from grazing contact', () => {
  const from = { x: 0, z: 0 };
  const intended = { x: 0, z: 2 };
  near(blockedFraction(from, intended, { x: 0, z: 2 }), 0);
  near(blockedFraction(from, intended, { x: 0, z: 0 }), 1);
  near(blockedFraction(from, intended, { x: 0.5, z: 1.5 }), 0.25);
  assert.equal(blockedFraction(from, from, from), 0);
});

test('contact drag is the same at 30 and 120 fps and never flips the speed', () => {
  let slow = 25;
  let fast = 25;
  for (let i = 0; i < 15; i++) slow = applyContactDrag(slow, 0.6, 1 / 30);
  for (let i = 0; i < 60; i++) fast = applyContactDrag(fast, 0.6, 1 / 120);
  near(slow, fast, 1e-9);
  assert.ok(slow > 0 && slow < 25);
  assert.equal(applyContactDrag(25, 0, 1 / 60), 25);
});

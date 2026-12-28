import assert from 'node:assert/strict';
import test from 'node:test';
import {Walker, openNodes, route} from '../src/actors/walker.ts';
import {canStand, clearDistance, slide} from '../src/actors/walking.ts';
import {
  CHUNK_INLAND, CHUNK_WATERFRONT, DECK, DECK_SPOT, PIER_SPOT, SPAWN, STREETS, WAYPOINTS, chunkAt,
  contains, solids, type Spot,
} from '../src/layout.ts';

function walk(from: Spot, direction: Spot, metres: number, aboard = false): Spot {
  let spot = from;
  for (let i = 0; i < metres * 10; i++) {
    spot = slide(spot, direction[0] / 10, direction[1] / 10, aboard);
  }
  return spot;
}

// The stops are the ones measured by godot/tests/smoke_test.gd.
const STOPS_IN_GODOT: readonly [name: string, from: Spot, direction: Spot, stop: Spot][] = [
  ['market', [-25, 32], [0, -1], [-25, 26.32]],
  ['river', [-20, 36], [0, 1], [-20, 39.58]],
  ['pier edge', [20, 54], [0, 1], [20, 56.58]],
  ['gangway side', [27, 45], [1, 0], [28.28, 45]],
  ['west limit', [-44, 34], [-1, 0], [-47.58, 34]],
  ['stall', [8, 19.5], [0, -1], [8, 16.92]],
];
for (const [name, from, direction, stop] of STOPS_IN_GODOT) {
  test(`${name} stops the player where Godot does`, () => {
    const reached = walk(from, direction, 8);
    assert.ok(Math.hypot(reached[0] - stop[0], reached[1] - stop[1]) < 0.02, String(reached));
  });
}

test('the player slides along a wall', () => {
  const reached = walk([-25, 27], [1, -1], 3);
  assert.ok(reached[0] > -22.1 && reached[1] > 26.3, String(reached));
});

test('the gangway leads to the pier, and the water is out of reach', () => {
  const reached = walk([27, 36], [0, 1], 18);
  assert.ok(reached[1] > 52, String(reached));
  assert.equal(canStand([20, 45], false), false);
  assert.equal(canStand([29, 60], false), false);
});

test('nobody leaves the deck on foot', () => {
  const start: Spot = [DECK_SPOT[0], DECK_SPOT[2]];
  assert.ok(canStand(start, true));
  assert.ok(canStand([PIER_SPOT[0], PIER_SPOT[2]], false));
  for (const direction of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    assert.ok(contains(DECK, walk(start, direction, 25, true)));
  }
});

test('the camera stops before a building and is free above the open quay', () => {
  assert.equal(clearDistance([SPAWN[0], 1.55, SPAWN[2]], [0, 0, 1], 6.2), 6.2);
  const towardMarket = clearDistance([-25, 1.55, 29], [0, 0, -1], 6.2);
  assert.ok(Math.abs(towardMarket - 2.75) < 0.001, String(towardMarket));
});

test('no street crosses a wall', () => {
  const walls = [...solids(CHUNK_WATERFRONT), ...solids(CHUNK_INLAND)];
  for (const [a, b] of STREETS) {
    for (let i = 0; i <= 100; i++) {
      const spot: Spot = [0, 1].map(
        (axis) => WAYPOINTS[a][axis] + ((WAYPOINTS[b][axis] - WAYPOINTS[a][axis]) * i) / 100,
      ) as unknown as Spot;
      assert.ok(!walls.some((wall) => contains(wall, spot, 0.3)), `street ${a}-${b}`);
    }
  }
});

test('routes stay inside the open chunks', () => {
  const inland = openNodes([CHUNK_INLAND]);
  assert.deepEqual(route(0, inland[0], [CHUNK_WATERFRONT]), []);
  assert.ok(route(0, inland[0], [CHUNK_WATERFRONT, CHUNK_INLAND]).length > 2);
});

test('ten people walk for five minutes without entering a wall or a closed chunk', () => {
  const open = [CHUNK_WATERFRONT];
  const walls = solids(CHUNK_WATERFRONT);
  const nodes = openNodes(open);
  const people = Array.from({length: 10}, (_, i) => new Walker(100 + i, nodes[i], open));
  const walked = people.map(() => 0);
  for (let i = 0; i < 300 * 30; i++) {
    const places = people.map((person) => person.position);
    people.forEach((person, n) => {
      const before = person.position;
      person.step(1 / 30, places);
      walked[n] += Math.hypot(person.position[0] - before[0], person.position[1] - before[1]);
      assert.ok(!walls.some((wall) => contains(wall, person.position)), `person ${n}`);
      assert.equal(chunkAt(person.position[1]), CHUNK_WATERFRONT);
    });
  }
  assert.ok(Math.min(...walked) > 60, String(walked));
});

test('a person on ground that closed asks for a new place', () => {
  const both = [CHUNK_WATERFRONT, CHUNK_INLAND];
  const person = new Walker(1, openNodes([CHUNK_INLAND])[0], both);
  assert.equal(person.setOpenChunks([CHUNK_WATERFRONT]), false);
  assert.equal(person.setOpenChunks([CHUNK_INLAND]), true);
});

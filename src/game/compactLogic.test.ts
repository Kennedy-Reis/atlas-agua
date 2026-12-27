import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMPACT_MAX_SMALL_SIDE_PX, isCompactViewport } from './compactLogic';

const PHONES: Array<[number, number]> = [
  [360, 640],
  [390, 664],
  [390, 844],
];

test('phones are compact in portrait and stay compact after rotation', () => {
  for (const [width, height] of PHONES) {
    for (const coarsePointer of [true, false]) {
      assert.equal(isCompactViewport({ coarsePointer, width, height }), true);
      assert.equal(isCompactViewport({ coarsePointer, width: height, height: width }), true);
    }
  }
});

test('a desktop viewport with a fine pointer is not compact', () => {
  assert.equal(isCompactViewport({ coarsePointer: false, width: 1280, height: 800 }), false);
});

test('a coarse pointer is compact at any size', () => {
  assert.equal(isCompactViewport({ coarsePointer: true, width: 1366, height: 1024 }), true);
});

test('the limit applies to the smaller side and is exclusive', () => {
  const limit = COMPACT_MAX_SMALL_SIDE_PX;
  assert.equal(isCompactViewport({ coarsePointer: false, width: 1280, height: limit - 1 }), true);
  assert.equal(isCompactViewport({ coarsePointer: false, width: limit - 1, height: 1280 }), true);
  assert.equal(isCompactViewport({ coarsePointer: false, width: limit, height: limit }), false);
});

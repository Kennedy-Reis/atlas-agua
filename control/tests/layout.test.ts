import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as layout from '../src/layout.ts';

const source = fs.readFileSync(
  new URL('../../godot/src/rules/world_layout.gd', import.meta.url), 'utf8',
);

/** Godot constants as plain values: vectors and rectangles become lists of numbers. */
function readConstants(): Map<string, unknown> {
  const values = new Map<string, unknown>();
  for (const [, name, text] of source.matchAll(/^const (\w+): [^=]+= ((?:.|\n[\t\]])+)/gm)) {
    const code = text
      .replace(/\b(?:Rect2|Vector2i?|Vector3)\(([^)]*)\)/g, '[$1]')
      .replace(/\bPI\b/g, String(Math.PI))
      .replace(/\b[A-Z][A-Z_]+\b/g, (used) => {
        assert.ok(values.has(used), `${name} uses ${used} before it is read`);
        return JSON.stringify(values.get(used));
      });
    values.set(name, Function(`"use strict"; return (${code});`)());
  }
  return values;
}

/** The control scene covers walking in Manaus. The river course is Godot-only. */
const NOT_COPIED = [
  'TALK_RANGE', 'PIER_SPOT_2D',
  'BOAT_DOCK', 'BOAT_DOCK_YAW', 'BOAT_HALF_LENGTH', 'ARRIVAL', 'ARRIVAL_RANGE',
  'DOCK_RANGE', 'MEETING', 'RIVER_WATER', 'NORTH_BANK', 'SOUTH_BANK',
  'CAREIRO_DECK', 'CAREIRO_DECK_Y', 'CAREIRO_DOCK', 'CAREIRO_LANDING', 'CAREIRO_FAIR',
  'CAREIRO_STALLS',
  'NOVO_DECK', 'NOVO_DECK_Y', 'NOVO_DOCK', 'NOVO_LANDING', 'NOVO_FISH',
  'ITA_DECK', 'ITA_DECK_Y', 'ITA_DOCK', 'ITA_LANDING', 'ITA_PORT',
];

test('the shared Manaus layout constants match Godot', () => {
  const constants = readConstants();
  assert.ok(constants.size > 35, `only ${constants.size} constants read`);
  const here = layout as unknown as Record<string, unknown>;
  for (const [name, value] of constants) {
    if (NOT_COPIED.includes(name)) continue;
    assert.deepEqual(here[name], value, name);
  }
  assert.deepEqual([layout.PIER_SPOT[0], layout.PIER_SPOT[2]], constants.get('PIER_SPOT_2D'));
});

test('every block of houses has a plan with one height per house', () => {
  const blocks = [
    ...layout.BLOCKS_WATERFRONT, ...layout.BLOCKS_INLAND, ...layout.BLOCKS_BEYOND,
  ];
  assert.equal(layout.HOUSE_ROWS.size, blocks.length);
  for (const rect of blocks) {
    // The number of houses comes from the width, in godot/src/world/house_row.gd.
    assert.equal(layout.HOUSE_ROWS.get(rect)?.heights.length, Math.max(1, Math.round(rect[2] / 7.5)));
  }
});

test('chunks open and close at the margins of the Godot scene', () => {
  const {CHUNK_INLAND, CHUNK_WATERFRONT, wantsChunk} = layout;
  assert.equal(wantsChunk(CHUNK_INLAND, 4.1, false), false);
  assert.equal(wantsChunk(CHUNK_INLAND, 3.9, false), true);
  assert.equal(wantsChunk(CHUNK_INLAND, 11.9, true), true);
  assert.equal(wantsChunk(CHUNK_INLAND, 12.1, true), false);
  assert.equal(wantsChunk(CHUNK_WATERFRONT, -24.1, false), false);
  assert.equal(wantsChunk(CHUNK_WATERFRONT, -31.9, true), true);
  assert.equal(wantsChunk(CHUNK_WATERFRONT, -32.1, true), false);
});

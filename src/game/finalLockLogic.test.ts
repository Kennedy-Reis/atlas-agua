import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GradeBand, StoryState } from '../types/game';
import {
  canOpenFinalLock,
  generateFinalLock,
  isLockFlooded,
  LIGHTHOUSES_PER_TURN,
  LOCK_FLOOD_MARKS,
} from './finalLockLogic';
import { GRADE_BANDS } from './gradeBand';
import {
  DEFAULT_STORY_STATE,
  FAROIS_DA_ROTA,
  getFloodLabel,
  getStoryObjective,
  restoreStoryState,
} from './storyLogic';

const LOWER: GradeBand = 'cartografo_9_11';
const UPPER: GradeBand = 'naturalista_12_14';
const SEEDS = 400;

function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Numbers as the player reads them, so answers are checked against the text itself. */
const numbersIn = (text: string): number[] => (text.match(/\d+/g) ?? []).map(Number);

const near = (actual: number, expected: number, label: string) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${label}: ${actual} should be ${expected}`);

const ALL_LIT: StoryState = {
  ...DEFAULT_STORY_STATE,
  atlasReceived: true,
  farolManausAceso: true,
  farolEncontroAceso: true,
  farolCareiroAceso: true,
  farolNovoAiraoAceso: true,
  farolItacoatiaraAceso: true,
  farolParintinsAceso: true,
};

/** The story as it comes back from storage. */
const reload = (story: Partial<StoryState>) =>
  restoreStoryState(JSON.parse(JSON.stringify({ missionPhase: 'livre', story })));

test('the lock needs every one of the six lighthouses', () => {
  assert.equal(canOpenFinalLock(ALL_LIT), true);
  assert.equal(canOpenFinalLock(undefined), false);
  const lighthouses = [
    'farolManausAceso',
    'farolEncontroAceso',
    'farolCareiroAceso',
    'farolNovoAiraoAceso',
    'farolItacoatiaraAceso',
    'farolParintinsAceso',
  ] as const;
  for (const key of lighthouses) {
    assert.equal(canOpenFinalLock({ ...ALL_LIT, [key]: false }), false, key);
  }
});

test('an open lock or a finished story never asks for it again', () => {
  assert.equal(canOpenFinalLock({ ...ALL_LIT, finalLockOpened: true }), false);
  assert.equal(canOpenFinalLock({ ...ALL_LIT, historiaCompleta: true }), false);
});

test('a lock left for later waits in Manaus after a reload, with nothing lost', () => {
  const waiting = reload(ALL_LIT);
  assert.deepEqual(waiting, ALL_LIT);
  assert.equal(canOpenFinalLock(waiting), true);
  assert.match(getStoryObjective(waiting).texto, /Dona Raimunda.*trava/);
  assert.equal(getFloodLabel(waiting), 'A cheia chegou');
});

test('an open lock is saved, and the ending comes back until it is read', () => {
  const opened: StoryState = { ...ALL_LIT, finalLockOpened: true, pendingStep: 'final_atlas' };
  assert.deepEqual(reload(opened), opened);
  assert.equal(reload({ ...opened, pendingStep: null }).pendingStep, 'final_atlas');

  const finished: StoryState = { ...opened, historiaCompleta: true, pendingStep: null };
  assert.deepEqual(reload(finished), finished);
  assert.equal(getStoryObjective(finished).titulo, 'Rio Livre');
  assert.equal(getFloodLabel(finished), 'História completa');
});

test('saves that reached the ending before the lock existed keep it', () => {
  const { finalLockOpened: _absent, ...beforeLock } = ALL_LIT;
  const finished = reload({ ...beforeLock, historiaCompleta: true });
  assert.equal(finished.finalLockOpened, true);
  assert.equal(finished.pendingStep, null);

  const readingTheEnding = reload({ ...beforeLock, pendingStep: 'final_atlas' });
  assert.equal(readingTheEnding.finalLockOpened, true);
  assert.equal(readingTheEnding.pendingStep, 'final_atlas');

  const atTheSixthLighthouse = reload({ ...beforeLock, pendingStep: 'farol_parintins' });
  assert.equal(atTheSixthLighthouse.finalLockOpened, false);
  assert.equal(atTheSixthLighthouse.pendingStep, 'farol_parintins');
});

test('the flood reaches the lock at the last mark, not before', () => {
  assert.equal(isLockFlooded(LOCK_FLOOD_MARKS - 1), false);
  assert.equal(isLockFlooded(LOCK_FLOOD_MARKS), true);
});

test('each turn is short, uses two lighthouses and offers three distinct whole answers', () => {
  for (const { id: band } of GRADE_BANDS) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const turns = generateFinalLock(band, seededRng(seed));
      assert.equal(turns.length * LIGHTHOUSES_PER_TURN, FAROIS_DA_ROTA.length);
      for (const c of turns) {
        const label = `${band}/${seed}/${c.id}`;
        assert.ok(c.prompt.length <= 240, `${label}: ${c.prompt.length} characters`);
        assert.ok(c.hint.length <= 180, `${label}: hint with ${c.hint.length}`);
        assert.ok(c.explanation.length <= 330, `${label}: explanation with ${c.explanation.length}`);
        const text = [c.prompt, c.equacao, c.hint, c.explanation].join(' ');
        assert.doesNotMatch(text, /NaN|undefined|Infinity|\d\.\d/, label);
        assert.equal(new Set(c.options).size, 3, label);
        assert.ok(c.options.includes(c.answer), label);
        assert.ok(c.options.every((o) => Number.isInteger(o) && o > 0), `${label}: ${c.options}`);
        assert.match(c.explanation, new RegExp(`\\b${c.answer}\\b`), label);
      }
    }
  }
});

test('6th-7th: answers follow from percentage, fraction and proportion in the text', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const [load, fish, trip] = generateFinalLock(LOWER, seededRng(seed));

    const [dryKg, floodPct, boxKg] = numbersIn(load.prompt);
    near(load.answer, (dryKg * (1 + floodPct / 100)) / boxKg, `load ${seed}`);

    const [caught, num, den, knownQty, knownPrice] = numbersIn(fish.prompt);
    assert.equal((caught * num) % den, 0, `whole fish ${seed}`);
    near(fish.answer, caught * (1 - num / den) * (knownPrice / knownQty), `catch ${seed}`);

    const [tank, usedNum, usedDen, garantido, caprichoso] = numbersIn(trip.prompt);
    const left = tank * (1 - usedNum / usedDen);
    near(trip.answer, (left * garantido) / (garantido + caprichoso), `trip ${seed}`);
  }
});

test('8th-9th: answers solve the equation, the system and the inequality in the text', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const [load, fish, trip] = generateFinalLock(UPPER, seededRng(seed));

    const [todayKg, dailyKg, gearKg, boxes, boxKg] = numbersIn(load.prompt);
    near(todayKg + dailyKg * load.answer, gearKg + boxes * boxKg, `load ${seed}`);

    const [caught, releasedPct, revenue, highPrice, lowPrice] = numbersIn(fish.prompt);
    const kept = caught * (1 - releasedPct / 100);
    near(fish.answer * highPrice + (kept - fish.answer) * lowPrice, revenue, `catch ${seed}`);
    assert.ok(fish.answer < kept, `some of each fish ${seed}`);

    const [tank, litersPerKmh, ratioG, ratioC, neededL] = numbersIn(trip.prompt);
    const share = (v: number) => ((tank - litersPerKmh * v) * ratioG) / (ratioG + ratioC);
    assert.ok(share(trip.answer) >= neededL - 1e-9, `enough ${seed}`);
    assert.ok(share(trip.answer + 1) < neededL, `no faster speed works ${seed}`);
  }
});

test('a new try brings new numbers', () => {
  for (const { id: band } of GRADE_BANDS) {
    const prompts = Array.from({ length: 20 }, (_, i) =>
      generateFinalLock(band, seededRng(i + 1)).map((c) => c.prompt).join('|'),
    );
    assert.ok(new Set(prompts).size >= 18, band);
  }
});

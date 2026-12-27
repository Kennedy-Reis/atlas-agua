import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildHoldSteps,
  CANONICAL_HOLD_SCENARIO,
  explainWrongChoice,
  formatDimensions,
  generateHoldScenario,
  shouldOpenHoldChallenge,
  shouldRecordHoldAttempt,
  solveHold,
  volumeDm3,
  type HoldScenario,
} from './holdLogic';
import { DEFAULT_STORY_STATE, restoreStoryState } from './storyLogic';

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

/** Places boxes one by one, independently of solveHold's formula. */
function countPlacedBoxes({ holdDm, boxDm }: HoldScenario): number {
  let placed = 0;
  for (let x = 0; x + boxDm.length <= holdDm.length; x += boxDm.length) {
    for (let y = 0; y + boxDm.width <= holdDm.width; y += boxDm.width) {
      for (let z = 0; z + boxDm.height <= holdDm.height; z += boxDm.height) placed += 1;
    }
  }
  return placed;
}

function assertValidVariant(scenario: HoldScenario, label: string): void {
  const challenge = solveHold(scenario);
  const { volumeFit, weightCapacity, answer, boxWeightKg, weightLimitKg } = challenge;
  for (const axis of ['length', 'width', 'height'] as const) {
    assert.equal(scenario.holdDm[axis] % scenario.boxDm[axis], 0, `${label}: exact ${axis} grid`);
  }
  assert.equal(volumeFit, countPlacedBoxes(scenario), `${label}: boxes physically placed`);
  assert.equal(volumeFit, volumeDm3(scenario.holdDm) / volumeDm3(scenario.boxDm), label);

  assert.ok(answer * boxWeightKg <= weightLimitKg, `${label}: within weight limit`);
  assert.ok((weightCapacity + 1) * boxWeightKg > weightLimitKg, `${label}: capacity is maximal`);
  assert.notEqual(weightLimitKg % boxWeightKg, 0, `${label}: half-box remainder`);

  assert.equal(answer, Math.min(volumeFit, weightCapacity), label);
  assert.ok(volumeFit - weightCapacity >= 2, `${label}: weight runs out before space`);
}

test('canonical hold: 15 boxes by volume, 12 by weight, answer 12', () => {
  const challenge = solveHold(CANONICAL_HOLD_SCENARIO);
  assert.equal(volumeDm3(challenge.holdDm), 1200); // 1.2 m³
  assert.equal(volumeDm3(challenge.boxDm), 80); // 0.08 m³
  assert.deepEqual(challenge.boxesPerAxis, { length: 5, width: 3, height: 1 });
  assert.equal(countPlacedBoxes(challenge), 15);
  assert.equal(challenge.volumeFit, 15);
  assert.equal(challenge.weightCapacity, 12);
  assert.equal(challenge.answer, 12);
});

test('grid fit counts whole boxes per dimension, not volume division', () => {
  // 1.0 m³ / 0.216 m³ gives 4.6, but only one 0.6 m cube fits in a 1 m cube.
  const challenge = solveHold({
    holdDm: { length: 10, width: 10, height: 10 },
    boxDm: { length: 6, width: 6, height: 6 },
    boxWeightKg: 1,
    weightLimitKg: 100,
  });
  assert.equal(challenge.volumeFit, 1);
  assert.equal(challenge.answer, 1, 'space can also be the smaller limit');
});

test('1000 random variants fit the grid, respect weight and keep the tension', () => {
  const unique = new Set<string>();
  for (let seed = 1; seed <= 1000; seed++) {
    const scenario = generateHoldScenario(seededRng(seed));
    unique.add(JSON.stringify(scenario));
    assertValidVariant(scenario, `seed ${seed}`);
  }
  assert.ok(unique.size > 200, `unique variants: ${unique.size}`);
});

test('every size and weight combination has a valid weight limit', () => {
  // Order of picks: 3 box sizes, 3 box counts, box weight, weight limit.
  const choices = [3, 3, 2, 2, 2, 2, 5];
  const total = choices.reduce((acc, n) => acc * n, 1);
  for (let index = 0; index < total; index++) {
    for (const limitRoll of [0, 0.999]) {
      let rest = index;
      const rolls = choices.map((n) => {
        const roll = (rest % n) / n + 0.01;
        rest = Math.floor(rest / n);
        return roll;
      });
      rolls.push(limitRoll);
      assertValidVariant(generateHoldScenario(() => rolls.shift()!), `combination ${index}`);
    }
  }
});

test('steps offer three distinct positive options including the answer', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const rng = seededRng(seed);
    const challenge = solveHold(seed === 1 ? CANONICAL_HOLD_SCENARIO : generateHoldScenario(rng));
    const steps = buildHoldSteps(challenge, rng);
    assert.deepEqual(steps.map((s) => s.id), ['space', 'weight', 'decision']);
    for (const step of steps) {
      assert.equal(new Set(step.options).size, 3, `seed ${seed}/${step.id}`);
      assert.ok(step.options.includes(step.answer) && step.options.every((o) => o > 0));
      assert.ok(!/NaN|undefined/.test(step.question + step.hint + step.explanation));
    }
    assert.ok(steps[2].options.includes(challenge.volumeFit), 'volume-only answer is offered');
  }
});

test('feedback explains the smaller limit with real numbers in pt-BR', () => {
  const challenge = solveHold(CANONICAL_HOLD_SCENARIO);
  const [space, weight, decision] = buildHoldSteps(challenge, seededRng(1));
  assert.equal(formatDimensions(challenge.holdDm), '2 m × 1,2 m × 0,5 m');
  assert.match(space.explanation, /1,2 m³ ÷ 0,08 m³ = 15/);
  assert.match(weight.explanation, /12 × 8 kg = 96 kg e sobram 4 kg/);
  assert.match(decision.explanation, /São 12 caixas, e não 15/);
  assert.match(explainWrongChoice(challenge, 'decision', 15), /cabe, mas 15 × 8 kg = 120 kg, 20 kg acima/);
  assert.match(explainWrongChoice(challenge, 'weight', 13), /104 kg, 4 kg acima/);
  assert.match(explainWrongChoice(challenge, 'weight', 11), /88 kg\. Ainda dá/);
});

test('challenge opens once, before the Manaus lighthouse, for grades 6-9 profiles', () => {
  const story = { ...DEFAULT_STORY_STATE, atlasReceived: true };
  assert.equal(shouldOpenHoldChallenge('cartografo_9_11', story), true);
  assert.equal(shouldOpenHoldChallenge('naturalista_12_14', story), true);
  assert.equal(shouldOpenHoldChallenge('mirim_5_8', story), false);
  assert.equal(shouldOpenHoldChallenge('naturalista_12_14', { ...story, manausHoldSolved: true }), false);
  assert.equal(shouldOpenHoldChallenge('naturalista_12_14', { ...story, farolManausAceso: true }), false);
});

test('old saves restore with safe defaults and keep their progress', () => {
  // Before the story existed: progress is inferred from boat and seals.
  const seals = { manaus: true, careiro: false, novo_airao: false, parintins: false };
  const preStory = restoreStoryState({ boatPrepared: true, seals });
  assert.equal(preStory.manausHoldSolved, false);
  assert.equal(preStory.farolManausAceso, true);
  assert.equal(shouldOpenHoldChallenge('naturalista_12_14', preStory), false);

  // Story save written before this challenge: the new field is absent.
  const { manausHoldSolved: _absent, ...oldStory } = {
    ...DEFAULT_STORY_STATE,
    introSeen: true,
    atlasReceived: true,
  };
  const saved = JSON.parse(JSON.stringify({ boatPrepared: false, story: oldStory }));
  const restored = restoreStoryState(saved);
  assert.deepEqual(restored, { ...oldStory, manausHoldSolved: false });
  assert.equal(shouldOpenHoldChallenge('naturalista_12_14', restored), true);

  // New saves round-trip.
  const solved = { ...restored, manausHoldSolved: true };
  assert.deepEqual(restoreStoryState(JSON.parse(JSON.stringify({ story: solved }))), solved);
});

test('adaptive counts the challenge once and never counts practice', () => {
  const base = { isPractice: false, alreadyRecorded: false, isLastStep: true, correct: true };
  assert.equal(shouldRecordHoldAttempt(base), true);
  assert.equal(shouldRecordHoldAttempt({ ...base, isPractice: true }), false);
  assert.equal(shouldRecordHoldAttempt({ ...base, alreadyRecorded: true }), false);
  assert.equal(shouldRecordHoldAttempt({ ...base, isLastStep: false }), false);
  assert.equal(shouldRecordHoldAttempt({ ...base, correct: false }), false);
});

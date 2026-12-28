import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateCobraGrandeQuestions, getBoatPrepRules } from '../data/mathEngine';
import { createInitialExpeditionState, EXPEDITION_ITEMS } from '../data/worldData';
import type { GradeBand, PersistedExpeditionState } from '../types/game';
import { changeGradeBand, GRADE_BANDS, normalizeGradeBand } from './gradeBand';
import { readSlot, restoreExpedition, writeSlot, type SaveStorage } from './saveSlots';
import {
  DEFAULT_STORY_STATE,
  generateFeiraJustaDeals,
  generateFestaChallenges,
  generateIaraFishCases,
  generateRotaChallenges,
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
function numbersIn(text: string): number[] {
  return (text.match(/\d+(?:,\d+)?/g) ?? []).map((n) => Number(n.replace(',', '.')));
}

const near = (actual: number, expected: number, label: string) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${label}: ${actual} should be ${expected}`);

/** The only option with the highest score. */
function uniqueBest(options: number[], score: (option: number) => number): number {
  const sorted = [...options].sort((a, b) => score(b) - score(a));
  assert.ok(score(sorted[0]) > score(sorted[1]), 'a single best option');
  return sorted[0];
}

test('the choice is 6th-7th or 8th-9th grade, and the 5-8 mode is gone', () => {
  assert.deepEqual(GRADE_BANDS.map((band) => band.label), ['6º e 7º ano', '8º e 9º ano']);
  assert.equal(normalizeGradeBand('mirim_5_8'), LOWER);
  assert.equal(normalizeGradeBand(undefined), LOWER);
  assert.equal(normalizeGradeBand('something else'), LOWER);
  assert.equal(normalizeGradeBand(UPPER), UPPER);
});

test('changing the band keeps all progress and survives saving', () => {
  const data = new Map<string, string>();
  const storage: SaveStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
  const played: PersistedExpeditionState = {
    ...createInitialExpeditionState(LOWER),
    coins: 321,
    respect: 210,
    boatPrepared: true,
    collectedPageIds: ['page_curupira'],
    story: { ...DEFAULT_STORY_STATE, farolManausAceso: true, pendingStep: 'acelino' },
  };
  played.adaptive = { ...played.adaptive, level: 3, solvedCount: 9 };

  const changed = changeGradeBand(played, UPPER);
  assert.deepEqual(changed, {
    ...played,
    ageProfile: UPPER,
    adaptive: { ...played.adaptive, profile: UPPER },
  });
  assert.equal(changeGradeBand(changed, UPPER), changed, 'same band: nothing to save');

  writeSlot(storage, 2, changed, 1);
  const slot = readSlot(storage, 2);
  assert.ok(slot.status === 'ready');
  assert.deepEqual(slot.save.expedition, changed);
});

test('a save from the 5-8 mode opens as 6th-7th grade with its progress', () => {
  const old = JSON.parse(JSON.stringify(createInitialExpeditionState()));
  old.ageProfile = 'mirim_5_8';
  old.adaptive = { ...old.adaptive, profile: 'mirim_5_8', level: 1, solvedCount: 4 };
  old.coins = 55;
  const restored = restoreExpedition(old);
  assert.equal(restored?.ageProfile, LOWER);
  assert.deepEqual(restored?.adaptive, { ...old.adaptive, profile: LOWER });
  assert.equal(restored?.coins, 55);
});

test('every story challenge stays short and offers three distinct positive answers', () => {
  for (const { id: band } of GRADE_BANDS) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const rng = seededRng(seed);
      const challenges = [
        ...generateFeiraJustaDeals(band, rng),
        ...generateRotaChallenges(band, rng),
        ...generateFestaChallenges(band, rng),
      ];
      const fish = generateIaraFishCases(band, rng).map((c) => ({
        id: c.id,
        prompt: c.mathQuestion,
        hint: c.mathHint,
        explanation: c.mathExplanation,
        answer: c.mathAnswer,
        options: c.mathOptions,
      }));
      for (const c of [...challenges, ...fish]) {
        const label = `${band}/${seed}/${c.id}`;
        assert.ok(c.prompt.length <= 240, `${label}: ${c.prompt.length} characters`);
        assert.ok(c.hint.length <= 180, `${label}: hint with ${c.hint.length}`);
        assert.ok(c.explanation.length <= 330, `${label}: explanation with ${c.explanation.length}`);
        const text = [c.prompt, c.hint, c.explanation].join(' ');
        assert.doesNotMatch(text, /NaN|undefined|Infinity|\d\.\d/, label);
        assert.equal(new Set(c.options).size, 3, label);
        assert.ok(c.options.includes(c.answer), label);
        assert.ok(c.options.every((o) => Number.isInteger(o) && o > 0), `${label}: ${c.options}`);
      }
    }
  }
});

test('6th-7th: fair answers follow from proportion, fraction and percentage', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const [proportion, fraction, percentage] = generateFeiraJustaDeals(LOWER, seededRng(seed));
    const [knownQty, knownPrice, wantedQty] = numbersIn(proportion.prompt);
    near(proportion.answer, (knownPrice / knownQty) * wantedQty, `seed ${seed}`);
    const [whole, , num, den] = numbersIn(fraction.prompt);
    near(fraction.answer, (whole * num) / den, `seed ${seed}`);
    const [cost, , pct] = numbersIn(percentage.prompt);
    near(percentage.answer, cost * (1 + pct / 100), `seed ${seed}`);
    for (const deal of [proportion, fraction, percentage]) assert.ok(deal.objetos >= 2);
  }
});

test('6th-7th: route, festival and fish answers follow from their text', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const [pace, tank, routes, pursuit] = generateRotaChallenges(LOWER, seededRng(seed));
    const [hours, km, targetKm] = numbersIn(pace.prompt);
    near(pace.answer, targetKm / (km / hours), `pace ${seed}`);
    const [liters, usedNum, usedDen] = numbersIn(tank.prompt);
    near(tank.answer, liters * (1 - usedNum / usedDen), `tank ${seed}`);
    const [mainKm, mainSpeed, shortKm, shortSpeed] = numbersIn(routes.prompt);
    near(routes.answer, shortKm / shortSpeed - mainKm / mainSpeed, `routes ${seed}`);
    near(shortKm, mainKm / 2, `the explanation says half the distance ${seed}`);
    assert.doesNotMatch(routes.explanation, /dobro/, 'not true for every pair of routes');
    const [own, gapKm, chaser] = numbersIn(pursuit.prompt);
    near(own * pursuit.answer + gapKm, chaser * pursuit.answer, `pursuit ${seed}`);

    const [fabric, area] = generateFestaChallenges(LOWER, seededRng(seed));
    const [meters, flagsPct] = numbersIn(fabric.prompt);
    near(fabric.answer, (meters * (1 - flagsPct / 100)) / 2, `fabric ${seed}`);
    const [length, width, num, den] = numbersIn(area.prompt);
    near(area.answer, (length * width * num) / den, `area ${seed}`);

    const [growth, above, tail] = generateIaraFishCases(LOWER, seededRng(seed));
    const [growCm, growMonths] = numbersIn(growth.mathQuestion);
    near(growth.sizeCm + (growCm / growMonths) * growth.mathAnswer, growth.minSizeCm, `growth ${seed}`);
    near(above.minSizeCm * (1 + above.mathAnswer / 100), above.sizeCm, `above ${seed}`);
    const [, tailParts] = numbersIn(tail.mathQuestion);
    near(tail.mathAnswer, tail.sizeCm * (1 - 1 / tailParts), `tail ${seed}`);
  }
});

test('8th-9th: fair answers solve the equation, the system and the best price', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const [equation, system, optimum] = generateFeiraJustaDeals(UPPER, seededRng(seed));
    const [fixed, buy, sell] = numbersIn(equation.prompt);
    near((sell - buy) * equation.answer, fixed, `break-even ${seed}`);

    const [a1, b1, t1, a2, b2, t2] = numbersIn(system.prompt);
    const determinant = a1 * b2 - a2 * b1;
    assert.notEqual(determinant, 0, 'a single solution');
    near(system.answer, (t1 * b2 - t2 * b1) / determinant, `system ${seed}`);

    const [price, sales, step, lost] = numbersIn(optimum.prompt);
    const revenue = (p: number) => p * (sales - ((p - price) / step) * lost);
    assert.equal(uniqueBest(optimum.options, revenue), optimum.answer, `best price ${seed}`);
    for (const deal of [equation, system, optimum]) assert.equal(deal.objetos, 0);
  }
});

test('8th-9th: route answers respect the pursuit, the reserve and the deadline', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const [pursuit, reserve, speed] = generateRotaChallenges(UPPER, seededRng(seed));
    const [headStart, own, chaser] = numbersIn(pursuit.prompt);
    near(chaser * pursuit.answer, own * (pursuit.answer + headStart), `pursuit ${seed}`);

    const [tank, perHour, minimum] = numbersIn(reserve.prompt);
    let hours = 0;
    while (tank - perHour * (hours + 1) >= minimum) hours++;
    assert.equal(reserve.answer, hours, `reserve ${seed}`);

    const [km, deadline, divisor] = numbersIn(speed.prompt);
    const inTime = speed.options.filter((v) => km / v <= deadline);
    assert.equal(inTime.length, 2, 'the cheapest speed arrives late');
    const liters = (v: number) => (v ** 2 / divisor) * (km / v);
    assert.equal(uniqueBest(inTime, (v) => -liters(v)), speed.answer, `speed ${seed}`);
  }
});

test('8th-9th: festival and fish answers solve their equations', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const [fabric, area, kits] = generateFestaChallenges(UPPER, seededRng(seed));
    near(2 * fabric.answer + fabric.answer / 2, numbersIn(fabric.prompt)[0], `fabric ${seed}`);

    const [rope] = numbersIn(area.prompt);
    const everyWidth = Array.from({ length: rope / 2 - 1 }, (_, i) => i + 1);
    assert.equal(uniqueBest(everyWidth, (x) => x * (rope - 2 * x)), area.answer, `area ${seed}`);

    const [total, reserve, garantido, caprichoso] = numbersIn(kits.prompt);
    near(kits.answer, ((total - reserve) * garantido) / (garantido + caprichoso), `kits ${seed}`);

    const [line, reverse, equation] = generateIaraFishCases(UPPER, seededRng(seed));
    const [months, pastCm] = numbersIn(line.mathQuestion);
    const monthlyCm = (line.sizeCm - pastCm) / months;
    near(line.sizeCm + monthlyCm * line.mathAnswer, line.minSizeCm, `line ${seed}`);
    const [growthPct] = numbersIn(reverse.mathQuestion);
    near(reverse.mathAnswer * (1 + growthPct / 100), reverse.sizeCm, `reverse ${seed}`);
    const times = equation.mathQuestion.includes('triplo') ? 3 : 4;
    const [extraCm] = numbersIn(equation.mathQuestion);
    near(equation.mathAnswer * (1 + times) + extraCm, equation.sizeCm, `tail ${seed}`);
  }
});

test('Cobra Grande: proportion for 6th-7th, functions and a system for 8th-9th', () => {
  for (const level of [1, 2, 3] as const) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const correct = (q: ReturnType<typeof generateCobraGrandeQuestions>[number]) =>
        q.options.find((o) => o.id === q.correctOptionId)!.label;
      const label = `level ${level}, seed ${seed}`;

      const [pace, scales, flood] = generateCobraGrandeQuestions(LOWER, level, seededRng(seed));
      const [minutes, targetMinutes] = pace.dataCard.map((d) => numbersIn(d.label)[0]);
      const [km] = numbersIn(pace.dataCard[0].value);
      near(numbersIn(correct(pace))[0], (km / minutes) * targetMinutes, label);
      const [body, num, den] = scales.dataCard.flatMap((d) => numbersIn(d.value));
      near(numbersIn(correct(scales))[0], body * (1 - num / den), label);
      const [flow] = numbersIn(flood.dataCard[0].value);
      const [pct] = numbersIn(flood.dataCard[1].value);
      near(numbersIn(correct(flood))[0], flow * (1 + pct / 100), label);

      const [model, meeting, current] = generateCobraGrandeQuestions(UPPER, level, seededRng(seed));
      const [start] = numbersIn(model.dataCard[0].value);
      const [rate] = numbersIn(model.dataCard[1].value);
      const sign = model.dataCard[1].value.startsWith('sobe') ? '+' : '−';
      assert.equal(correct(model), `h = ${start} ${sign} ${rate}t`, label);
      const [[h1, r1], [h2, r2]] = meeting.dataCard.map((d) => numbersIn(d.value));
      const [days] = numbersIn(correct(meeting));
      assert.equal(h1 + r1 * days, h2 + r2 * days, label);
      const [down, up] = current.dataCard.map((d) => numbersIn(d.value)[0]);
      near(numbersIn(correct(current))[0], (down - up) / 2, label);
    }
  }
});

test('the 8th-9th clipboard is a trade-off with a reachable goal in every level', () => {
  const extras = EXPEDITION_ITEMS.filter((i) => !i.essential);
  for (const level of [1, 2, 3] as const) {
    const rules = getBoatPrepRules(UPPER, level);
    const loads = Array.from({ length: 2 ** extras.length }, (_, mask) =>
      EXPEDITION_ITEMS.filter((i) => i.essential || mask & (1 << extras.indexOf(i))),
    );
    const sum = (load: typeof EXPEDITION_ITEMS, value: (i: (typeof load)[number]) => number) =>
      load.reduce((acc, i) => acc + value(i), 0);
    const allowed = loads.filter(
      (load) =>
        sum(load, (i) => i.weightKg) <= rules.maxCargoKg &&
        sum(load, (i) => i.cost) <= rules.budget &&
        load.filter((i) => !i.essential).length >= rules.minOptionalCount,
    );
    const fuel = allowed.map((load) => sum(load, (i) => i.fuelBonus ?? 0));
    assert.equal(Math.max(...fuel), rules.minFuelBonus, 'the goal is the real maximum');
    assert.ok(fuel.some((bonus) => bonus < rules.minFuelBonus), 'a load can fit and miss the goal');
  }
  assert.equal(getBoatPrepRules(LOWER, 1).minFuelBonus, 0);
});

/**
 * Writes the golden vectors that compare the GDScript rules with TypeScript.
 *
 *   npx tsx scripts/generateGodotGolden.ts          rewrites the file
 *   npx tsx scripts/generateGodotGolden.ts --check  fails when it is out of date
 *
 * Random draws are stored as 32-bit integers (the generator receives
 * draw / 2^32), because integers survive any JSON parser without rounding.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatDecimalBR } from '../src/data/format';
import {
  createInitialAdaptiveState,
  generateCobraGrandeQuestions,
  getBoatPrepRules,
  updateAdaptiveState,
} from '../src/data/mathEngine';
import { createInitialExpeditionState, EXPEDITION_ITEMS } from '../src/data/worldData';
import * as hold from '../src/game/holdLogic';
import * as lock from '../src/game/finalLockLogic';
import * as story from '../src/game/storyLogic';
import * as mission from '../src/game/missionLogic';
import * as economy from '../src/game/economyLogic';
import { restoreExpedition } from '../src/game/saveSlots';
import type { GradeBand, MissionPhaseId, MunicipalityId, PersistedExpeditionState, StoryState, TimeOfDayPreset, TradeItemId } from '../src/types/game';

const OUTPUT = fileURLToPath(new URL('../godot/tests/golden/math_vectors.json', import.meta.url));
const TWO_POW_32 = 4294967296;
const SEEDS_PER_LEVEL = 12;
const BANDS: GradeBand[] = ['cartografo_9_11', 'naturalista_12_14'];
const LEVELS = [1, 2, 3] as const;

/** mulberry32, returning the raw 32-bit integer. */
function seededDraws(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

function questionCase(name: string, band: GradeBand, level: 1 | 2 | 3, next: () => number) {
  const draws: number[] = [];
  const rng = () => {
    const draw = next();
    draws.push(draw);
    return draw / TWO_POW_32;
  };
  const questions = generateCobraGrandeQuestions(band, level, rng);
  return { name, band, level, draws, questions };
}

function questionCases() {
  const cases: ReturnType<typeof questionCase>[] = [];
  for (const band of BANDS) {
    for (const level of LEVELS) {
      const label = `${band}/level${level}`;
      for (let seed = 1; seed <= SEEDS_PER_LEVEL; seed++) {
        cases.push(questionCase(`${label}/seed${seed}`, band, level, seededDraws(seed * 7919 + level)));
      }
      // Both ends of [0, 1): every pick lands on the first or on the last item.
      cases.push(questionCase(`${label}/lowest`, band, level, () => 0));
      cases.push(questionCase(`${label}/highest`, band, level, () => TWO_POW_32 - 1));
    }
  }
  return cases;
}

function adaptiveCases() {
  return BANDS.map((band, i) => {
    const next = seededDraws(31 + i);
    let state = createInitialAdaptiveState(band);
    const initial = state;
    const steps = Array.from({ length: 60 }, () => {
      const correct = next() / TWO_POW_32 < 0.6;
      const usedHint = next() / TWO_POW_32 < 0.4;
      state = updateAdaptiveState(state, correct, usedHint);
      return { correct, usedHint, state };
    });
    return { band, initial, steps };
  });
}

interface RuleVector {
  name: string;
  args: unknown[];
  expected: unknown;
  draws?: number[];
  doubleFields?: string[];
}

function vector(name: string, args: unknown[], expected: unknown): RuleVector {
  return { name, args, expected };
}

// Preserve the exact double for fields where the two JSON readers can choose
// adjacent values for the same decimal representation.
function doubleVector<T extends object>(
  name: string, args: unknown[], expected: T, doubleFields: (keyof T & string)[],
): RuleVector {
  const output = { ...expected };
  const bytes = new DataView(new ArrayBuffer(8));
  for (const field of doubleFields) {
    const value = expected[field];
    if (typeof value !== 'number') throw new Error(`Expected a numeric vector field: ${field}`);
    bytes.setFloat64(0, value, true);
    Object.assign(output, { [field]: Array.from(new Uint8Array(bytes.buffer)) });
  }
  return { name, args, expected: output, doubleFields };
}

function randomVector(
  name: string, args: unknown[], next: () => number, run: (rng: () => number) => unknown,
): RuleVector {
  const draws: number[] = [];
  const expected = run(() => {
    const draw = next();
    draws.push(draw);
    return draw / TWO_POW_32;
  });
  return { name, args, draws, expected };
}

function economyCases(): RuleVector[] {
  const out: RuleVector[] = [];
  const ports = Object.keys(economy.MUNICIPALITY_PRICE_MULT) as MunicipalityId[];
  const times = Object.keys(economy.TIME_PRICE_MULT) as TimeOfDayPreset[];
  const fishIds = Object.keys(economy.FISH_CONSERVATION_RULES) as TradeItemId[];
  for (const item of economy.TRADE_ITEM_ORDER) {
    out.push(vector('conservation_reward', [item], economy.getConservationReward(item)));
    for (let month = 1; month <= 12; month++) {
      out.push(vector('sellable', [item, month], economy.isSellableItem(item, month)));
      out.push(vector('defeso', [item, month], economy.isInDefeso(item, month)));
      for (const port of ports) {
        for (const time of times) {
          out.push(vector('market_price', [item, port, time, month], economy.getMarketPrice(item, port, time, month)));
        }
      }
    }
  }
  for (const item of [...fishIds, 'fruit_acai', 'forest_ceramica'] as TradeItemId[]) {
    const minimum = economy.FISH_CONSERVATION_RULES[item]?.minSizeCm ?? 20;
    for (const month of [1, 6, 10, 11]) {
      for (const size of [undefined, minimum - 0.5, minimum, minimum + 1]) {
        out.push(vector('catch_legality', [item, month, size ?? null],
          economy.evaluateCatchLegality(item, { month, sizeCm: size })));
      }
    }
    for (const next of [() => 0, () => TWO_POW_32 - 1, seededDraws(411)]) {
      out.push(randomVector('fish_size', [item], next, (rng) => economy.rollFishSizeCm(item, rng)));
    }
  }
  for (const port of ports) {
    out.push(vector('local_species', [port], economy.getLocalFishSpecies(port)));
    for (const level of LEVELS) {
      for (const bait of [false, true]) {
        for (const sample of [0, 1, 0x20000000, 0x80000000, 0xef000000, TWO_POW_32 - 1]) {
          out.push(randomVector('fish_catch', [port, level, bait], () => sample,
            (rng) => economy.rollFishCatch(port, level, bait, rng())));
        }
      }
    }
  }
  for (const id of fishIds) {
    const fish = economy.TRADE_ITEMS[id];
    for (const level of LEVELS) {
      for (const bait of [false, true]) {
        const gauge = economy.getFishingGaugeConfig(fish, level, bait);
        out.push(doubleVector('fishing_gauge', [fish, level, bait], gauge, ['goldStart', 'goldEnd']));
        for (const position of [0, gauge.greenStart, gauge.goldStart, 50, gauge.goldEnd, gauge.greenEnd, 100]) {
          for (const net of [false, true]) {
            out.push(vector('fishing_timing', [position, gauge, net], economy.evaluateFishingTiming(position, gauge, net)));
          }
        }
      }
    }
  }
  for (const level of LEVELS) {
    const gear = {
      ...economy.DEFAULT_GEAR, backpackLevel: level, rodLevel: level,
      hasBoots: level > 1, hasMachete: level > 1, hasStrongFlashlight: level > 1, hasNet: level > 1,
    };
    for (const spec of economy.SHOP_CATALOG) {
      out.push(vector('shop_cost', [spec, gear], economy.getShopItemCost(spec, gear)));
    }
    out.push(vector('gear_weight', [gear], economy.computeGearWeightKg(gear)));
    out.push(vector('capacity', [42, gear], economy.getEffectiveMaxCargoKg(42, gear)));
    for (const count of [-1, 0, 1, 2.35, 5]) {
      const inventory = { fish_tambaqui: count, fish_tucunare: 3, forest_ceramica: 2, fruit_acai: 4 };
      out.push(vector('inventory_weight', [inventory, count, count, count],
        economy.computeInventoryWeightKg(inventory, count, count, count)));
      const input = { expeditionItemsWeightKg: 23.55, inventory, gear, foodCount: count,
        antidoteCount: count, baitCount: count };
      out.push(vector('total_cargo', [input], economy.computeTotalCargoKg(input)));
    }
  }
  for (const mode of ['buy', 'sell'] as const) {
    for (const total of [4, 9, 12, 14, 20, 24, 33, 48, 75, 201, 27.45]) {
      out.push(vector('balance', [420, mode, total], economy.applyTradeToBalance(420, mode, total)));
      for (const outcome of ['correct_first', 'correct_retry', 'penalty_accept'] as const) {
        out.push(vector('settlement', [mode, total, outcome], economy.computeTradeSettlement(mode, total, outcome)));
      }
      for (const port of ports) {
        for (const gradeBand of BANDS) {
          const input = { mode, municipality: port, gradeBand, itemName: 'tambaqui', quantity: 3,
            unitPrice: total % 3 === 0 ? total / 3 : total, totalPrice: total };
          for (const next of [() => 0, () => TWO_POW_32 - 1, seededDraws(19 + Math.floor(total))]) {
            out.push(randomVector('shop_math', [input], next, (rng) => economy.generateShopMathChallenge({ ...input, rng })));
          }
        }
      }
    }
  }
  return out;
}

const economyTables = {
  tradeItems: economy.TRADE_ITEMS,
  tradeOrder: economy.TRADE_ITEM_ORDER,
  shop: economy.SHOP_CATALOG,
  gear: economy.DEFAULT_GEAR,
  conservation: economy.FISH_CONSERVATION_RULES,
  fishSizes: economy.FISH_SIZE_RANGE_CM,
  localPrices: economy.MUNICIPALITY_PRICE_MULT,
  timePrices: economy.TIME_PRICE_MULT,
  fishPools: economy.MUNICIPALITY_FISH_POOLS,
  mathTopics: economy.MARKET_MATH_TOPIC,
};

const phases = Object.keys(mission.MISSION_PHASES) as MissionPhaseId[];
const missionTables = {
  phases: mission.MISSION_PHASES,
  sequence: mission.PHASE_SEQUENCE,
  upgrades: mission.UPGRADE_SPECS,
  items: EXPEDITION_ITEMS,
};

function missionCases(): RuleVector[] {
  const out: RuleVector[] = [];
  for (const phase of phases) {
    out.push(vector('next_phase', [phase], mission.getNextMissionPhase(phase)));
    out.push(vector('waypoints', [phase], mission.getMissionWaypoints(phase)));
    out.push(vector('start', [phase], mission.getMissionStart(phase)));
    out.push(vector('pursuers', [phase], mission.getPursuerSetup(phase)));
    out.push(vector('targets', [phase], mission.getMissionTargets(phase)));
    for (const seal of ['careiro', 'novo_airao', 'parintins'] as const) {
      out.push(vector('seal_phase', [phase, seal], mission.getPhaseAfterGuardianSeal(phase, seal)));
    }
    for (const nearby of [0, 1, 2]) {
      for (const recent of [0, 0.25, 3]) {
        out.push(vector('stars', [phase, nearby, recent], mission.computeWantedStars(phase, nearby, recent)));
      }
    }
  }
  for (const engineLevel of LEVELS) {
    for (const hullLevel of LEVELS) {
      for (const sonarLevel of LEVELS) {
        const upgrades = { engineLevel, hullLevel, sonarLevel };
        for (const cargo of [0, 0.25, 0.5, 1, 1.1, 1.5, 2]) {
          out.push(doubleVector('stats', [upgrades, cargo], mission.computeBoatStats(upgrades, cargo), ['maxSpeed']));
        }
      }
    }
  }
  for (const spec of mission.UPGRADE_SPECS) {
    for (const level of LEVELS) {
      const upgrades = { ...createInitialExpeditionState().upgrades, [spec.key]: level };
      const cost = level === 3 ? 0 : spec.costs[level];
      for (const coins of [0, cost - 1, cost, cost + 1, 999]) {
        const args = [coins, upgrades, spec.key];
        out.push(vector('can_purchase', args, mission.canPurchaseUpgrade(coins, upgrades, spec.key)));
        out.push(vector('purchase', args, mission.applyUpgradePurchase(coins, upgrades, spec.key)));
      }
    }
  }
  for (const respect of [-1, 0, 149, 150, 449, 450, 899, 900, 1499, 1500]) {
    out.push(vector('rank', [respect], mission.getRankTitle(respect)));
  }
  for (const band of BANDS) {
    for (const level of LEVELS) {
      out.push(vector('boat_prep', [band, level], getBoatPrepRules(band, level)));
    }
  }
  return out;
}

function storyFields(input: object) {
  const names: Record<string, string> = {
    nome: 'name', mundo: 'setting', titulo: 'title', texto: 'text',
    proximoDestino: 'nextDestination', licao: 'lesson', objetos: 'objects',
    objetoLabel: 'objectLabel', equacao: 'equation',
  };
  return Object.fromEntries(Object.entries(input).map(([key, value]) => [names[key] ?? key, value]));
}

const storyTables = {
  lighthouses: story.FAROIS_DA_ROTA.map(storyFields),
  months: story.MESES_DO_ANO,
};

function storyCases(): RuleVector[] {
  const out: RuleVector[] = [];
  const initial = story.DEFAULT_STORY_STATE;
  const steps: StoryState[] = [initial, { ...initial, atlasReceived: true }];
  for (const field of ['farolManausAceso', 'farolEncontroAceso', 'farolCareiroAceso', 'farolNovoAiraoAceso',
    'farolItacoatiaraAceso', 'farolParintinsAceso', 'finalLockOpened', 'historiaCompleta'] as const) {
    steps.push({ ...steps.at(-1)!, [field]: true });
  }
  steps.push({ ...steps[5], pendingStep: 'chase_briefing' });
  for (const state of steps) {
    out.push(vector('story_objective', [state], storyFields(story.getStoryObjective(state))));
    out.push(vector('lighthouses', [state], story.faroisAcesos(state)));
    out.push(vector('days', [state], story.diasParaCheia(state)));
    out.push(vector('flood', [state], story.getFloodLabel(state)));
    for (const phase of ['fase1_porto', 'fase2_santuario', 'itacoatiara_chase', 'livre'] as const) {
      out.push(vector('destination', [phase, state], story.getStoryDestination(phase, state)));
      out.push(vector('current_objective', [phase, state], story.getCurrentObjective(phase, state)));
    }
  }
  const choices = [
    ['manaus_choice', story.resolveAcelinoChoice],
    ['careiro_choice', story.resolveAcelinoCareiroChoice],
    ['parintins_choice', story.resolveAcelinoParintinsChoice],
  ] as const;
  for (const [name, resolve] of choices) {
    for (const coins of [0, 15, 90, 200, 300, 400.5]) {
      for (const choice of ['atalho', 'caminho_do_rio'] as const) {
        out.push(vector(name, [choice, coins], storyFields(resolve(choice, coins))));
      }
    }
  }
  for (const count of [0, 1, 2, 3]) {
    const state: StoryState = {
      ...initial, acelinoChoice: count > 0 ? 'caminho_do_rio' : null,
      acelinoCareiroChoice: count > 1 ? 'caminho_do_rio' : 'atalho',
      acelinoParintinsChoice: count > 2 ? 'caminho_do_rio' : 'atalho',
    };
    out.push(vector('river_choices', [state], story.escolhasCaminhoDoRio(state)));
    const feats = {
      lighthouses: 6, releasedFish: 2, riverChoices: count, atlasPages: 9, respect: 640,
    };
    out.push(vector('final_page', [feats], story.buildUltimaPagina({
      farois: feats.lighthouses, peixesSoltos: feats.releasedFish, escolhasCaminhoDoRio: count,
      paginasDoAtlas: feats.atlasPages, respeito: feats.respect,
    })));
  }
  for (const band of BANDS) {
    const generators = {
      fair: story.generateFeiraJustaDeals, fish: story.generateIaraFishCases,
      route: story.generateRotaChallenges, festival: story.generateFestaChallenges,
    };
    for (const [name, generate] of Object.entries(generators)) {
      for (const next of challengeDraws()) {
        out.push(randomVector(name, [band], next, (rng) => generate(band, rng).map(storyFields)));
      }
    }
  }
  for (const next of challengeDraws()) {
    out.push(randomVector('footprints', [], next, (rng) => story.generatePegadasSequence(rng)));
  }
  return out;
}

function challengeDraws(): (() => number)[] {
  return [
    () => 0,
    () => TWO_POW_32 - 1,
    ...Array.from({ length: 24 }, (_, index) => seededDraws((index + 1) * 7919)),
  ];
}

const holdTables = { canonical: hold.CANONICAL_HOLD_SCENARIO };
const lockTables = {
  floodMarks: lock.LOCK_FLOOD_MARKS,
  lighthousesPerTurn: lock.LIGHTHOUSES_PER_TURN,
  turnTitles: Object.fromEntries(lock.generateFinalLock(BANDS[0], () => 0).map((turn) => [turn.id, turn.titulo])),
};

function holdCases(): RuleVector[] {
  const canonical = hold.CANONICAL_HOLD_SCENARIO;
  const tight = {
    holdDm: { length: 10, width: 10, height: 10 },
    boxDm: { length: 6, width: 6, height: 6 },
    boxWeightKg: 1,
    weightLimitKg: 100,
  };
  const out: RuleVector[] = [];
  for (const next of challengeDraws()) {
    out.push(randomVector('generate', [], next, (rng) => hold.generateHoldScenario(rng)));
  }
  const scenarios = [canonical, tight, ...challengeDraws().map((next) =>
    hold.generateHoldScenario(() => next() / TWO_POW_32),
  )];
  for (const scenario of scenarios) {
    const challenge = hold.solveHold(scenario);
    out.push(vector('solve', [scenario], challenge));
    for (const box of [scenario.holdDm, scenario.boxDm]) {
      out.push(vector('volume', [box], hold.volumeDm3(box)));
      out.push(vector('dimensions', [box], hold.formatDimensions(box)));
    }
    for (const next of [() => 0, () => TWO_POW_32 - 1, seededDraws(418)]) {
      out.push(randomVector('steps', [challenge], next, (rng) => hold.buildHoldSteps(challenge, rng)));
    }
    for (const step of ['space', 'weight', 'decision'] as const) {
      for (const answer of [challenge.volumeFit, challenge.weightCapacity + 1, challenge.weightCapacity - 1]) {
        out.push(vector('feedback', [challenge, step, answer], hold.explainWrongChoice(challenge, step, answer)));
      }
    }
  }
  return out;
}

function lockCases(): RuleVector[] {
  const out: RuleVector[] = [];
  for (const band of BANDS) {
    for (const next of challengeDraws()) {
      out.push(randomVector('generate', [band], next, (rng) => lock.generateFinalLock(band, rng).map(storyFields)));
    }
  }
  for (let marks = 0; marks <= lock.LOCK_FLOOD_MARKS + 1; marks++) {
    out.push(vector('flooded', [marks], lock.isLockFlooded(marks)));
  }
  return out;
}

function saveCases() {
  const initial = createInitialExpeditionState();
  const upper = createInitialExpeditionState(BANDS[1]);
  const played: PersistedExpeditionState = {
    ...upper,
    adaptive: { ...upper.adaptive, level: 3, streak: 1.5, hintsUsed: 4, solvedCount: 11 },
    coins: 321,
    respect: 72,
    maxCargoKg: 52,
    fuel: 19.5,
    maxFuel: 130,
    selectedItemIds: ['bussola_solar', 'sonda_fluvial'],
    boatPrepared: true,
    missionPhase: 'livre',
    completedPhases: ['fase1_porto', 'fase2_santuario'],
    upgrades: { engineLevel: 3, hullLevel: 2, sonarLevel: 3 },
    timeOfDay: 'manha',
    seals: { manaus: true, careiro: true, novo_airao: true, parintins: true },
    collectedPageIds: ['page_curupira'],
    collectedCrateIds: ['crate'],
    openedChestIds: ['chest'],
    clearedTrailIds: ['trail'],
    collectedForageIds: ['forage'],
    foodCount: 8,
    antidoteCount: 1,
    baitCount: 0,
    inventory: { fruit_acai: 0, fish_tucunare: 4 },
    gear: {
      rodLevel: 3, hasNet: true, hasMachete: true, hasStrongFlashlight: true,
      hasBoots: true, backpackLevel: 2,
    },
    visitedMunicipalities: ['manaus', 'careiro', 'novo_airao', 'parintins'],
    trackedMunicipality: 'parintins',
    heartAwakened: true,
    playerPosition: { x: 34.25, z: -57, mode: 'boat', yaw: 1.25 },
    tutorialSeen: true,
    story: {
      pendingStep: 'final_atlas',
      introSeen: true,
      atlasReceived: true,
      acelinoChoice: 'atalho',
      farolManausAceso: true,
      farolEncontroAceso: true,
      acelinoCareiroChoice: 'caminho_do_rio',
      farolCareiroAceso: true,
      farolNovoAiraoAceso: true,
      peixesSoltosComAIara: 3,
      farolItacoatiaraAceso: true,
      acelinoParintinsChoice: 'caminho_do_rio',
      farolParintinsAceso: true,
      finalLockOpened: true,
      historiaCompleta: false,
      manausHoldSolved: true,
    },
  };
  const { story: _story, upgrades: _upgrades, gear: _gear, ...old } = initial;
  const { finalLockOpened: _lock, pendingStep: _pending, ...oldStory } = played.story!;
  return [
    { name: 'default lower', input: initial, expected: restoreExpedition(initial) },
    { name: 'default upper', input: upper, expected: restoreExpedition(upper) },
    { name: 'full expedition', input: played, expected: restoreExpedition(played) },
    { name: 'optional position cleared', input: { ...played, playerPosition: null, tutorialSeen: false },
      expected: restoreExpedition({ ...played, playerPosition: null, tutorialSeen: false }) },
    { name: 'pre-story seals', input: { ...old, seals: played.seals, boatPrepared: true },
      expected: restoreExpedition({ ...old, seals: played.seals, boatPrepared: true }) },
    ...[
      { ...played, story: oldStory },
      { ...played, story: { ...oldStory, historiaCompleta: true } },
      { ...played, story: { ...oldStory, pendingStep: null } },
      { ...initial, ageProfile: 'mirim_5_8', coins: 55 },
    ].map((input, index) => ({
      name: `legacy expedition ${index + 1}`, input, expected: restoreExpedition(input),
    })),
  ];
}

function render(): string {
  const formats = [0, 1, 1.5, 2.25, 7, 10.5, 105, 112.5, 999.99, 1000, 1234.5, 1234567.891].map(
    (value) => ({ value, text: formatDecimalBR(value) }),
  );
  // One case per line keeps the diffs readable.
  const lines = (items: unknown[]) => items.map((item) => `    ${JSON.stringify(item)}`).join(',\n');
  return [
    '{',
    '  "source": "scripts/generateGodotGolden.ts",',
    `  "questions": [\n${lines(questionCases())}\n  ],`,
    `  "adaptive": [\n${lines(adaptiveCases())}\n  ],`,
    `  "formats": [\n${lines(formats)}\n  ],`,
    `  "economyTables": ${JSON.stringify(economyTables)},`,
    `  "economy": [\n${lines(economyCases())}\n  ],`,
    `  "missionTables": ${JSON.stringify(missionTables)},`,
    `  "mission": [\n${lines(missionCases())}\n  ],`,
    `  "storyTables": ${JSON.stringify(storyTables)},`,
    `  "story": [\n${lines(storyCases())}\n  ],`,
    `  "holdTables": ${JSON.stringify(holdTables)},`,
    `  "hold": [\n${lines(holdCases())}\n  ],`,
    `  "lockTables": ${JSON.stringify(lockTables)},`,
    `  "final lock": [\n${lines(lockCases())}\n  ],`,
    `  "save": [\n${lines(saveCases())}\n  ]`,
    '}',
    '',
  ].join('\n');
}

const content = render();
if (process.argv.includes('--check')) {
  if (readFileSync(OUTPUT, 'utf8') !== content) {
    console.error('Golden vectors are out of date: run npx tsx scripts/generateGodotGolden.ts');
    process.exit(1);
  }
  console.log('Golden vectors are up to date.');
} else {
  mkdirSync(dirname(OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, content);
  console.log(`Wrote ${OUTPUT}`);
}

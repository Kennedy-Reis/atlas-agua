import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyGrappleEscapePress,
  computeDefeatCargoPenalty,
  consumeAntidote,
  consumeFoodRation,
  evaluateWildlifeAI,
  MUNICIPALITY_BIOMES,
  tickSurvivalVitals,
  type SurvivalVitalsState,
} from './survivalLogic';

test('municipality biomes escalate difficulty and speed from Manaus to Parintins', () => {
  assert.equal(MUNICIPALITY_BIOMES.manaus.difficulty, 'facil');
  assert.equal(MUNICIPALITY_BIOMES.careiro.difficulty, 'medio');
  assert.equal(MUNICIPALITY_BIOMES.novo_airao.difficulty, 'dificil');
  assert.equal(MUNICIPALITY_BIOMES.parintins.difficulty, 'muito_dificil');
  assert.ok(MUNICIPALITY_BIOMES.manaus.speedMultiplier < MUNICIPALITY_BIOMES.careiro.speedMultiplier);
  assert.ok(MUNICIPALITY_BIOMES.careiro.speedMultiplier < MUNICIPALITY_BIOMES.novo_airao.speedMultiplier);
  assert.ok(MUNICIPALITY_BIOMES.novo_airao.speedMultiplier < MUNICIPALITY_BIOMES.parintins.speedMultiplier);
  assert.ok(MUNICIPALITY_BIOMES.novo_airao.extraFogDensity > 0.008);
  assert.equal(MUNICIPALITY_BIOMES.careiro.hasFloodedVarzea, true);
});

test('hunger decays over time and drains health once hunger reaches zero', () => {
  const start: SurvivalVitalsState = {
    health: 100,
    hunger: 1,
    energy: 80,
    poisoned: false,
    flashlightOn: false,
  };
  let cur = start;
  let starvingSeen = false;
  for (let i = 0; i < 30; i++) {
    const res = tickSurvivalVitals(cur, {
      dt: 0.2,
      isOnFoot: true,
      isMoving: true,
      isSprinting: false,
      isGrappled: false,
    });
    cur = res.vitals;
    if (res.starving) starvingSeen = true;
  }
  assert.equal(starvingSeen, true);
  assert.equal(cur.hunger, 0);
  assert.ok(cur.health < 100, 'health should drop when starving');
});

test('sprinting and flashlight drain energy, flashlight shuts off at zero, and rest recovers energy', () => {
  let state: SurvivalVitalsState = {
    health: 100,
    hunger: 80,
    energy: 3,
    poisoned: false,
    flashlightOn: true,
  };
  let autoOff = false;
  for (let i = 0; i < 5; i++) {
    const res = tickSurvivalVitals(state, {
      dt: 0.2,
      isOnFoot: true,
      isMoving: true,
      isSprinting: true,
      isGrappled: false,
    });
    state = res.vitals;
    if (res.flashlightAutoOff) autoOff = true;
  }
  assert.equal(autoOff, true);
  assert.equal(state.flashlightOn, false);
  assert.equal(state.energy, 0);

  // Resting recovers energy
  const rest = tickSurvivalVitals(state, {
    dt: 0.25,
    isOnFoot: true,
    isMoving: false,
    isSprinting: false,
    isGrappled: false,
  });
  assert.ok(rest.vitals.energy > 0);
});

test('poison drains health until antidote is consumed and food restores hunger and health', () => {
  const poisonedState: SurvivalVitalsState = {
    health: 70,
    hunger: 50,
    energy: 80,
    poisoned: true,
    flashlightOn: false,
  };
  const ticked = tickSurvivalVitals(poisonedState, {
    dt: 0.25,
    isOnFoot: true,
    isMoving: false,
    isSprinting: false,
    isGrappled: false,
  });
  assert.ok(ticked.vitals.health < 70);

  const cured = consumeAntidote(ticked.vitals, 2);
  assert.equal(cured.used, true);
  assert.equal(cured.antidoteCount, 1);
  assert.equal(cured.vitals.poisoned, false);

  const fed = consumeFoodRation(cured.vitals, 2);
  assert.equal(fed.used, true);
  assert.equal(fed.foodCount, 1);
  assert.ok(fed.vitals.hunger > cured.vitals.hunger);
  assert.ok(fed.vitals.health > cured.vitals.health);
});

test('jacare advances when player approaches and retreats when sprinting or flashlight hits it', () => {
  const approach = evaluateWildlifeAI({
    kind: 'jacare',
    distToPlayer: 8,
    distToHome: 2,
    playerSprinting: false,
    playerFlashlightOn: false,
    flashlightFacingAnimal: false,
    aggroMultiplier: 1,
    cooldownSec: 0,
    currentState: 'idle',
  });
  assert.equal(approach.nextState, 'advance');
  assert.equal(approach.warnLevel, 'danger');

  const flashed = evaluateWildlifeAI({
    kind: 'jacare',
    distToPlayer: 7,
    distToHome: 3,
    playerSprinting: false,
    playerFlashlightOn: true,
    flashlightFacingAnimal: true,
    aggroMultiplier: 1,
    cooldownSec: 0,
    currentState: 'advance',
  });
  assert.equal(flashed.nextState, 'retreat');
  assert.equal(flashed.repelledByLightOrRun, true);

  const sprinted = evaluateWildlifeAI({
    kind: 'jacare',
    distToPlayer: 6,
    distToHome: 3,
    playerSprinting: true,
    playerFlashlightOn: false,
    flashlightFacingAnimal: false,
    aggroMultiplier: 1,
    cooldownSec: 0,
    currentState: 'advance',
  });
  assert.equal(sprinted.nextState, 'retreat');
  assert.equal(sprinted.repelledByLightOrRun, true);
});

test('sucuri grapples close player and repeated key presses break free', () => {
  const grab = evaluateWildlifeAI({
    kind: 'sucuri',
    distToPlayer: 1.8,
    distToHome: 2,
    playerSprinting: false,
    playerFlashlightOn: false,
    flashlightFacingAnimal: false,
    aggroMultiplier: 1,
    cooldownSec: 0,
    currentState: 'advance',
  });
  assert.equal(grab.startGrapple, true);
  assert.equal(grab.nextState, 'grapple');

  let prog = 0;
  let escaped = false;
  for (let i = 0; i < 7; i++) {
    const res = applyGrappleEscapePress(prog, 'dificil');
    prog = res.nextProgress;
    escaped = res.escaped;
  }
  assert.equal(escaped, true);
  assert.equal(prog, 100);
});

test('jararaca inflicts venom on close strike and defeat drops non-essential cargo safely', () => {
  const bite = evaluateWildlifeAI({
    kind: 'jararaca',
    distToPlayer: 2.0,
    distToHome: 1,
    playerSprinting: false,
    playerFlashlightOn: false,
    flashlightFacingAnimal: false,
    aggroMultiplier: 1,
    cooldownSec: 0,
    currentState: 'advance',
  });
  assert.equal(bite.inflictPoison, true);
  assert.ok(bite.inflictBiteDamage > 0);

  const penalty = computeDefeatCargoPenalty({
    selectedItemIds: ['bussola_solar', 'sonda_fluvial', 'cesta_farinha'],
    essentialItemIds: ['bussola_solar', 'sonda_fluvial', 'lanterna_igapo'],
    coins: 200,
    foodCount: 3,
  });
  assert.equal(penalty.lostItemId, 'cesta_farinha');
  assert.deepEqual(penalty.selectedItemIds, ['bussola_solar', 'sonda_fluvial']);
  assert.equal(penalty.lostCoins, 40);
  assert.equal(penalty.coins, 160);
  assert.equal(penalty.foodCount, 2);
});

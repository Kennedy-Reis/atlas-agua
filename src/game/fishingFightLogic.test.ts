import test from 'node:test';
import assert from 'node:assert/strict';
import { TRADE_ITEMS } from './economyLogic';
import {
  createInitialFightState,
  evaluateFightCatchOutcome,
  getFishVisualSpec,
  getRodMaxRedZoneSec,
  stepFishingFight,
} from './fishingFightLogic';

test('larger species like Pirarucu and Tambaqui have larger 3D scale and stronger pull than Jaraqui', () => {
  const jaraqui = getFishVisualSpec('fish_jaraqui');
  const tambaqui = getFishVisualSpec('fish_tambaqui');
  const pirarucu = getFishVisualSpec('fish_pirarucu');

  assert.ok(pirarucu.scale > tambaqui.scale);
  assert.ok(tambaqui.scale > jaraqui.scale);
  assert.ok(pirarucu.pullStrength > tambaqui.pullStrength);
  assert.ok(tambaqui.pullStrength > jaraqui.pullStrength);
  assert.ok(pirarucu.startDistanceM > jaraqui.startDistanceM);
});

test('holding Space reels fish closer and raises tension while releasing eases tension', () => {
  const initial = createInitialFightState(TRADE_ITEMS.fish_tucunare, 1);
  // Step while reeling during rest
  let state = { ...initial, fishPulling: false, surgeTimerSec: 5, tension: 35 };
  for (let i = 0; i < 10; i++) {
    state = stepFishingFight(state, 0.05, true, 1, false, () => 0.99).state;
  }
  assert.ok(state.distanceM < initial.distanceM, 'fish should move closer while reeling');
  assert.ok(state.tension > 35, 'tension should increase while reeling');
  assert.ok(state.reelAngle > 0, 'reel crank angle should spin while reeling');

  const tensionAfterReel = state.tension;
  for (let i = 0; i < 10; i++) {
    state = stepFishingFight(state, 0.05, false, 1, false, () => 0.99).state;
  }
  assert.ok(state.tension < tensionAfterReel, 'tension should decrease when releasing Space');
});

test('staying too long in red tension snaps the line and upgraded rod endures longer', () => {
  assert.ok(getRodMaxRedZoneSec(3) > getRodMaxRedZoneSec(2));
  assert.ok(getRodMaxRedZoneSec(2) > getRodMaxRedZoneSec(1));

  let lv1 = {
    ...createInitialFightState(TRADE_ITEMS.fish_pirarucu, 1),
    fishPulling: true,
    surgeTimerSec: 10,
    tension: 92,
  };
  let lv3 = {
    ...createInitialFightState(TRADE_ITEMS.fish_pirarucu, 3),
    fishPulling: true,
    surgeTimerSec: 10,
    tension: 92,
  };

  for (let i = 0; i < 32; i++) {
    lv1 = stepFishingFight(lv1, 0.05, true, 1, false, () => 0.99).state;
    lv3 = stepFishingFight(lv3, 0.05, true, 3, false, () => 0.99).state;
  }

  assert.equal(lv1.phase, 'escaped');
  assert.equal(lv1.escapeReason, 'snapped');
  assert.equal(lv3.phase, 'fighting', 'Level 3 rod should still hold while Level 1 snapped');
});

test('letting line go completely slack for too long causes the fish to escape', () => {
  let state = {
    ...createInitialFightState(TRADE_ITEMS.fish_jaraqui, 1),
    fishPulling: false,
    surgeTimerSec: 10,
    tension: 2,
  };
  for (let i = 0; i < 70; i++) {
    state = stepFishingFight(state, 0.05, false, 1, false, () => 0.99).state;
    if (state.phase !== 'fighting') break;
  }
  assert.equal(state.phase, 'escaped');
  assert.equal(state.escapeReason, 'slack');
});

test('reeling fish all the way in lands a catch and clean control with Rede grants bonus fish', () => {
  // Jaraqui adulto (25 cm, sem defeso): pode ficar, rede pode duplicar.
  let state = {
    ...createInitialFightState(TRADE_ITEMS.fish_jaraqui, 2, () => 0.9),
    fishPulling: false,
    surgeTimerSec: 10,
    distanceM: 2.2,
    tension: 40,
    sizeCm: 25,
  };
  for (let i = 0; i < 20; i++) {
    state = stepFishingFight(state, 0.05, true, 2, true, () => 0.99).state;
    if (state.phase !== 'fighting') break;
  }
  assert.equal(state.phase, 'caught');
  assert.equal(state.cleanCaptureBonus, true);
});

test('peixe protegido fisgado deve ser solto com recompensa, e rede não duplica', () => {
  // Pirarucu: sempre soltura (só manejo autorizado), mesmo gigante.
  const pirarucuState = {
    ...createInitialFightState(TRADE_ITEMS.fish_pirarucu, 3, () => 0.9),
    sizeCm: 190,
  };
  const pirarucuOutcome = evaluateFightCatchOutcome(pirarucuState, 6);
  assert.equal(pirarucuOutcome.mustRelease, true);
  assert.equal(pirarucuOutcome.canSell, false);
  assert.ok(pirarucuOutcome.releaseReward.coins > 0);
  assert.match(pirarucuOutcome.educationalMessage, /manejo/);

  // Tambaqui em dezembro (defeso) e tambaqui pequeno em junho: soltar.
  const tambaquiState = {
    ...createInitialFightState(TRADE_ITEMS.fish_tambaqui, 2, () => 0.9),
    sizeCm: 65,
  };
  assert.equal(evaluateFightCatchOutcome(tambaquiState, 12).reason, 'defeso');
  assert.equal(evaluateFightCatchOutcome({ ...tambaquiState, sizeCm: 40 }, 6).reason, 'undersized');
  assert.equal(evaluateFightCatchOutcome(tambaquiState, 6).canKeep, true);

  // Ao fisgar, o passo devolve o destino do peixe para a tela mostrar.
  let state = {
    ...createInitialFightState(TRADE_ITEMS.fish_pirarucu, 3, () => 0.9),
    fishPulling: false,
    surgeTimerSec: 10,
    distanceM: 1.6,
    tension: 40,
    sizeCm: 190,
  };
  let outcome = null;
  for (let i = 0; i < 20; i++) {
    const res = stepFishingFight(state, 0.05, true, 3, true, () => 0.99);
    state = res.state;
    if (res.catchOutcome) outcome = res.catchOutcome;
    if (state.phase !== 'fighting') break;
  }
  assert.equal(state.phase, 'caught');
  assert.equal(state.cleanCaptureBonus, false, 'rede não duplica pirarucu');
  assert.equal(outcome?.mustRelease, true);
});

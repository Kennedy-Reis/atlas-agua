import test from 'node:test';
import assert from 'node:assert/strict';
import { TRADE_ITEMS } from './economyLogic';
import {
  createInitialFightState,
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
  let state = {
    ...createInitialFightState(TRADE_ITEMS.fish_matrinxa, 2),
    fishPulling: false,
    surgeTimerSec: 10,
    distanceM: 2.2,
    tension: 40,
  };
  for (let i = 0; i < 20; i++) {
    state = stepFishingFight(state, 0.05, true, 2, true, () => 0.99).state;
    if (state.phase !== 'fighting') break;
  }
  assert.equal(state.phase, 'caught');
  assert.equal(state.cleanCaptureBonus, true);
});

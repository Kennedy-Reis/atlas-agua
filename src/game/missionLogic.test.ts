import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyUpgradePurchase,
  canPurchaseUpgrade,
  computeBoatStats,
  computeWantedStars,
  getMissionStart,
  getMissionTargets,
  getMissionWaypoints,
  getNextMissionPhase,
  getPhaseAfterGuardianSeal,
  getPursuerSetup,
  getRankTitle,
  MISSION_PHASES,
  PHASE_SEQUENCE,
} from './missionLogic';
import {
  generateCobraGrandeQuestions,
  generateCurupiraFootprints,
  generateIaraCrystals,
  updateAdaptiveState,
} from '../data/mathEngine';

test('mission phase progression follows the 5-chapter story order to free roam', () => {
  assert.equal(getNextMissionPhase('fase1_porto'), 'fase1_corrida');
  assert.equal(getNextMissionPhase('fase1_corrida'), 'fase2_interceptar');
  assert.equal(getNextMissionPhase('fase2_santuario'), 'fase3_bloqueio');
  assert.equal(getNextMissionPhase('fase4_comboio'), 'fase5_megadraga');
  assert.equal(getNextMissionPhase('fase5_coracao'), 'livre');
  assert.equal(getNextMissionPhase('livre'), 'livre');
  assert.equal(PHASE_SEQUENCE.length, 10);
});

test('guardian seal completion advances campaign to the next chapter action phase', () => {
  assert.equal(getPhaseAfterGuardianSeal('fase2_santuario', 'careiro'), 'fase3_bloqueio');
  assert.equal(getPhaseAfterGuardianSeal('fase3_santuario', 'novo_airao'), 'fase4_comboio');
  assert.equal(getPhaseAfterGuardianSeal('fase5_coracao', 'parintins'), 'livre');
});

test('boat upgrade purchase validates funds, deducts coins, and caps at level 3', () => {
  const startUpgrades = { engineLevel: 1 as const, hullLevel: 1 as const, sonarLevel: 1 as const };
  const tooPoor = canPurchaseUpgrade(100, startUpgrades, 'engineLevel');
  assert.equal(tooPoor.allowed, false);
  assert.equal(tooPoor.cost, 140);

  const buy1 = applyUpgradePurchase(200, startUpgrades, 'engineLevel');
  assert.equal(buy1.purchased, true);
  assert.equal(buy1.coins, 60);
  assert.equal(buy1.upgrades.engineLevel, 2);

  const buy2 = applyUpgradePurchase(400, buy1.upgrades, 'engineLevel');
  assert.equal(buy2.purchased, true);
  assert.equal(buy2.coins, 120);
  assert.equal(buy2.upgrades.engineLevel, 3);

  const capped = applyUpgradePurchase(999, buy2.upgrades, 'engineLevel');
  assert.equal(capped.purchased, false);
  assert.equal(capped.upgrades.engineLevel, 3);
});

test('boat stats scale with engine, hull, and sonar upgrades', () => {
  const lvl1 = computeBoatStats({ engineLevel: 1, hullLevel: 1, sonarLevel: 1 }, 0.5);
  const lvl3 = computeBoatStats({ engineLevel: 3, hullLevel: 3, sonarLevel: 3 }, 0.5);
  assert.ok(lvl3.maxSpeed > lvl1.maxSpeed);
  assert.ok(lvl3.maxHullHp > lvl1.maxHullHp);
  assert.ok(lvl3.sonarRadius > lvl1.sonarRadius);
  assert.ok(lvl3.sonarCooldownSec < lvl1.sonarCooldownSec);
});

test('wanted stars escalate during chases and convoy missions', () => {
  assert.equal(computeWantedStars('fase1_porto', 0, 0), 0);
  assert.equal(computeWantedStars('fase2_interceptar', 1, 0), 1);
  assert.equal(computeWantedStars('fase2_interceptar', 1, 3), 2);
  assert.equal(computeWantedStars('fase4_comboio', 0, 0), 3);
  assert.equal(computeWantedStars('fase5_megadraga', 0, 0), 3);
});

test('action phases expose deterministic waypoints and targets matching targetCount', () => {
  assert.equal(getMissionWaypoints('fase1_corrida').length, MISSION_PHASES.fase1_corrida.targetCount);
  assert.equal(getMissionWaypoints('fase4_comboio').length, MISSION_PHASES.fase4_comboio.targetCount);
  assert.equal(getMissionTargets('fase2_interceptar').length, MISSION_PHASES.fase2_interceptar.targetCount);
  assert.equal(getMissionTargets('fase3_bloqueio').length, MISSION_PHASES.fase3_bloqueio.targetCount);
  assert.equal(getMissionTargets('fase5_megadraga').length, MISSION_PHASES.fase5_megadraga.targetCount);
});

test('the story chase has 6 gates, 60 seconds and two boats, outside the replayable campaign', () => {
  const chase = MISSION_PHASES.itacoatiara_chase;
  assert.equal(chase.targetCount, 6);
  assert.equal(chase.timeLimitSec, 60);
  assert.equal(getMissionWaypoints('itacoatiara_chase').length, chase.targetCount);
  assert.equal(getPursuerSetup('itacoatiara_chase')?.starts.length, 2);
  assert.ok(getMissionStart('itacoatiara_chase'));
  assert.deepEqual([chase.rewardCoins, chase.rewardRespect], [40, 80]);
  assert.ok(!PHASE_SEQUENCE.includes('itacoatiara_chase'));
  assert.equal(computeWantedStars('itacoatiara_chase', 0, 0), 2);
});

test('only the phases with a chase have pursuers', () => {
  const hunted = (Object.keys(MISSION_PHASES) as Array<keyof typeof MISSION_PHASES>).filter(
    (phase) => getPursuerSetup(phase) !== null,
  );
  assert.deepEqual(hunted, ['fase3_bloqueio', 'fase4_comboio', 'itacoatiara_chase']);
});

test('rank titles progress smoothly with respect', () => {
  assert.equal(getRankTitle(0), 'Explorador Iniciante');
  assert.equal(getRankTitle(200), 'Navegador das Águas');
  assert.equal(getRankTitle(1600), 'Lenda do Amazonas');
});

test('adaptive math engine generates valid challenges and adapts level', () => {
  const qs = generateCobraGrandeQuestions('cartografo_9_11', 2);
  assert.equal(qs.length, 3);
  qs.forEach((q) => {
    assert.ok(q.options.some((o) => o.id === q.correctOptionId));
  });

  const fp = generateCurupiraFootprints('naturalista_12_14', 3);
  assert.equal(fp.footprintSequence.length, fp.correctRealSequence.length);

  const crystals = generateIaraCrystals('cartografo_9_11', 1);
  assert.equal(crystals.length, 3);

  const next = updateAdaptiveState(
    { profile: 'cartografo_9_11', level: 2, streak: 1, mistakes: 0, hintsUsed: 0, solvedCount: 1 },
    true,
    false,
  );
  assert.equal(next.level, 3);
});

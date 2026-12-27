import type { TradeItemId } from '../types/game';
import {
  evaluateCatchLegality,
  rollFishSizeCm,
  type CatchLegality,
  type TradeItemMeta,
} from './economyLogic';

export {
  evaluateCatchLegality,
  getConservationReward,
  isInDefeso,
  rollFishSizeCm,
  FISH_CONSERVATION_RULES,
  type CatchLegality,
} from './economyLogic';

export type FishingScenePhase =
  | 'ready'
  | 'casting'
  | 'waiting'
  | 'bite'
  | 'fighting'
  | 'caught'
  | 'escaped';

export type FishingEscapeReason = 'snapped' | 'slack' | null;

export interface FishSpeciesVisualSpec {
  fishId: TradeItemId;
  bodyColor: number;
  bellyColor: number;
  finColor: number;
  accentColor: number;
  scale: number; // Overall 3D length/size multiplier
  heightRatio: number; // Body height vs length (Tambaqui = tall disc, Pirarucu = sleek giant)
  startDistanceM: number;
  pullStrength: number; // 1.0 (Jaraqui) .. 2.35 (Pirarucu)
  reelResistance: number; // Scales how slowly the fish comes in
  surgeDurationSec: number;
  restDurationSec: number;
  jumpChancePerSec: number;
}

export const FISH_SPECIES_SPECS: Record<string, FishSpeciesVisualSpec> = {
  fish_jaraqui: {
    fishId: 'fish_jaraqui',
    bodyColor: 0xc8d7df,
    bellyColor: 0xf0f4f7,
    finColor: 0x262c30,
    accentColor: 0xe69c35, // Iconic black-white-amber striped tail jaraqui
    scale: 0.78,
    heightRatio: 1.05,
    startDistanceM: 10.5,
    pullStrength: 0.92,
    reelResistance: 0.85,
    surgeDurationSec: 1.1,
    restDurationSec: 1.9,
    jumpChancePerSec: 0.25,
  },
  fish_matrinxa: {
    fishId: 'fish_matrinxa',
    bodyColor: 0x8fb8bd,
    bellyColor: 0xe9f0ef,
    finColor: 0xd66b2d,
    accentColor: 0x3b6169,
    scale: 0.95,
    heightRatio: 0.95,
    startDistanceM: 12.0,
    pullStrength: 1.15,
    reelResistance: 1.0,
    surgeDurationSec: 1.3,
    restDurationSec: 1.65,
    jumpChancePerSec: 0.42, // Matrinxã is agile and leaps often
  },
  fish_tucunare: {
    fishId: 'fish_tucunare',
    bodyColor: 0xcfb034,
    bellyColor: 0xf4df8c,
    finColor: 0xc95224,
    accentColor: 0x27361d, // Peacock bass vertical bars + tail ocellus
    scale: 1.18,
    heightRatio: 1.02,
    startDistanceM: 13.8,
    pullStrength: 1.48,
    reelResistance: 1.18,
    surgeDurationSec: 1.65,
    restDurationSec: 1.45,
    jumpChancePerSec: 0.55,
  },
  fish_tambaqui: {
    fishId: 'fish_tambaqui',
    bodyColor: 0x5c6d63,
    bellyColor: 0x2a332d,
    finColor: 0x3d4841,
    accentColor: 0xa89259, // Broad olive-slate disc body
    scale: 1.42,
    heightRatio: 1.38,
    startDistanceM: 15.5,
    pullStrength: 1.85,
    reelResistance: 1.45,
    surgeDurationSec: 2.0,
    restDurationSec: 1.35,
    jumpChancePerSec: 0.34,
  },
  fish_pirarucu: {
    fishId: 'fish_pirarucu',
    bodyColor: 0x4b5c3e,
    bellyColor: 0xa69d7e,
    finColor: 0xc22b23, // Legendary crimson-red tail scales of the Pirarucu!
    accentColor: 0xd93829,
    scale: 1.92,
    heightRatio: 0.76,
    startDistanceM: 18.2,
    pullStrength: 2.3,
    reelResistance: 1.72,
    surgeDurationSec: 2.35,
    restDurationSec: 1.25,
    jumpChancePerSec: 0.48,
  },
};

export function getFishVisualSpec(fishId: TradeItemId): FishSpeciesVisualSpec {
  return FISH_SPECIES_SPECS[fishId] ?? FISH_SPECIES_SPECS.fish_jaraqui;
}

export interface FishingFightState {
  phase: FishingScenePhase;
  fish: TradeItemMeta;
  spec: FishSpeciesVisualSpec;
  startDistanceM: number;
  distanceM: number;
  lateralOffset: number; // -4.5 .. +4.5 m perpendicular to cast axis
  lateralTarget: number;
  fishPulling: boolean;
  surgeTimerSec: number;
  jumpPhase: number; // 0 = underwater, (0..1] = parabolic leap out of water
  jumpHeightM: number;
  tension: number; // 0..100
  redZoneSec: number;
  maxRedZoneSec: number;
  slackSec: number;
  maxSlackSec: number;
  rodBend: number; // 0..1
  reelAngle: number; // radians
  escapeReason: FishingEscapeReason;
  cleanCaptureBonus: boolean; // True when landed without heavy red-zone strain (triggers Rede 2x)
  totalRedZoneAccumSec: number;
  elapsedFightSec: number;
  /** Tamanho sorteado do peixe (cm), para checar tamanho mínimo/defeso. */
  sizeCm: number;
}

export function getRodMaxRedZoneSec(rodLevel: 1 | 2 | 3): number {
  if (rodLevel === 3) return 2.55;
  if (rodLevel === 2) return 1.95;
  return 1.4;
}

export function getRodTensionControlFactor(rodLevel: 1 | 2 | 3): number {
  // Better rods absorb fish spikes & reel smoothly with lower tension gain
  if (rodLevel === 3) return 0.72;
  if (rodLevel === 2) return 0.86;
  return 1.0;
}

export function getRodReelSpeedBonus(rodLevel: 1 | 2 | 3): number {
  if (rodLevel === 3) return 1.38;
  if (rodLevel === 2) return 1.18;
  return 1.0;
}

export function createInitialFightState(
  fish: TradeItemMeta,
  rodLevel: 1 | 2 | 3,
  rng: () => number = Math.random,
): FishingFightState {
  const spec = getFishVisualSpec(fish.id);
  return {
    phase: 'fighting',
    fish,
    spec,
    startDistanceM: spec.startDistanceM,
    distanceM: spec.startDistanceM,
    lateralOffset: 0,
    lateralTarget: 2.2,
    fishPulling: true,
    surgeTimerSec: spec.surgeDurationSec * 0.75,
    jumpPhase: 0,
    jumpHeightM: 0,
    tension: 38,
    redZoneSec: 0,
    maxRedZoneSec: getRodMaxRedZoneSec(rodLevel),
    slackSec: 0,
    maxSlackSec: 3.1,
    rodBend: 0.45,
    reelAngle: 0,
    escapeReason: null,
    cleanCaptureBonus: false,
    totalRedZoneAccumSec: 0,
    elapsedFightSec: 0,
    sizeCm: rollFishSizeCm(fish.id, rng),
  };
}

/**
 * Destino do peixe ao fim da briga: ficar/vender ou soltar (defeso,
 * tamanho mínimo, pirarucu só de manejo) ganhando recompensa de
 * conservação. A tela de pesca deve mostrar `educationalMessage` e, se
 * `mustRelease`, creditar `releaseReward` em vez de pôr o peixe na mochila.
 */
export function evaluateFightCatchOutcome(
  state: FishingFightState,
  month?: number,
): CatchLegality {
  return evaluateCatchLegality(state.fish.id, { month, sizeCm: state.sizeCm });
}

export interface FightStepResult {
  state: FishingFightState;
  justJumped: boolean;
  justStartedSurge: boolean;
  /** Preenchido no passo em que o peixe é fisgado: ficar ou soltar. */
  catchOutcome: CatchLegality | null;
}

/**
 * Advances the 3D fishing fight simulation by dt seconds.
 * Pure & deterministic (accepts optional rng01 for testing).
 */
export function stepFishingFight(
  prev: FishingFightState,
  dt: number,
  isReeling: boolean,
  rodLevel: 1 | 2 | 3,
  hasNet: boolean,
  rng01: () => number = Math.random,
): FightStepResult {
  if (prev.phase !== 'fighting') {
    return { state: prev, justJumped: false, justStartedSurge: false, catchOutcome: null };
  }

  const clampedDt = Math.min(Math.max(dt, 0), 0.1);
  const spec = prev.spec;
  const rodControl = getRodTensionControlFactor(rodLevel);
  const rodSpeed = getRodReelSpeedBonus(rodLevel);

  let fishPulling = prev.fishPulling;
  let surgeTimerSec = prev.surgeTimerSec - clampedDt;
  let lateralTarget = prev.lateralTarget;
  let justStartedSurge = false;

  if (surgeTimerSec <= 0) {
    fishPulling = !fishPulling;
    if (fishPulling) {
      justStartedSurge = true;
      surgeTimerSec = spec.surgeDurationSec * (0.8 + rng01() * 0.4);
      // Dart decisively to the opposite side when surging
      const side = prev.lateralOffset >= 0 ? -1 : 1;
      lateralTarget = side * (2.2 + rng01() * 2.1);
    } else {
      surgeTimerSec = spec.restDurationSec * (0.85 + rng01() * 0.3);
      lateralTarget = (rng01() - 0.5) * 2.2;
    }
  }

  // Smooth lateral swimming
  const swimSpeed = fishPulling ? 2.6 * Math.sqrt(spec.pullStrength) : 1.15;
  const latDiff = lateralTarget - prev.lateralOffset;
  const lateralStep = Math.sign(latDiff) * Math.min(Math.abs(latDiff), swimSpeed * clampedDt);
  const lateralOffset = Math.max(-4.4, Math.min(4.4, prev.lateralOffset + lateralStep));

  // Occasional dramatic leap out of the water!
  let jumpPhase = prev.jumpPhase;
  let jumpHeightM = prev.jumpHeightM;
  let justJumped = false;
  if (jumpPhase > 0) {
    jumpPhase += clampedDt * 1.45;
    if (jumpPhase >= 1) {
      jumpPhase = 0;
      jumpHeightM = 0;
    } else {
      jumpHeightM = Math.sin(jumpPhase * Math.PI) * (1.25 + spec.scale * 0.55);
    }
  } else if (fishPulling && prev.distanceM > 3.2 && rng01() < spec.jumpChancePerSec * clampedDt) {
    jumpPhase = 0.01;
    jumpHeightM = 0.1;
    justJumped = true;
  }

  // Tension physics
  let tension = prev.tension;
  if (isReeling) {
    const reelGain = (fishPulling ? 36 * spec.pullStrength : 16 * Math.sqrt(spec.pullStrength)) * rodControl;
    const jumpExtra = jumpPhase > 0 ? 14 * rodControl : 0;
    tension += (reelGain + jumpExtra) * clampedDt;
  } else {
    // Releasing eases tension smoothly (slower while fish is actively surging)
    const easeRate = fishPulling ? 24 : 38;
    tension -= easeRate * clampedDt;
  }
  tension = Math.max(0, Math.min(100, tension));

  // Distance physics
  let distanceM = prev.distanceM;
  if (isReeling) {
    const basePullIn = fishPulling ? 2.15 : 5.2;
    const pullIn = (basePullIn * rodSpeed) / spec.reelResistance;
    distanceM = Math.max(0.8, distanceM - pullIn * clampedDt);
  } else if (fishPulling) {
    // Fish takes some line out while surging if player lets go
    const lineOut = 1.15 * spec.pullStrength * rodControl;
    distanceM = Math.min(spec.startDistanceM + 3.5, distanceM + lineOut * clampedDt);
  }

  // Red zone (line snapping) & Slack (hook shake-off) timers
  let redZoneSec = prev.redZoneSec;
  let totalRedZoneAccumSec = prev.totalRedZoneAccumSec;
  if (tension >= 86) {
    redZoneSec += clampedDt;
    totalRedZoneAccumSec += clampedDt;
  } else {
    redZoneSec = Math.max(0, redZoneSec - clampedDt * 1.35);
  }

  let slackSec = prev.slackSec;
  if (tension <= 7 && !isReeling) {
    slackSec += clampedDt;
  } else {
    slackSec = Math.max(0, slackSec - clampedDt * 2.2);
  }

  // Visual kinematics
  const targetBend = Math.min(1, 0.14 + (tension / 100) * 0.78 + (fishPulling ? 0.12 : 0));
  const rodBend = prev.rodBend + (targetBend - prev.rodBend) * Math.min(1, clampedDt * 10);
  const reelAngle = prev.reelAngle + (isReeling ? clampedDt * 15.5 : 0);

  // Check outcomes
  let phase: FishingScenePhase = 'fighting';
  let escapeReason: FishingEscapeReason = null;
  let cleanCaptureBonus = false;

  if (redZoneSec >= prev.maxRedZoneSec) {
    phase = 'escaped';
    escapeReason = 'snapped';
  } else if (slackSec >= prev.maxSlackSec) {
    phase = 'escaped';
    escapeReason = 'slack';
  } else if (distanceM <= 1.35) {
    phase = 'caught';
    // Rede não duplica peixe que deve ser solto (defeso/pequeno/pirarucu).
    cleanCaptureBonus =
      hasNet && totalRedZoneAccumSec < 0.75 && evaluateFightCatchOutcome(prev).canKeep;
  }

  return {
    state: {
      ...prev,
      phase,
      distanceM,
      lateralOffset,
      lateralTarget,
      fishPulling,
      surgeTimerSec,
      jumpPhase,
      jumpHeightM,
      tension,
      redZoneSec,
      slackSec,
      rodBend,
      reelAngle,
      escapeReason,
      cleanCaptureBonus,
      totalRedZoneAccumSec,
      elapsedFightSec: prev.elapsedFightSec + clampedDt,
    },
    justJumped,
    justStartedSurge,
    catchOutcome: phase === 'caught' ? evaluateFightCatchOutcome(prev) : null,
  };
}

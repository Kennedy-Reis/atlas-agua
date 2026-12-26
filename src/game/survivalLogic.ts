import type {
  BiomeDifficulty,
  MunicipalityBiomeConfig,
  MunicipalityId,
  WildlifeKind,
} from '../types/game';

export const MUNICIPALITY_BIOMES: Record<MunicipalityId, MunicipalityBiomeConfig> = {
  manaus: {
    municipality: 'manaus',
    difficulty: 'facil',
    difficultyLabel: 'Fácil · Tutorial',
    biomeTitle: 'Trilhas Sinalizadas do Rio Negro',
    hazardSummary: 'Poucos animais · Trilhas marcadas com lanternas',
    forestCenter: [2, -22],
    forestRadius: 20,
    speedMultiplier: 0.78,
    aggroMultiplier: 0.85,
    extraFogDensity: 0,
    hasFloodedVarzea: false,
  },
  careiro: {
    municipality: 'careiro',
    difficulty: 'medio',
    difficultyLabel: 'Médio · Várzea Alagada',
    biomeTitle: 'Várzea Alagada do Solimões',
    hazardSummary: 'Alagados rasos · Jacarés nas margens',
    forestCenter: [-98, 74],
    forestRadius: 25,
    speedMultiplier: 1.0,
    aggroMultiplier: 1.0,
    extraFogDensity: 0.0008,
    hasFloodedVarzea: true,
  },
  novo_airao: {
    municipality: 'novo_airao',
    difficulty: 'dificil',
    difficultyLabel: 'Difícil · Mata Fechada',
    biomeTitle: 'Mata Fechada & Neblina de Anavilhanas',
    hazardSummary: 'Neblina densa · Sucuris e Jararacas',
    forestCenter: [-86, -94],
    forestRadius: 26,
    speedMultiplier: 1.15,
    aggroMultiplier: 1.12,
    extraFogDensity: 0.0115,
    hasFloodedVarzea: false,
  },
  parintins: {
    municipality: 'parintins',
    difficulty: 'muito_dificil',
    difficultyLabel: 'Muito Difícil · Selva Brava',
    biomeTitle: 'Selva Profunda de Tupinambarana',
    hazardSummary: 'Todos os perigos juntos e mais rápidos',
    forestCenter: [106, 28],
    forestRadius: 27,
    speedMultiplier: 1.38,
    aggroMultiplier: 1.25,
    extraFogDensity: 0.0052,
    hasFloodedVarzea: true,
  },
};

export interface SurvivalVitalsState {
  health: number; // 0..100
  hunger: number; // 0..100
  energy: number; // 0..100
  poisoned: boolean;
  flashlightOn: boolean;
}

export interface SurvivalTickInput {
  dt: number;
  isOnFoot: boolean;
  isMoving: boolean;
  isSprinting: boolean;
  isGrappled: boolean;
  hasStrongFlashlight?: boolean;
}

export interface SurvivalTickResult {
  vitals: SurvivalVitalsState;
  starving: boolean;
  died: boolean;
  flashlightAutoOff: boolean;
}

export function tickSurvivalVitals(
  current: SurvivalVitalsState,
  input: SurvivalTickInput,
): SurvivalTickResult {
  const dt = Math.max(0, Math.min(input.dt, 0.25));
  let { health, hunger, energy, poisoned, flashlightOn } = current;
  let flashlightAutoOff = false;

  // Hunger steadily drops over time; slightly faster while sprinting on foot
  const hungerRate = input.isOnFoot
    ? input.isSprinting && input.isMoving
      ? 1.55
      : input.isMoving
        ? 0.95
        : 0.55
    : 0.35;
  hunger = Math.max(0, hunger - hungerRate * dt);

  // Energy management (sprint & flashlight drain; regenerates when not draining)
  let drainingEnergy = false;
  if (input.isOnFoot && input.isSprinting && input.isMoving) {
    energy = Math.max(0, energy - 19 * dt);
    drainingEnergy = true;
  }
  if (input.isOnFoot && flashlightOn) {
    const drainRate = input.hasStrongFlashlight ? 2.6 : 5.5;
    energy = Math.max(0, energy - drainRate * dt);
    drainingEnergy = true;
    if (energy <= 0.5) {
      flashlightOn = false;
      flashlightAutoOff = true;
    }
  }
  if (!drainingEnergy) {
    const regenRate = hunger > 25 ? 16 : 8.5;
    energy = Math.min(100, energy + regenRate * dt);
  }

  // Health drains if starving (hunger == 0), poisoned (jararaca), or grappled (sucuri)
  const starving = hunger <= 0.01;
  if (starving) {
    health = Math.max(0, health - 4.2 * dt);
  }
  if (poisoned) {
    health = Math.max(0, health - 3.6 * dt);
  }
  if (input.isGrappled) {
    health = Math.max(0, health - 6.5 * dt);
  }

  return {
    vitals: {
      health,
      hunger,
      energy,
      poisoned,
      flashlightOn,
    },
    starving,
    died: health <= 0.01,
    flashlightAutoOff,
  };
}

export function consumeFoodRation(
  vitals: SurvivalVitalsState,
  foodCount: number,
): { vitals: SurvivalVitalsState; foodCount: number; used: boolean } {
  if (foodCount <= 0) return { vitals, foodCount, used: false };
  if (vitals.hunger >= 98 && vitals.health >= 98) {
    return { vitals, foodCount, used: false };
  }
  return {
    vitals: {
      ...vitals,
      hunger: Math.min(100, vitals.hunger + 45),
      health: Math.min(100, vitals.health + 22),
      energy: Math.min(100, vitals.energy + 18),
    },
    foodCount: foodCount - 1,
    used: true,
  };
}

export function consumeAntidote(
  vitals: SurvivalVitalsState,
  antidoteCount: number,
): { vitals: SurvivalVitalsState; antidoteCount: number; used: boolean } {
  if (antidoteCount <= 0 || !vitals.poisoned) {
    return { vitals, antidoteCount, used: false };
  }
  return {
    vitals: {
      ...vitals,
      poisoned: false,
      health: Math.min(100, vitals.health + 15),
    },
    antidoteCount: antidoteCount - 1,
    used: true,
  };
}

export interface DefeatPenaltyInput {
  selectedItemIds: string[];
  essentialItemIds: string[];
  coins: number;
  foodCount: number;
}

export interface DefeatPenaltyResult {
  selectedItemIds: string[];
  coins: number;
  foodCount: number;
  lostItemId: string | null;
  lostCoins: number;
  lostFood: number;
}

export function computeDefeatCargoPenalty(input: DefeatPenaltyInput): DefeatPenaltyResult {
  const nonEssential = input.selectedItemIds.filter(
    (id) => !input.essentialItemIds.includes(id),
  );
  let lostItemId: string | null = null;
  let nextItems = [...input.selectedItemIds];

  if (nonEssential.length > 0) {
    lostItemId = nonEssential[nonEssential.length - 1];
    nextItems = nextItems.filter((id) => id !== lostItemId);
  }

  const lostCoins = Math.min(input.coins, Math.max(10, Math.round(input.coins * 0.2)));
  const lostFood = input.foodCount > 1 ? 1 : 0;

  return {
    selectedItemIds: nextItems,
    coins: Math.max(0, input.coins - lostCoins),
    foodCount: Math.max(0, input.foodCount - lostFood),
    lostItemId,
    lostCoins,
    lostFood,
  };
}

export type WildlifeBehaviorState =
  | 'idle'
  | 'advance'
  | 'retreat'
  | 'grapple'
  | 'cooldown';

export interface WildlifeDecisionInput {
  kind: WildlifeKind;
  distToPlayer: number;
  distToHome: number;
  playerSprinting: boolean;
  playerFlashlightOn: boolean;
  flashlightFacingAnimal: boolean;
  aggroMultiplier: number;
  cooldownSec: number;
  currentState: WildlifeBehaviorState;
}

export interface WildlifeDecision {
  nextState: WildlifeBehaviorState;
  warnLevel: 'none' | 'near' | 'danger';
  inflictBiteDamage: number;
  inflictPoison: boolean;
  startGrapple: boolean;
  repelledByLightOrRun: boolean;
}

export function evaluateWildlifeAI(input: WildlifeDecisionInput): WildlifeDecision {
  const {
    kind,
    distToPlayer,
    distToHome,
    playerSprinting,
    playerFlashlightOn,
    flashlightFacingAnimal,
    aggroMultiplier,
    cooldownSec,
    currentState,
  } = input;

  if (cooldownSec > 0) {
    return {
      nextState: distToHome > 1.2 ? 'retreat' : 'cooldown',
      warnLevel: 'none',
      inflictBiteDamage: 0,
      inflictPoison: false,
      startGrapple: false,
      repelledByLightOrRun: false,
    };
  }

  if (kind === 'jacare') {
    const aggroRange = 12.5 * aggroMultiplier;
    const warnRange = 16.5;
    const repelByLight = playerFlashlightOn && flashlightFacingAnimal && distToPlayer < 13.5;
    const repelBySprint = playerSprinting && distToPlayer > 3.6 && distToPlayer < 14.5;

    if (repelByLight || repelBySprint) {
      return {
        nextState: 'retreat',
        warnLevel: distToPlayer < warnRange ? 'near' : 'none',
        inflictBiteDamage: 0,
        inflictPoison: false,
        startGrapple: false,
        repelledByLightOrRun: true,
      };
    }

    if (distToPlayer <= 2.35) {
      return {
        nextState: 'cooldown',
        warnLevel: 'danger',
        inflictBiteDamage: 20,
        inflictPoison: false,
        startGrapple: false,
        repelledByLightOrRun: false,
      };
    }

    if (distToPlayer < aggroRange && distToHome < 17) {
      return {
        nextState: 'advance',
        warnLevel: 'danger',
        inflictBiteDamage: 0,
        inflictPoison: false,
        startGrapple: false,
        repelledByLightOrRun: false,
      };
    }

    return {
      nextState: distToHome > 1.5 ? 'retreat' : 'idle',
      warnLevel: distToPlayer < warnRange ? 'near' : 'none',
      inflictBiteDamage: 0,
      inflictPoison: false,
      startGrapple: false,
      repelledByLightOrRun: false,
    };
  }

  if (kind === 'sucuri') {
    const ambushRange = 8.5 * aggroMultiplier;
    const warnRange = 13.5;
    if (currentState === 'grapple') {
      return {
        nextState: 'grapple',
        warnLevel: 'danger',
        inflictBiteDamage: 0,
        inflictPoison: false,
        startGrapple: false,
        repelledByLightOrRun: false,
      };
    }
    if (distToPlayer <= 2.2) {
      return {
        nextState: 'grapple',
        warnLevel: 'danger',
        inflictBiteDamage: 8,
        inflictPoison: false,
        startGrapple: true,
        repelledByLightOrRun: false,
      };
    }
    if (distToPlayer < ambushRange && distToHome < 12) {
      return {
        nextState: 'advance',
        warnLevel: 'danger',
        inflictBiteDamage: 0,
        inflictPoison: false,
        startGrapple: false,
        repelledByLightOrRun: false,
      };
    }
    return {
      nextState: distToHome > 1.2 ? 'retreat' : 'idle',
      warnLevel: distToPlayer < warnRange ? 'near' : 'none',
      inflictBiteDamage: 0,
      inflictPoison: false,
      startGrapple: false,
      repelledByLightOrRun: false,
    };
  }

  // Jararaca: stays camouflaged on trails, warns if close, strikes and poisons if stepped near
  const strikeRange = 2.45;
  const aggroRange = 5.4 * aggroMultiplier;
  const warnRange = 12.0;

  if (distToPlayer <= strikeRange) {
    return {
      nextState: 'cooldown',
      warnLevel: 'danger',
      inflictBiteDamage: 12,
      inflictPoison: true,
      startGrapple: false,
      repelledByLightOrRun: false,
    };
  }

  if (distToPlayer < aggroRange && distToHome < 6.5) {
    return {
      nextState: 'advance',
      warnLevel: 'danger',
      inflictBiteDamage: 0,
      inflictPoison: false,
      startGrapple: false,
      repelledByLightOrRun: false,
    };
  }

  return {
    nextState: distToHome > 1.0 ? 'retreat' : 'idle',
    warnLevel: distToPlayer < warnRange ? 'near' : 'none',
    inflictBiteDamage: 0,
    inflictPoison: false,
    startGrapple: false,
    repelledByLightOrRun: false,
  };
}

export function applyGrappleEscapePress(
  currentProgress: number,
  difficulty: BiomeDifficulty,
): { nextProgress: number; escaped: boolean } {
  const step =
    difficulty === 'muito_dificil'
      ? 15
      : difficulty === 'dificil'
        ? 18
        : 22;
  const nextProgress = Math.min(100, currentProgress + step);
  return {
    nextProgress,
    escaped: nextProgress >= 100,
  };
}

export function getDifficultyBadgeColors(difficulty: BiomeDifficulty): {
  bg: string;
  text: string;
  border: string;
} {
  switch (difficulty) {
    case 'facil':
      return { bg: '#153b2c', text: '#6ce39a', border: '#3ca36a' };
    case 'medio':
      return { bg: '#3b2f14', text: '#ffcf6b', border: '#d99a2b' };
    case 'dificil':
      return { bg: '#3d1e14', text: '#ff9266', border: '#d95d32' };
    case 'muito_dificil':
      return { bg: '#3d1216', text: '#ff6b6b', border: '#d93838' };
  }
}

import type {
  AgeProfile,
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
  health: number; // 0..100 (na prática nunca chega a 0: ver desmaio abaixo)
  hunger: number; // 0..100
  energy: number; // 0..100
  poisoned: boolean;
  flashlightOn: boolean;
  /**
   * Segundos restantes de estabilização do kit de primeiros socorros.
   * Enquanto > 0, o veneno quase não piora — mas NÃO está curado:
   * soro antiofídico só existe em hospital.
   */
  poisonStabilizedSecLeft?: number;
}

export interface SurvivalTickInput {
  dt: number;
  isOnFoot: boolean;
  isMoving: boolean;
  isSprinting: boolean;
  isGrappled: boolean;
  hasStrongFlashlight?: boolean;
  /**
   * Faixa etária para escalar dano/fome/veneno. Opcional por compatibilidade:
   * quem não informa recebe o padrão SEGURO de criança pequena (mirim),
   * nunca o mais letal.
   */
  ageProfile?: AgeProfile;
}

export interface SurvivalTickResult {
  vitals: SurvivalVitalsState;
  starving: boolean;
  /**
   * @deprecated Ninguém morre neste jogo. Mantido sempre `false` para não
   * quebrar chamadores antigos; use `fainted` (desmaiou e acorda no porto).
   */
  died: boolean;
  /** Desmaiou de fome/veneno/cansaço: acorda no porto, perde tempo — sem morte nem tela punitiva. */
  fainted: boolean;
  faintReason: 'fome' | 'veneno' | 'aperto' | null;
  /** Texto pronto para mostrar à criança quando desmaia. */
  recoveryMessage: string | null;
  flashlightAutoOff: boolean;
}

/**
 * Escala de perigo por faixa etária. Criança de 5 anos não enfrenta o mesmo
 * relógio letal de um adolescente: tudo é mais lento e o piso de vida antes
 * do desmaio é mais alto.
 */
export const SURVIVAL_AGE_SCALING: Record<
  AgeProfile,
  { hungerMult: number; poisonMult: number; grappleMult: number; starveMult: number; faintHealthFloor: number }
> = {
  mirim_5_8: { hungerMult: 0.55, poisonMult: 0.18, grappleMult: 0.45, starveMult: 0.4, faintHealthFloor: 25 },
  cartografo_9_11: { hungerMult: 0.8, poisonMult: 0.35, grappleMult: 0.7, starveMult: 0.65, faintHealthFloor: 18 },
  naturalista_12_14: { hungerMult: 1.0, poisonMult: 0.55, grappleMult: 1.0, starveMult: 1.0, faintHealthFloor: 12 },
};

export const FAINT_RECOVERY_MESSAGE =
  'Você desmaiou de cansaço e acordou no porto, cuidado pelos ribeirinhos. Descanse, coma alguma coisa e tente de novo — ninguém se machuca de verdade aqui.';

export const POISON_HELP_MESSAGE =
  'Picada de cobra é emergência: não aperte, não corte e não chupe o local. Mantenha a pessoa calma e procure ajuda de um adulto e o hospital mais próximo — o soro é só no hospital!';

export function tickSurvivalVitals(
  current: SurvivalVitalsState,
  input: SurvivalTickInput,
): SurvivalTickResult {
  const dt = Math.max(0, Math.min(input.dt, 0.25));
  // Sem perfil informado, vale o padrão seguro de criança pequena.
  const scaling = SURVIVAL_AGE_SCALING[input.ageProfile ?? 'mirim_5_8'];
  let { health, hunger, energy, poisoned, flashlightOn } = current;
  let poisonStabilizedSecLeft = Math.max(0, (current.poisonStabilizedSecLeft ?? 0) - dt);
  let flashlightAutoOff = false;

  // Hunger steadily drops over time; slightly faster while sprinting on foot.
  // Escala por idade: mirim sente fome bem mais devagar.
  const hungerRate =
    (input.isOnFoot
      ? input.isSprinting && input.isMoving
        ? 1.55
        : input.isMoving
          ? 0.95
          : 0.55
      : 0.35) * scaling.hungerMult;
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

  // Health drains if starving, poisoned (jararaca) or grappled (sucuri),
  // sempre escalado por idade. Veneno estabilizado pelo kit quase não
  // piora — mas continua envenenado até receber soro no hospital.
  const starving = hunger <= 0.01;
  let faintReason: SurvivalTickResult['faintReason'] = null;
  if (starving) {
    health -= 4.2 * scaling.starveMult * dt;
    faintReason = 'fome';
  }
  if (poisoned) {
    const stabilizedMult = poisonStabilizedSecLeft > 0 ? 0.1 : 1;
    health -= 3.6 * scaling.poisonMult * stabilizedMult * dt;
    faintReason = 'veneno';
  }
  if (input.isGrappled) {
    health -= 6.5 * scaling.grappleMult * dt;
    faintReason = 'aperto';
  }

  // Ninguém morre: ao atingir o piso da faixa etária, a criança desmaia e
  // acorda no porto (perde tempo, não carga nem progresso). Quem chama deve
  // reagir a `fainted` levando ao porto; mesmo se ignorar, a vida fica no
  // piso e o veneno é tratado no resgate — nunca chega a zero.
  const fainted = health <= scaling.faintHealthFloor && faintReason !== null;
  if (fainted) {
    health = Math.max(health, scaling.faintHealthFloor + 15);
    hunger = Math.max(hunger, 40);
    energy = Math.max(energy, 50);
    poisoned = false; // resgatado e levado ao hospital pelos ribeirinhos
    poisonStabilizedSecLeft = 0;
  }
  health = Math.max(scaling.faintHealthFloor, Math.min(100, health));

  return {
    vitals: {
      health,
      hunger,
      energy,
      poisoned,
      flashlightOn,
      poisonStabilizedSecLeft,
    },
    starving,
    died: false,
    fainted,
    faintReason: fainted ? faintReason : null,
    recoveryMessage: fainted ? FAINT_RECOVERY_MESSAGE : null,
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

export interface FirstAidKitResult {
  vitals: SurvivalVitalsState;
  antidoteCount: number;
  used: boolean;
  /** O kit estabilizou (não curou): continua envenenado, precisa de hospital. */
  stabilized: boolean;
  needsHospital: boolean;
  message: string;
}

/**
 * Kit de primeiros socorros (nome antigo da função mantido por
 * compatibilidade). NÃO cura picada de cobra — ensinar que frasco de
 * mochila cura veneno é lição perigosa. O kit limpa/protege e estabiliza
 * por alguns minutos; o soro antiofídico é só no hospital.
 */
export function consumeAntidote(
  vitals: SurvivalVitalsState,
  antidoteCount: number,
  ageProfile: AgeProfile = 'mirim_5_8',
): FirstAidKitResult {
  if (antidoteCount <= 0 || !vitals.poisoned) {
    return {
      vitals,
      antidoteCount,
      used: false,
      stabilized: false,
      needsHospital: vitals.poisoned,
      message: vitals.poisoned ? POISON_HELP_MESSAGE : 'Você não está envenenado.',
    };
  }
  // Criança menor ganha mais tempo de estabilização para chegar ajuda.
  const stabilizeSec = ageProfile === 'mirim_5_8' ? 240 : ageProfile === 'cartografo_9_11' ? 180 : 120;
  return {
    vitals: {
      ...vitals,
      poisoned: true, // continua envenenado: kit não é soro
      poisonStabilizedSecLeft: stabilizeSec,
      health: Math.min(100, vitals.health + 5),
    },
    antidoteCount: antidoteCount - 1,
    used: true,
    stabilized: true,
    needsHospital: true,
    message: `Kit usado: ferimento limpo e protegido, você está estável por um tempo. ${POISON_HELP_MESSAGE}`,
  };
}

/** Alias com o nome certo; `consumeAntidote` é o nome legado. */
export const consumeFirstAidKit = consumeAntidote;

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

/**
 * @deprecated Desmaio não é derrota punitiva: a criança acorda no porto e
 * perde tempo, não carga, moedas nem comida. Mantido (sem penalidade) para
 * chamadores antigos não quebrarem.
 */
export function computeDefeatCargoPenalty(input: DefeatPenaltyInput): DefeatPenaltyResult {
  return {
    selectedItemIds: [...input.selectedItemIds],
    coins: input.coins,
    foodCount: input.foodCount,
    lostItemId: null,
    lostCoins: 0,
    lostFood: 0,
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
  /** Escala o dano da mordida; padrão seguro = mirim. */
  ageProfile?: AgeProfile;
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
  const biteMult = SURVIVAL_AGE_SCALING[input.ageProfile ?? 'mirim_5_8'].grappleMult;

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
        inflictBiteDamage: Math.round(20 * biteMult),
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
        inflictBiteDamage: Math.round(8 * biteMult),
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
      inflictBiteDamage: Math.round(12 * biteMult),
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
  ageProfile: AgeProfile = 'mirim_5_8',
): { nextProgress: number; escaped: boolean } {
  // Criança menor escapa com menos apertos: o aperto assusta, não pune.
  const ageBonus = ageProfile === 'mirim_5_8' ? 14 : ageProfile === 'cartografo_9_11' ? 6 : 0;
  const step =
    (difficulty === 'muito_dificil' ? 15 : difficulty === 'dificil' ? 18 : 22) + ageBonus;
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

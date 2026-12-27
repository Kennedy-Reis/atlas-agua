import type {
  BoatUpgrades,
  GuardianSealId,
  MissionPhaseId,
  MunicipalityId,
} from '../types/game';

export interface MissionPhaseMeta {
  id: MissionPhaseId;
  chapterNumber: number; // 1..5, 0 outside the campaign
  chapterName: string;
  title: string;
  shortObjective: string;
  actionHint: string;
  municipality: MunicipalityId;
  rewardCoins: number;
  rewardRespect: number;
  timeLimitSec: number | null;
  targetCount: number;
  isActionPhase: boolean;
}

export const MISSION_PHASES: Record<MissionPhaseId, MissionPhaseMeta> = {
  fase1_porto: {
    id: 'fase1_porto',
    chapterNumber: 1,
    chapterName: 'História · Manaus',
    title: 'O Farol de Manaus',
    shortObjective: 'Receba o Atlas com a Dona Raimunda e carregue o barco sem passar do limite',
    actionHint: 'Siga o feixe dourado até a Dona Raimunda e toque em interagir',
    municipality: 'manaus',
    rewardCoins: 80,
    rewardRespect: 60,
    timeLimitSec: null,
    targetCount: 1,
    isActionPhase: false,
  },
  fase1_corrida: {
    id: 'fase1_corrida',
    chapterNumber: 1,
    chapterName: 'Fase 1 · Rio Negro',
    title: 'Prova de Velocidade em Manaus',
    shortObjective: 'Embarque e cruze os 5 portais luminosos antes do tempo acabar',
    actionHint: 'Segure SHIFT para Turbo e siga os arcos dourados no radar',
    municipality: 'manaus',
    rewardCoins: 160,
    rewardRespect: 120,
    timeLimitSec: 75,
    targetCount: 5,
    isActionPhase: true,
  },
  fase2_interceptar: {
    id: 'fase2_interceptar',
    chapterNumber: 2,
    chapterName: 'Fase 2 · Encontro das Águas',
    title: 'Interceptação de Dragas Piratas',
    shortObjective: 'Desative 3 barcos piratas no Encontro das Águas com Pulso Sônico',
    actionHint: 'Chegue perto dos pontos vermelhos no radar e aperte F (ou clique)',
    municipality: 'careiro',
    rewardCoins: 240,
    rewardRespect: 180,
    timeLimitSec: null,
    targetCount: 3,
    isActionPhase: true,
  },
  fase2_santuario: {
    id: 'fase2_santuario',
    chapterNumber: 2,
    chapterName: 'História · Encontro das Águas',
    title: 'O Farol do Encontro das Águas',
    shortObjective: 'Meça os dois rios com a Cobra Grande e acenda o farol',
    actionHint: 'Atraque em Careiro, desça do barco e suba ao santuário da Cobra Grande',
    municipality: 'careiro',
    rewardCoins: 200,
    rewardRespect: 160,
    timeLimitSec: null,
    targetCount: 1,
    isActionPhase: false,
  },
  fase3_bloqueio: {
    id: 'fase3_bloqueio',
    chapterNumber: 3,
    chapterName: 'Fase 3 · Anavilhanas',
    title: 'Cerco em Novo Airão',
    shortObjective: 'Destrua 4 boias ilegais em Anavilhanas fugindo das lanchas patrulha',
    actionHint: 'Use F para estourar as boias vermelhas e SHIFT para despistar lanchas',
    municipality: 'novo_airao',
    rewardCoins: 300,
    rewardRespect: 240,
    timeLimitSec: null,
    targetCount: 4,
    isActionPhase: true,
  },
  fase3_santuario: {
    id: 'fase3_santuario',
    chapterNumber: 3,
    chapterName: 'Fase 3 · Novo Airão',
    title: 'A Trilha do Curupira',
    shortObjective: 'Atraque em Novo Airão e vença o enigma do Altar do Curupira',
    actionHint: 'Atraque no pier verde de Novo Airão e siga pela passarela até o altar',
    municipality: 'novo_airao',
    rewardCoins: 220,
    rewardRespect: 180,
    timeLimitSec: null,
    targetCount: 1,
    isActionPhase: false,
  },
  fase4_comboio: {
    id: 'fase4_comboio',
    chapterNumber: 4,
    chapterName: 'Fase 4 · Rio Amazonas',
    title: 'Comboio Relâmpago da Bioeconomia',
    shortObjective: 'Atravesse 6 portais até Parintins em 90s sob perseguição total',
    actionHint: 'Use Turbo e Pulso para afastar lanchas interceptadoras',
    municipality: 'parintins',
    rewardCoins: 420,
    rewardRespect: 320,
    timeLimitSec: 90,
    targetCount: 6,
    isActionPhase: true,
  },
  fase5_megadraga: {
    id: 'fase5_megadraga',
    chapterNumber: 5,
    chapterName: 'Fase 5 · Parintins',
    title: 'Ataque à Mega-Draga Sombria',
    shortObjective: 'Desative os 3 núcleos da Mega-Draga desviando das ondas de choque',
    actionHint: 'Aguarde o anel vermelho dissipar, avance e dispare Pulso Sônico',
    municipality: 'parintins',
    rewardCoins: 500,
    rewardRespect: 400,
    timeLimitSec: null,
    targetCount: 3,
    isActionPhase: true,
  },
  fase5_coracao: {
    id: 'fase5_coracao',
    chapterNumber: 5,
    chapterName: 'Fase 5 · Ilha Tupinambarana',
    title: 'O Coração da Amazônia',
    shortObjective: 'Atraque em Parintins, afine os Cristais da Iara e desperte a Samaúma',
    actionHint: 'Atraque no porto festivo de Parintins e ative o Santuário da Iara',
    municipality: 'parintins',
    rewardCoins: 800,
    rewardRespect: 600,
    timeLimitSec: null,
    targetCount: 1,
    isActionPhase: false,
  },
  livre: {
    id: 'livre',
    chapterNumber: 5,
    chapterName: 'Rio Livre · Amazonas',
    title: 'Próximo farol: Careiro da Várzea',
    shortObjective: 'Explore, pesque com defeso e negocie na feira. O próximo farol é o da feira justa de Careiro',
    actionHint: 'Colete todas as 12 páginas, caixas ribeirinhas e repita corridas',
    municipality: 'parintins',
    rewardCoins: 0,
    rewardRespect: 0,
    timeLimitSec: null,
    targetCount: 1,
    isActionPhase: false,
  },
  itacoatiara_chase: {
    id: 'itacoatiara_chase',
    chapterNumber: 0,
    chapterName: 'História · Itacoatiara',
    title: 'Fuga até o Uatumã',
    shortObjective: 'Cruze os 6 portais em 60 segundos e entregue o remédio no Uatumã',
    actionHint: 'Use o Turbo nas retas e o Pulso para afastar as lanchas da Veloz',
    municipality: 'parintins',
    rewardCoins: 40,
    rewardRespect: 80,
    timeLimitSec: 60,
    targetCount: 6,
    isActionPhase: true,
  },
};

/** Replayable campaign order. The story chase is not here: it runs only inside the story. */
export const PHASE_SEQUENCE: MissionPhaseId[] = [
  'fase1_porto',
  'fase1_corrida',
  'fase2_interceptar',
  'fase2_santuario',
  'fase3_bloqueio',
  'fase3_santuario',
  'fase4_comboio',
  'fase5_megadraga',
  'fase5_coracao',
  'livre',
];

export interface UpgradeSpec {
  key: keyof BoatUpgrades;
  name: string;
  role: string;
  costs: [number, number, number]; // index 1 = L1->L2, index 2 = L2->L3
  descriptions: [string, string, string];
}

export const UPGRADE_SPECS: UpgradeSpec[] = [
  {
    key: 'engineLevel',
    name: 'Motor Turbo Amazonas',
    role: 'Velocidade máxima + recarga rápida de Turbo',
    costs: [0, 140, 280],
    descriptions: ['24 nós · Turbo padrão', '30 nós · Turbo +35%', '36 nós · Turbo Relâmpago'],
  },
  {
    key: 'hullLevel',
    name: 'Casco de Itaúba Reforçado',
    role: 'Integridade máxima contra redemoinhos e lanchas inimigas',
    costs: [0, 130, 260],
    descriptions: ['100 HP · Madeira regional', '145 HP · Reforço de bronze', '200 HP · Blindagem fluvial'],
  },
  {
    key: 'sonarLevel',
    name: 'Canhão de Pulso Sônico',
    role: 'Raio e recarga do Pulso contra dragas e boias',
    costs: [0, 150, 300],
    descriptions: ['Raio 14 m · Recarga 2.4s', 'Raio 19 m · Recarga 1.7s', 'Raio 25 m · Recarga 1.1s'],
  },
];

export interface ComputedBoatStats {
  maxSpeed: number;
  boostSpeedMultiplier: number;
  turboRechargeRate: number;
  maxHullHp: number;
  sonarRadius: number;
  sonarCooldownSec: number;
}

export function computeBoatStats(upgrades: BoatUpgrades, cargoRatio: number): ComputedBoatStats {
  const loadFactor = Math.max(0.84, 1.06 - cargoRatio * 0.2);
  const baseSpeed = upgrades.engineLevel === 1 ? 25 : upgrades.engineLevel === 2 ? 31 : 37;
  const maxHullHp = upgrades.hullLevel === 1 ? 100 : upgrades.hullLevel === 2 ? 145 : 200;
  const sonarRadius = upgrades.sonarLevel === 1 ? 14.5 : upgrades.sonarLevel === 2 ? 19.5 : 25;
  const sonarCooldownSec = upgrades.sonarLevel === 1 ? 2.4 : upgrades.sonarLevel === 2 ? 1.7 : 1.15;

  return {
    maxSpeed: baseSpeed * loadFactor,
    boostSpeedMultiplier: upgrades.engineLevel === 1 ? 1.48 : upgrades.engineLevel === 2 ? 1.56 : 1.65,
    turboRechargeRate: upgrades.engineLevel === 1 ? 16 : upgrades.engineLevel === 2 ? 23 : 32,
    maxHullHp,
    sonarRadius,
    sonarCooldownSec,
  };
}

export function getNextMissionPhase(current: MissionPhaseId): MissionPhaseId {
  const idx = PHASE_SEQUENCE.indexOf(current);
  if (idx < 0 || idx >= PHASE_SEQUENCE.length - 1) return 'livre';
  return PHASE_SEQUENCE[idx + 1];
}

export function canPurchaseUpgrade(
  coins: number,
  upgrades: BoatUpgrades,
  key: keyof BoatUpgrades,
): { allowed: boolean; cost: number; nextLevel: 1 | 2 | 3 } {
  const cur = upgrades[key];
  if (cur >= 3) {
    return { allowed: false, cost: 0, nextLevel: 3 };
  }
  const spec = UPGRADE_SPECS.find((s) => s.key === key)!;
  const nextLevel = (cur + 1) as 2 | 3;
  const cost = spec.costs[nextLevel - 1];
  return {
    allowed: coins >= cost,
    cost,
    nextLevel,
  };
}

export function applyUpgradePurchase(
  coins: number,
  upgrades: BoatUpgrades,
  key: keyof BoatUpgrades,
): { coins: number; upgrades: BoatUpgrades; purchased: boolean } {
  const check = canPurchaseUpgrade(coins, upgrades, key);
  if (!check.allowed) {
    return { coins, upgrades, purchased: false };
  }
  return {
    coins: coins - check.cost,
    upgrades: {
      ...upgrades,
      [key]: check.nextLevel,
    },
    purchased: true,
  };
}

export function computeWantedStars(
  phase: MissionPhaseId,
  activeHostilesNearby: number,
  recentAlertTimer: number,
): 0 | 1 | 2 | 3 {
  if (phase === 'fase4_comboio') return 3;
  if (phase === 'fase5_megadraga') return 3;
  if (phase === 'itacoatiara_chase') return 2;
  if (phase === 'fase3_bloqueio') return activeHostilesNearby > 0 || recentAlertTimer > 0 ? 2 : 1;
  if (phase === 'fase2_interceptar') return recentAlertTimer > 0 ? 2 : activeHostilesNearby > 0 ? 1 : 0;
  return activeHostilesNearby > 0 && recentAlertTimer > 0 ? 1 : 0;
}

export function getPhaseAfterGuardianSeal(
  currentPhase: MissionPhaseId,
  seal: Exclude<GuardianSealId, 'manaus'>,
): MissionPhaseId {
  if (seal === 'careiro' && (currentPhase === 'fase2_santuario' || currentPhase === 'fase2_interceptar')) {
    return 'fase3_bloqueio';
  }
  if (seal === 'novo_airao' && (currentPhase === 'fase3_santuario' || currentPhase === 'fase3_bloqueio')) {
    return 'fase4_comboio';
  }
  if (seal === 'parintins') {
    return 'livre';
  }
  return currentPhase;
}

export function getRankTitle(respect: number): string {
  if (respect >= 1500) return 'Lenda do Amazonas';
  if (respect >= 900) return 'Comandante dos Rios';
  if (respect >= 450) return 'Guardião Cartógrafo';
  if (respect >= 150) return 'Navegador das Águas';
  return 'Explorador Iniciante';
}

export function getMissionWaypoints(phase: MissionPhaseId): Array<[number, number]> {
  switch (phase) {
    case 'fase1_corrida':
      return [
        [24, 34],
        [36, 12],
        [34, -30],
        [-22, -48],
        [-26, 16],
      ];
    case 'fase4_comboio':
      // Novo Airão [-135,-166] -> Parintins [172,45], passando ao norte de Manaus
      return [
        [-88, -118],
        [-40, -76],
        [30, -44],
        [82, -8],
        [128, 22],
        [172, 45],
      ];
    case 'itacoatiara_chase':
      // Itacoatiara [82,80] -> around the Uatumã community [132,6], ending at its dock
      return [
        [140, 96],
        [152, 50],
        [158, 6],
        [140, -44],
        [96, -40],
        [112, 0],
      ];
    default:
      return [];
  }
}

export interface MissionStart {
  x: number;
  z: number;
  yaw: number;
}

/** Starting point of phases that do not begin at a municipality dock. */
export function getMissionStart(phase: MissionPhaseId): MissionStart | null {
  // Open water off Itacoatiara, bow at the first gate.
  return phase === 'itacoatiara_chase' ? { x: 104, z: 84, yaw: 1.25 } : null;
}

export interface PursuerSetup {
  /** One starting point per boat; the engine has two. */
  starts: [[number, number], [number, number]];
  speed: number;
}

/** Boats that hunt the player during a phase; null when nobody does. */
export function getPursuerSetup(phase: MissionPhaseId): PursuerSetup | null {
  switch (phase) {
    case 'fase3_bloqueio':
      return { starts: [[-112, -138], [-86, -168]], speed: 13.8 };
    case 'fase4_comboio':
      return { starts: [[-96, -128], [-60, -108]], speed: 16.5 };
    case 'itacoatiara_chase':
      return { starts: [[80, 104], [100, 110]], speed: 16.5 };
    default:
      return null;
  }
}

export function getMissionTargets(phase: MissionPhaseId): Array<{
  id: string;
  x: number;
  z: number;
  kind: 'pirate_boat' | 'blockade_buoy' | 'megadraga_core';
  hp: number;
}> {
  switch (phase) {
    case 'fase2_interceptar':
      return [
        { id: 'pirate_1', x: -72, z: 52, kind: 'pirate_boat', hp: 1 },
        { id: 'pirate_2', x: -102, z: 78, kind: 'pirate_boat', hp: 1 },
        { id: 'pirate_3', x: -52, z: 96, kind: 'pirate_boat', hp: 1 },
      ];
    case 'fase3_bloqueio':
      return [
        { id: 'buoy_1', x: -131, z: -149, kind: 'blockade_buoy', hp: 1 },
        { id: 'buoy_2', x: -149, z: -153, kind: 'blockade_buoy', hp: 1 },
        { id: 'buoy_3', x: -121, z: -175, kind: 'blockade_buoy', hp: 1 },
        { id: 'buoy_4', x: -128, z: -200, kind: 'blockade_buoy', hp: 1 },
      ];
    case 'fase5_megadraga':
      return [
        { id: 'core_1', x: 148, z: 26, kind: 'megadraga_core', hp: 1 },
        { id: 'core_2', x: 142, z: 48, kind: 'megadraga_core', hp: 1 },
        { id: 'core_3', x: 156, z: 68, kind: 'megadraga_core', hp: 1 },
      ];
    default:
      return [];
  }
}

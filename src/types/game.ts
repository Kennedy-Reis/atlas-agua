export type AgeProfile = 'mirim_5_8' | 'cartografo_9_11' | 'naturalista_12_14';

export type MunicipalityId = 'manaus' | 'careiro' | 'novo_airao' | 'parintins';

export type GuardianSealId = 'manaus' | 'careiro' | 'novo_airao' | 'parintins';

export type PlayerMode = 'foot' | 'boat';

export type GameScreen = 'title' | 'playing';

export type TimeOfDayPreset = 'manha' | 'entardecer' | 'crepusculo';

export type MissionPhaseId =
  | 'fase1_porto'
  | 'fase1_corrida'
  | 'fase2_interceptar'
  | 'fase2_santuario'
  | 'fase3_bloqueio'
  | 'fase3_santuario'
  | 'fase4_comboio'
  | 'fase5_megadraga'
  | 'fase5_coracao'
  | 'livre';

export type ActiveModal =
  | null
  | { type: 'dialogue'; targetId: string }
  | { type: 'boat_prep' }
  | { type: 'workshop' }
  | { type: 'guardian_puzzle'; municipality: Exclude<MunicipalityId, 'manaus'> }
  | { type: 'atlas'; tab?: 'map' | 'pages' | 'missions'; pageId?: string }
  | { type: 'pause' }
  | { type: 'gameover'; reason: 'hull' | 'timer'; phaseLabel: string }
  | { type: 'victory' };

export interface BoatUpgrades {
  engineLevel: 1 | 2 | 3;
  hullLevel: 1 | 2 | 3;
  sonarLevel: 1 | 2 | 3;
}

export interface AgeProfileInfo {
  id: AgeProfile;
  label: string;
  ageRange: string;
  focus: string;
}

export interface AdaptiveState {
  profile: AgeProfile;
  level: 1 | 2 | 3;
  streak: number;
  mistakes: number;
  hintsUsed: number;
  solvedCount: number;
}

export interface ExpeditionItem {
  id: string;
  name: string;
  category: 'instrumento' | 'suprimento' | 'cultura';
  weightKg: number;
  cost: number;
  essential: boolean;
  fuelBonus?: number;
  description: string;
}

export interface AtlasPage {
  id: string;
  number: number;
  title: string;
  category: 'Folclore & Guardiões' | 'Saberes da Amazônia';
  municipality: MunicipalityId;
  summary: string;
  legendText: string;
  samuelNote: string;
  mathInsight: string;
  pillarTag?: string;
}

export interface MunicipalityMeta {
  id: MunicipalityId;
  name: string;
  regionSubtitle: string;
  riverName: string;
  guardianName: string;
  sealTitle: string;
  pillarName: string;
  distanceFromManausKm: number;
  islandCenter: [number, number];
  islandRadius: number;
  pierPosition: [number, number];
  boatDockPosition: [number, number];
  boatDockHeading: number;
  accentHex: string;
}

export interface DialogueSpeaker {
  id: string;
  name: string;
  role: string;
  municipality: MunicipalityId;
  greeting: string[];
  afterSealLines: string[];
  actionLabel?: string;
  actionType?: 'boat_prep' | 'guardian_puzzle' | 'refuel' | 'workshop';
  grantsPageId?: string;
}

export interface InteractableHint {
  id: string;
  kind: 'npc' | 'pier_board' | 'pier_dock' | 'page' | 'shrine' | 'buoy' | 'crate';
  label: string;
  sublabel?: string;
  municipality: MunicipalityId;
  pageId?: string;
  speakerId?: string;
  crateId?: string;
}

export interface RadarBlip {
  id: string;
  x: number;
  z: number;
  kind: 'checkpoint' | 'enemy' | 'objective' | 'crate' | 'boss';
}

export interface LiveTelemetry {
  playerMode: PlayerMode;
  currentMunicipality: MunicipalityId | 'rio';
  nearestMunicipality: MunicipalityId;
  playerX: number;
  playerZ: number;
  headingRad: number;
  speedKnots: number;
  targetBearingDeg: number;
  targetDistanceM: number;
  interactable: InteractableHint | null;
  // Action / GTA gameplay telemetry
  hullHp: number;
  maxHullHp: number;
  turboCharge: number; // 0..100
  sonarCooldownPct: number; // 0..100 (100 = ready)
  wantedStars: 0 | 1 | 2 | 3;
  missionProgressCurrent: number;
  missionProgressTotal: number;
  missionTimerSec: number | null;
  activeObjectivePos: [number, number] | null;
  radarBlips: RadarBlip[];
  isBoosting: boolean;
}

export interface MissionBannerEvent {
  kind: 'passed' | 'started' | 'alert';
  title: string;
  subtitle: string;
  rewardCoins?: number;
  rewardRespect?: number;
}

export interface PersistedExpeditionState {
  ageProfile: AgeProfile;
  adaptive: AdaptiveState;
  coins: number;
  respect: number;
  maxCargoKg: number;
  fuel: number;
  maxFuel: number;
  selectedItemIds: string[];
  boatPrepared: boolean;
  missionPhase: MissionPhaseId;
  completedPhases: MissionPhaseId[];
  upgrades: BoatUpgrades;
  timeOfDay: TimeOfDayPreset;
  seals: Record<GuardianSealId, boolean>;
  collectedPageIds: string[];
  collectedCrateIds: string[];
  visitedMunicipalities: MunicipalityId[];
  trackedMunicipality: MunicipalityId;
  heartAwakened: boolean;
}

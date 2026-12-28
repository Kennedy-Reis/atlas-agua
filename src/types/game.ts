import type { LandmarkId } from '../data/manausLandmarks';

/** `mirim_5_8` is retired: it only scales survival safely when no profile is given. */
export type AgeProfile = 'mirim_5_8' | 'cartografo_9_11' | 'naturalista_12_14';

/** Selectable bands: 6th-7th grade (`cartografo_9_11`) and 8th-9th grade (`naturalista_12_14`). */
export type GradeBand = Exclude<AgeProfile, 'mirim_5_8'>;

export type MunicipalityId = 'manaus' | 'careiro' | 'novo_airao' | 'parintins';

export type GuardianSealId = 'manaus' | 'careiro' | 'novo_airao' | 'parintins';

export type PlayerMode = 'foot' | 'boat';

export type GameScreen = 'title' | 'playing';

export type TimeOfDayPreset = 'manha' | 'entardecer' | 'crepusculo';

export type BiomeDifficulty = 'facil' | 'medio' | 'dificil' | 'muito_dificil';

export type WildlifeKind = 'jacare' | 'sucuri' | 'jararaca';

export interface MunicipalityBiomeConfig {
  municipality: MunicipalityId;
  difficulty: BiomeDifficulty;
  difficultyLabel: string;
  biomeTitle: string;
  hazardSummary: string;
  forestCenter: [number, number];
  forestRadius: number;
  speedMultiplier: number;
  aggroMultiplier: number;
  extraFogDensity: number;
  hasFloodedVarzea: boolean;
}

export interface ForestChestSpec {
  id: string;
  municipality: MunicipalityId;
  label: string;
  pos: [number, number];
  rewardCoins: number;
  rewardFood: number;
  rewardAntidotes: number;
}

export interface WildlifeAlertInfo {
  kind: WildlifeKind;
  label: string;
  tip: string;
  level: 'near' | 'danger';
  distanceM: number;
}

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
  | 'livre'
  /** Story chase from Itacoatiara to Uatumã: only while it runs, never saved. */
  | 'itacoatiara_chase';

export type FishRarity = 'comum' | 'incomum' | 'raro' | 'lendario';

export type TradeItemId =
  | 'fish_jaraqui'
  | 'fish_matrinxa'
  | 'fish_tucunare'
  | 'fish_tambaqui'
  | 'fish_pirarucu'
  | 'fruit_acai'
  | 'fruit_cupuacu'
  | 'fruit_castanha'
  | 'forest_resina'
  | 'forest_orquidea'
  | 'forest_ceramica';

export type ShopItemId =
  | 'rod_upgrade'
  | 'bait_pack'
  | 'fishing_net'
  | 'machete'
  | 'flashlight_upgrade'
  | 'antidote_pack'
  | 'food_pack'
  | 'swamp_boots'
  | 'backpack_upgrade';

export type InventoryMap = Partial<Record<TradeItemId, number>>;

export interface GearState {
  rodLevel: 1 | 2 | 3;
  hasNet: boolean;
  hasMachete: boolean;
  hasStrongFlashlight: boolean;
  hasBoots: boolean;
  backpackLevel: 1 | 2 | 3;
}

export interface FishingSpotSpec {
  id: string;
  municipality: MunicipalityId;
  label: string;
  waterType: 'rio' | 'igarape';
  pos: [number, number];
}

export interface MarketStallSpec {
  id: string;
  municipality: MunicipalityId;
  vendorName: string;
  stallTitle: string;
  pos: [number, number];
}

export interface BlockedTrailSpec {
  id: string;
  municipality: MunicipalityId;
  label: string;
  pos: [number, number];
  rewardItemId: TradeItemId;
  rewardCoins: number;
}

export interface ForageSpotSpec {
  id: string;
  municipality: MunicipalityId;
  itemId: TradeItemId;
  label: string;
  pos: [number, number];
}

/** Story screens the player must finish; saved so leaving the game never skips them. */
export type StoryPendingStep =
  | 'acelino'
  | 'acelino_careiro'
  | 'chase_briefing'
  | 'acelino_parintins'
  | 'farol_parintins'
  | 'final_atlas';

/** Next lighthouse shown by the beacon and the radar while the river is free. */
export type StoryDestination = 'itacoatiara' | 'parintins';

export interface StoryState {
  /**
   * Reopened whenever the player is back in the game with no dialog open.
   * The chase briefing stays pending until the chase is won.
   */
  pendingStep: StoryPendingStep | null;
  introSeen: boolean;
  atlasReceived: boolean;
  acelinoChoice: 'atalho' | 'caminho_do_rio' | null;
  farolManausAceso: boolean;
  farolEncontroAceso: boolean;
  /** Fase B: feira justa de Careiro e tempo do peixe em Novo Airão. */
  acelinoCareiroChoice: 'atalho' | 'caminho_do_rio' | null;
  farolCareiroAceso: boolean;
  farolNovoAiraoAceso: boolean;
  peixesSoltosComAIara: number;
  /** Fase C: rota do Curupira, festa de Parintins e volta a Manaus. */
  farolItacoatiaraAceso: boolean;
  acelinoParintinsChoice: 'atalho' | 'caminho_do_rio' | null;
  farolParintinsAceso: boolean;
  /** The lock on the last Atlas page is open; saves that ended before it existed count as open. */
  finalLockOpened: boolean;
  /** The ending was read: the story is over and the river is free. */
  historiaCompleta: boolean;
  /** Manaus hold challenge (space vs weight) solved; false in older saves. */
  manausHoldSolved: boolean;
}

export type ActiveModal =
  | null
  | { type: 'story_intro' }
  | { type: StoryPendingStep }
  | { type: 'farol_encontro' }
  | { type: 'feira_justa' }
  | { type: 'farol_careiro' }
  | { type: 'iara_defeso' }
  | { type: 'farol_novo_airao' }
  | { type: 'rota_curupira' }
  | { type: 'chase_lost'; reason: 'hull' | 'timer' }
  | { type: 'farol_itacoatiara' }
  | { type: 'festa_parintins' }
  | { type: 'final_lock' }
  | { type: 'dialogue'; targetId: string }
  | { type: 'landmark'; landmarkId: LandmarkId }
  | { type: 'hold_challenge' }
  | { type: 'boat_prep' }
  | { type: 'workshop'; returnTo?: GameOverModalState }
  | { type: 'fishing'; spotId: string; municipality: MunicipalityId }
  | { type: 'market'; municipality: MunicipalityId }
  | { type: 'inventory' }
  | { type: 'guardian_puzzle'; municipality: Exclude<MunicipalityId, 'manaus'> }
  | { type: 'atlas'; tab?: 'map' | 'pages' | 'missions'; pageId?: string }
  | { type: 'pause' }
  | GameOverModalState
  | { type: 'victory' };

export interface GameOverModalState {
  type: 'gameover';
  reason: 'hull' | 'timer';
  phaseLabel: string;
}

export type ModalType = NonNullable<ActiveModal>['type'];

export interface BoatUpgrades {
  engineLevel: 1 | 2 | 3;
  hullLevel: 1 | 2 | 3;
  sonarLevel: 1 | 2 | 3;
}

export interface GradeBandInfo {
  id: GradeBand;
  /** School years, shown first so that a teacher recognises them. */
  label: string;
  nickname: string;
  focus: string;
}

export interface AdaptiveState {
  profile: GradeBand;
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

export type DialogueActionType =
  | 'boat_prep'
  | 'guardian_puzzle'
  | 'refuel'
  | 'workshop'
  | 'feira_justa'
  | 'iara_defeso'
  | 'final_lock';

export interface DialogueSpeaker {
  id: string;
  name: string;
  role: string;
  municipality: MunicipalityId;
  greeting: string[];
  afterSealLines: string[];
  actionLabel?: string;
  actionType?: DialogueActionType;
  grantsPageId?: string;
}

export interface InteractableHint {
  id: string;
  kind:
    | 'npc'
    | 'pier_board'
    | 'pier_dock'
    | 'story_port'
    | 'page'
    | 'shrine'
    | 'buoy'
    | 'crate'
    | 'chest'
    | 'fishing'
    | 'market'
    | 'forage'
    | 'blocked_trail'
    | 'landmark';
  label: string;
  sublabel?: string;
  municipality: MunicipalityId;
  pageId?: string;
  speakerId?: string;
  crateId?: string;
  chestId?: string;
  spotId?: string;
  trailId?: string;
  forageId?: string;
  landmarkId?: LandmarkId;
}

export interface RadarBlip {
  id: string;
  x: number;
  z: number;
  kind:
    | 'checkpoint'
    | 'enemy'
    | 'objective'
    | 'crate'
    | 'boss'
    | 'wildlife'
    | 'chest'
    | 'fishing'
    | 'market';
}

export interface LiveFishingTelemetry {
  active: boolean;
  spotId: string;
  spotLabel: string;
  waterType: 'rio' | 'igarape';
  municipality: MunicipalityId;
  phase: 'ready' | 'casting' | 'waiting' | 'bite' | 'fighting' | 'caught' | 'escaped';
  tension: number; // 0..100
  redZoneRatio: number; // 0..1 danger progress toward line snap
  slackRatio: number; // 0..1 danger progress toward fish escape
  distanceM: number;
  startDistanceM: number;
  fishPulling: boolean;
  isReeling: boolean;
  fishJumping: boolean;
  escapeReason: 'snapped' | 'slack' | null;
  caughtFishId: TradeItemId | null;
  caughtQty: number;
  /** Tamanho do peixe fisgado em cm, para medir contra o mínimo da espécie. */
  caughtSizeCm: number | null;
  cleanCaptureBonus: boolean;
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
  // Character survival & wildlife exploration telemetry
  playerHealth: number; // 0..100
  playerHunger: number; // 0..100
  playerEnergy: number; // 0..100
  isPoisoned: boolean;
  flashlightOn: boolean;
  grappleActive: boolean;
  grappleProgress: number; // 0..100
  wildlifeAlert: WildlifeAlertInfo | null;
  inForestZone: boolean;
  inFloodedWater: boolean;
  // Live 3D animated fishing session telemetry
  fishing: LiveFishingTelemetry | null;
}

export interface MissionBannerEvent {
  kind: 'passed' | 'started' | 'alert';
  title: string;
  subtitle: string;
  rewardCoins?: number;
  rewardRespect?: number;
}

export interface PersistedExpeditionState {
  /** Grade band of this story; the field keeps its old name so existing saves load. */
  ageProfile: GradeBand;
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
  openedChestIds: string[];
  clearedTrailIds: string[];
  collectedForageIds: string[];
  foodCount: number;
  antidoteCount: number;
  baitCount: number;
  inventory: InventoryMap;
  gear: GearState;
  visitedMunicipalities: MunicipalityId[];
  trackedMunicipality: MunicipalityId;
  heartAwakened: boolean;
  /** Posição/modo do jogador para continuar onde parou (opcional p/ saves antigos). */
  playerPosition?: { x: number; z: number; mode: 'boat' | 'foot'; yaw: number } | null;
  tutorialSeen?: boolean;
  /** História dos faróis (Fase A); opcional p/ saves antigos. */
  story?: StoryState;
}

export type AgeProfile = 'mirim_5_8' | 'cartografo_9_11' | 'naturalista_12_14';

export type MunicipalityId = 'manaus' | 'careiro' | 'novo_airao' | 'parintins';

export type GuardianSealId = 'manaus' | 'careiro' | 'novo_airao' | 'parintins';

export type PlayerMode = 'foot' | 'boat';

export type GameScreen = 'title' | 'playing';

export type ActiveModal =
  | null
  | { type: 'dialogue'; targetId: string }
  | { type: 'boat_prep' }
  | { type: 'guardian_puzzle'; municipality: Exclude<MunicipalityId, 'manaus'> }
  | { type: 'atlas'; tab?: 'map' | 'pages'; pageId?: string }
  | { type: 'pause' }
  | { type: 'victory' };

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
  actionType?: 'boat_prep' | 'guardian_puzzle' | 'refuel';
  grantsPageId?: string;
}

export interface InteractableHint {
  id: string;
  kind: 'npc' | 'pier_board' | 'pier_dock' | 'page' | 'shrine' | 'buoy';
  label: string;
  sublabel?: string;
  municipality: MunicipalityId;
  pageId?: string;
  speakerId?: string;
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
}

export interface PersistedExpeditionState {
  ageProfile: AgeProfile;
  adaptive: AdaptiveState;
  coins: number;
  maxCargoKg: number;
  fuel: number;
  maxFuel: number;
  selectedItemIds: string[];
  boatPrepared: boolean;
  seals: Record<GuardianSealId, boolean>;
  collectedPageIds: string[];
  visitedMunicipalities: MunicipalityId[];
  trackedMunicipality: MunicipalityId;
  heartAwakened: boolean;
}

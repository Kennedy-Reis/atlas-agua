import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  DIALOGUES,
  getPoiDock,
  ITACOATIARA_ARRIVAL_RADIUS,
  ITACOATIARA_POI,
  MUNICIPALITIES,
  WORLD_BOUNDS,
  WORLD_COLLECTIBLE_PAGES,
  WORLD_FOREST_CENTERS,
  WORLD_NPCS,
  WORLD_RIVER_POIS,
  WORLD_TREASURE_CRATES,
} from '../data/worldData';
import type {
  BoatUpgrades,
  GameScreen,
  GearState,
  GuardianSealId,
  InteractableHint,
  LiveTelemetry,
  MissionPhaseId,
  MunicipalityId,
  PlayerMode,
  RadarBlip,
  StoryDestination,
  TimeOfDayPreset,
  TradeItemId,
  WildlifeAlertInfo,
} from '../types/game';
import { amazonAudio } from '../audio/amazonAudio';
import {
  buildAmazonBoatModel,
  buildAtlasPagePickup,
  buildDenisModel,
  buildIslandMesh,
  buildMunicipalityLandmarks,
  buildNpcModel,
  buildRainforestInstances,
  createDualRiverWater,
  createProceduralTextures,
  getIslandHeightAt,
  type BoatRig,
  type DenisRig,
  type MonumentHandles,
  type ProceduralTexturePack,
} from './proceduralAssets';
import {
  buildBlockadeBuoyModel,
  buildCheckpointGateModel,
  buildEnhancedAmazonProps,
  buildMegaDragaCoreModel,
  buildMissionBeaconModel,
  buildPirateBoatModel,
  buildRiverJourneyPois,
  buildTreasureCrateModel,
  createAmazonSkyDome,
  TIME_PRESETS,
  type EnhancedWorldHandles,
  type RiverPoiHandles,
  type SkyDomeHandle,
} from './amazonEnvironment';
import {
  buildDenisFlashlightBeam,
  buildForestPeninsulasAndWildlife,
  buildGrappleCoilVfx,
  type ForestWorldHandles,
} from './forestExplorerAssets';
import { buildTradeAndFishingWorld, type TradeWorldHandles } from './tradeWorldAssets';
import { findLandmarkInReach } from './landmarkLogic';
import {
  buildManausLandmarks,
  createLandmarkSignTexture,
  type ManausLandmarkHandles,
} from './manausLandmarkAssets';
import { FishingSceneController } from './fishingSceneController';
import { FollowCameraRig } from './cameraLogic';
import { moveBoat, settleBoat, turnBoat, type BoatPlacement } from './boatHullLogic';
import { getBoatPose, waterHeightAt } from './waterSurface';
import {
  applyContactDrag,
  moveWithCollisions,
  resolvePoint,
  type CircleCollider,
  type CollisionWorld,
} from './collisionLogic';
import { PointerDragTracker } from './pointerDragLogic';
import {
  createBoatWorld,
  getWalkZones,
  PLAYER_MAX_STEP,
  PLAYER_RADIUS,
  VINE_BLOCK_RADIUS,
} from './worldCollision';
import {
  computeBoatStats,
  computeWantedStars,
  getMissionStart,
  getMissionTargets,
  getMissionWaypoints,
  getPursuerSetup,
  MISSION_PHASES,
} from './missionLogic';
import {
  applyGrappleEscapePress,
  consumeAntidote,
  consumeFoodRation,
  evaluateWildlifeAI,
  MUNICIPALITY_BIOMES,
  tickSurvivalVitals,
  type SurvivalVitalsState,
} from './survivalLogic';

export interface EngineSyncState {
  screen: GameScreen;
  modalOpen: boolean;
  boatPrepared: boolean;
  cargoRatio: number;
  cargoItemCount: number;
  fuel: number;
  seals: Record<GuardianSealId, boolean>;
  collectedPageIds: string[];
  collectedCrateIds: string[];
  openedChestIds: string[];
  clearedTrailIds: string[];
  collectedForageIds: string[];
  foodCount: number;
  antidoteCount: number;
  gear: GearState;
  trackedMunicipality: MunicipalityId;
  heartAwakened: boolean;
  missionPhase: MissionPhaseId;
  /** Next lighthouse while the river is free (see getStoryDestination). */
  storyDestination: StoryDestination | null;
  itacoatiaraLit: boolean;
  upgrades: BoatUpgrades;
  timeOfDay: TimeOfDayPreset;
  ageProfile?: import('../types/game').AgeProfile;
}

export interface EngineCallbacks {
  onTelemetry: (telemetry: LiveTelemetry) => void;
  onInteract: (hint: InteractableHint) => void;
  onModeChanged: (mode: PlayerMode) => void;
  onFuelDelta: (delta: number) => void;
  onMunicipalityVisited: (municipality: MunicipalityId) => void;
  onActionPhaseCompleted: (phase: MissionPhaseId) => void;
  onActionPhaseFailed: (reason: 'hull' | 'timer', phase: MissionPhaseId) => void;
  onCrateCollected: (crateId: string, rewardCoins: number, label: string) => void;
  onChestOpened: (
    chestId: string,
    rewardCoins: number,
    rewardFood: number,
    rewardAntidotes: number,
    label: string,
  ) => void;
  onForageCollected: (forageId: string, itemId: TradeItemId, label: string) => void;
  onTrailCleared: (
    trailId: string,
    rewardItemId: TradeItemId,
    rewardCoins: number,
    label: string,
  ) => void;
  onPlayerDefeated: (municipality: MunicipalityId) => void;
  onConsumableUsed: (kind: 'food' | 'antidote') => void;
  onSurvivalToast: (message: string) => void;
  onFishingQuickCast: () => void;
  onContextLost: (lost: boolean) => void;
}

/** Entrada virtual (joystick/botões de toque) alimentada pelo App/HUD. */
export interface VirtualInput {
  /** Eixo lateral -1..1: a pé = direita(+)/esquerda(-); barco = leme (direita +). */
  x: number;
  /** Eixo longitudinal -1..1: frente/acelerar(+), trás/ré(-). */
  y: number;
  /** Corrida a pé / turbo no barco (equivalente ao Shift). */
  boost: boolean;
  /** Borda de subida dispara triggerInteract() (equivalente à tecla E). */
  interact?: boolean;
}

/** Posição persistível do jogador (mesmo formato de PersistedExpeditionState.playerPosition). */
export interface PlayerStateSnapshot {
  x: number;
  z: number;
  mode: PlayerMode;
  yaw: number;
}

interface ActiveMissionTarget {
  id: string;
  kind: 'pirate_boat' | 'blockade_buoy' | 'megadraga_core';
  group: THREE.Group;
  pos: THREE.Vector3;
  basePos: THREE.Vector3;
  yaw: number;
  disabled: boolean;
  attackCooldown: number;
  telegraphTimer: number; // > 0 means charging visible red telegraph ring
  stunTimer: number;
  koTimer: number;
  orbitAngle: number;
}

interface PursuerEnemy {
  group: THREE.Group;
  pos: THREE.Vector3;
  yaw: number;
  stunTimer: number;
  attackCooldown: number;
  telegraphTimer: number;
  active: boolean;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function detectSoftwareGl(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class AmazonWorldEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: ProceduralTexturePack;
  private rainforest: ReturnType<typeof buildRainforestInstances>;
  private enhanced: EnhancedWorldHandles;
  private forestWorld: ForestWorldHandles;
  private tradeWorld: TradeWorldHandles;
  private riverPois: RiverPoiHandles;
  private landmarks: ManausLandmarkHandles;
  private discoveredPoiIds = new Set<string>();
  private flashlightBeam: THREE.Group;
  private grappleCoil: THREE.Group;
  private skyDome: SkyDomeHandle;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private waterUniforms: { uTime: { value: number }; uSunDir: { value: THREE.Vector3 }; uSunColor: { value: THREE.Color } };
  private denis: DenisRig;
  private boat: BoatRig;
  private monuments: MonumentHandles;

  // World interactables
  private pagePickups = new Map<string, { group: THREE.Group; pos: THREE.Vector3; municipality: MunicipalityId }>();
  private cratePickups = new Map<
    string,
    { group: THREE.Group; pos: THREE.Vector3; municipality: MunicipalityId; rewardCoins: number; label: string }
  >();
  private npcEntries: Array<{ id: string; municipality: MunicipalityId; pos: THREE.Vector3; mesh: THREE.Group }> = [];
  private shrineEntries: Array<{ municipality: Exclude<MunicipalityId, 'manaus'>; pos: THREE.Vector3; label: string }> = [];

  // GTA Mission Actors & VFX
  private missionBeacon: THREE.Group;
  private checkpointGate: THREE.Group;
  private activeWaypoints: Array<[number, number]> = [];
  private currentWaypointIndex = 0;
  private activeTargets: ActiveMissionTarget[] = [];
  private pursuers: PursuerEnemy[] = [];
  private missionTimerSec: number | null = null;
  private missionTimerActive = false;
  private activePhaseBuilt: MissionPhaseId | null = null;
  private appliedTimeOfDay: TimeOfDayPreset;
  private baseFogDensity = 0.0011;

  // Character Survival & Wildlife Exploration State
  private vitals: SurvivalVitalsState = {
    health: 100,
    hunger: 100,
    energy: 100,
    poisoned: false,
    flashlightOn: false,
  };
  private grappledByWildlifeId: string | null = null;
  private grappleProgress = 0;
  private wildlifeAlert: WildlifeAlertInfo | null = null;
  private wildlifeAudioCooldown = 0;
  private footDamageInvuln = 0;
  private isFootMoving = false;
  private isFootSprinting = false;
  private inForestZone = false;
  private inFloodedWater = false;
  private fishingController: FishingSceneController;

  // Sonic pulse expanding shockwave VFX
  private sonicRingMesh: THREE.Mesh;
  private sonicPulseAnim = 0; // 0 = inactive, > 0 expanding
  private sonicPulseOrigin = new THREE.Vector3();
  private sonicCooldown = 0;

  // Combat & Action vitals
  private hullHp = 100;
  private maxHullHp = 100;
  private turboCharge = 100;
  private isBoosting = false;
  private damageInvulnTimer = 0;
  private recentAlertTimer = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private failTriggeredForPhase = false;

  // Particle pools (zero-GC)
  private burstMesh: THREE.InstancedMesh;
  private burstParticles: Array<{ pos: THREE.Vector3; vel: THREE.Vector3; life: number; maxLife: number }> = [];
  private wakeMesh: THREE.InstancedMesh;
  private wakeParticles: Array<{ pos: THREE.Vector3; life: number }> = [];
  private wakeSpawnTimer = 0;

  // Player & Boat simulation state
  private mode: PlayerMode = 'foot';
  private playerPos = new THREE.Vector3(0, 2.2, 10);
  private playerYaw = Math.PI;
  private playerVelY = 0;
  private coyoteTimer = 0;
  private walkCycle = 0;
  private stepAudioTimer = 0;

  private boatPos = new THREE.Vector3(
    MUNICIPALITIES.manaus.boatDockPosition[0],
    0,
    MUNICIPALITIES.manaus.boatDockPosition[1],
  );
  private boatYaw = MUNICIPALITIES.manaus.boatDockHeading;
  private boatSpeed = 0;
  private boatTurnTilt = 0;
  private dockedMunicipality: MunicipalityId = 'manaus';

  // Collision worlds: solid props on land, shores on the river
  private propColliders: CircleCollider[] = [];
  private boatWorld: CollisionWorld;

  // Camera rig with manual orbit (yaw + pitch)
  private camPos = new THREE.Vector3(0, 24, 58);
  private camLook = new THREE.Vector3(0, 2, 0);
  private cameraRig = new FollowCameraRig();
  /** False while the title screen or the fishing scene places the camera. */
  private cameraRigSynced = false;
  private cameraDrag = new PointerDragTracker();

  // Input state
  private keys: Record<string, boolean> = {};
  private virtualInput: VirtualInput = { x: 0, y: 0, boost: false };
  // Adaptive quality: 0 = full, downgrades only (pixel ratio steps, then shadows off)
  private qualityTier = 0;
  private frameTimeAccumMs = 0;
  private frameTimeSamples = 0;
  private sunDir = new THREE.Vector3(-0.68, 0.26, -0.52).normalize();
  private jumpBuffered = 0;
  private lastTelemetryEmit = 0;
  private currentInteractable: InteractableHint | null = null;
  private frameId = 0;
  private disposed = false;
  private lastTimeMs = performance.now();
  private elapsed = 0;
  private fuelTickAccum = 0;

  private syncState: EngineSyncState;
  private callbacks: EngineCallbacks;

  constructor(
    container: HTMLElement,
    initialSync: EngineSyncState,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.syncState = initialSync;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.appliedTimeOfDay = initialSync.timeOfDay;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    const coarsePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    const weakDevice =
      coarsePointer &&
      ((navigator.hardwareConcurrency ?? 8) <= 4 ||
        ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, coarsePointer ? 1.5 : 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && !weakDevice;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    // Without this the browser may claim the gesture and cancel the pointer mid-drag.
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.3, 950);
    this.camera.position.copy(this.camPos);

    // Subtle RoomEnvironment PBR reflections (tamed so foliage and river stay richly saturated)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.22;
    pmrem.dispose();

    // Atmospheric Sky Dome + Dynamic Lighting Rig
    this.skyDome = createAmazonSkyDome(initialSync.timeOfDay);
    this.scene.add(this.skyDome.mesh);

    this.hemiLight = new THREE.HemisphereLight(0xffd2a6, 0x264d36, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffcc7a, 2.3);
    this.sunLight.castShadow = this.renderer.shadowMap.enabled;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 320;
    // Tight shadow frustum that follows the player (see updateFollowCamera):
    // crisper shadows + far fewer casters in the shadow pass than world-wide.
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x38d9c8, 0.6);
    this.rimLight.position.set(70, 35, 65);
    this.scene.add(this.rimLight);

    // Textures & World
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    const water = createDualRiverWater(this.isSoftwareGl);
    this.waterUniforms = water.uniforms;
    this.scene.add(water.mesh);

    this.applyTimeOfDay(initialSync.timeOfDay);

    // Build all 4 Amazonas Municipality Islands + Landmarks + Enhanced Living Ecosystem
    (Object.keys(MUNICIPALITIES) as MunicipalityId[]).forEach((id) => {
      this.scene.add(buildIslandMesh(id, this.textures));
    });

    this.monuments = buildMunicipalityLandmarks(this.scene, this.textures);
    this.rainforest = buildRainforestInstances(this.scene);
    this.enhanced = buildEnhancedAmazonProps(this.scene, this.textures);
    this.forestWorld = buildForestPeninsulasAndWildlife(this.scene, this.textures);
    this.tradeWorld = buildTradeAndFishingWorld(this.scene, this.textures);
    this.riverPois = buildRiverJourneyPois(this.scene, this.textures);
    this.landmarks = buildManausLandmarks(this.scene, createLandmarkSignTexture());
    this.propColliders = [
      ...this.monuments.colliders,
      ...this.rainforest.colliders,
      ...this.enhanced.colliders,
      ...this.forestWorld.colliders,
      ...this.tradeWorld.colliders,
      ...this.landmarks.colliders,
    ];
    this.boatWorld = createBoatWorld(this.rainforest.riverbanks);
    this.fishingController = new FishingSceneController(this.scene);

    // Denis & Boat (+ Flashlight & Sucuri Grapple Coil VFX)
    this.denis = buildDenisModel();
    this.flashlightBeam = buildDenisFlashlightBeam();
    this.grappleCoil = buildGrappleCoilVfx();
    this.denis.group.add(this.flashlightBeam, this.grappleCoil);
    const startH = getIslandHeightAt(this.playerPos.x, this.playerPos.z).height;
    this.playerPos.y = startH;
    this.denis.group.position.copy(this.playerPos);
    this.scene.add(this.denis.group);

    this.boat = buildAmazonBoatModel(this.textures);
    this.boat.group.position.copy(this.boatPos);
    this.boat.group.rotation.y = this.boatYaw;
    this.scene.add(this.boat.group);

    // Mission Beacon & Checkpoint Gate
    this.missionBeacon = buildMissionBeaconModel();
    this.missionBeacon.visible = false;
    this.scene.add(this.missionBeacon);

    this.checkpointGate = buildCheckpointGateModel();
    this.checkpointGate.visible = false;
    this.scene.add(this.checkpointGate);

    // Sonic Pulse Shockwave Ring
    this.sonicRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.35, 36),
      new THREE.MeshBasicMaterial({
        color: 0x45f2e4,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.sonicRingMesh.rotation.x = -Math.PI / 2;
    this.sonicRingMesh.visible = false;
    this.scene.add(this.sonicRingMesh);

    // Pre-build 2 pursuer patrol speedboats (activated by getPursuerSetup)
    for (let i = 0; i < 2; i++) {
      const grp = buildPirateBoatModel();
      grp.visible = false;
      this.scene.add(grp);
      this.pursuers.push({
        group: grp,
        pos: new THREE.Vector3(-120 + i * 24, 0, -140),
        yaw: 0,
        stunTimer: 0,
        attackCooldown: 3.5 + i * 1.5,
        telegraphTimer: 0,
        active: false,
      });
    }

    this.setupNpcsPickupsAndCrates();

    // Particle pools
    const burstGeo = new THREE.OctahedronGeometry(0.28, 0);
    const burstMat = new THREE.MeshBasicMaterial({ color: 0xffdf7a });
    this.burstMesh = new THREE.InstancedMesh(burstGeo, burstMat, 72);
    this.burstMesh.frustumCulled = false;
    for (let i = 0; i < 72; i++) {
      this.burstParticles.push({
        pos: new THREE.Vector3(0, -100, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
      });
    }
    this.scene.add(this.burstMesh);

    const wakeGeo = new THREE.CircleGeometry(0.62, 10);
    wakeGeo.rotateX(-Math.PI / 2);
    const wakeMat = new THREE.MeshBasicMaterial({
      color: 0xeaf7f5,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    this.wakeMesh = new THREE.InstancedMesh(wakeGeo, wakeMat, 48);
    this.wakeMesh.frustumCulled = false;
    for (let i = 0; i < 48; i++) {
      this.wakeParticles.push({ pos: new THREE.Vector3(0, -50, 0), life: 0 });
    }
    this.scene.add(this.wakeMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    const stats = computeBoatStats(initialSync.upgrades, initialSync.cargoRatio);
    this.maxHullHp = stats.maxHullHp;
    this.hullHp = stats.maxHullHp;

    this.rebuildMissionActors(initialSync.missionPhase);
    this.applySyncVisuals();
    this.bindEvents();
    this.startLoop();
  }

  private applyTimeOfDay(preset: TimeOfDayPreset): void {
    this.appliedTimeOfDay = preset;
    const cfg = this.skyDome.applyPreset(preset);
    this.baseFogDensity = cfg.fogDensity;
    this.scene.background = cfg.horizon.clone();
    this.scene.fog = new THREE.FogExp2(cfg.fogColor.getHex(), cfg.fogDensity);
    this.sunLight.color.copy(cfg.sunColor);
    this.sunLight.intensity = cfg.sunIntensity;
    this.sunDir.copy(cfg.sunDir);
    this.sunLight.position.copy(cfg.sunDir).multiplyScalar(110);
    this.hemiLight.color.setHex(cfg.hemiSky);
    this.hemiLight.groundColor.setHex(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity;
    this.rimLight.color.setHex(cfg.rimColor);
    this.rimLight.intensity = cfg.rimIntensity;
    this.renderer.toneMappingExposure = cfg.exposure;
    this.waterUniforms.uSunDir.value.copy(cfg.sunDir);
    this.waterUniforms.uSunColor.value.copy(cfg.sunColor);
  }

  private setupNpcsPickupsAndCrates(): void {
    for (const item of WORLD_NPCS) {
      const c = MUNICIPALITIES[item.municipality].islandCenter;
      const x = c[0] + item.offset[0];
      const z = c[1] + item.offset[1];
      const y = getIslandHeightAt(x, z).height;
      const mesh = buildNpcModel(item.shirt, item.hat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.npcEntries.push({
        id: item.id,
        municipality: item.municipality,
        pos: new THREE.Vector3(x, y, z),
        mesh,
      });
    }

    this.shrineEntries = [
      {
        municipality: 'careiro',
        pos: new THREE.Vector3(
          MUNICIPALITIES.careiro.islandCenter[0],
          getIslandHeightAt(MUNICIPALITIES.careiro.islandCenter[0], MUNICIPALITIES.careiro.islandCenter[1] - 3).height,
          MUNICIPALITIES.careiro.islandCenter[1] - 3,
        ),
        label: 'Santuário da Cobra Grande (Boiúna)',
      },
      {
        municipality: 'novo_airao',
        pos: new THREE.Vector3(
          MUNICIPALITIES.novo_airao.islandCenter[0] - 2,
          getIslandHeightAt(MUNICIPALITIES.novo_airao.islandCenter[0] - 2, MUNICIPALITIES.novo_airao.islandCenter[1] - 3).height,
          MUNICIPALITIES.novo_airao.islandCenter[1] - 3,
        ),
        label: 'Altar do Curupira',
      },
      {
        municipality: 'parintins',
        pos: new THREE.Vector3(
          MUNICIPALITIES.parintins.islandCenter[0] - 1,
          getIslandHeightAt(MUNICIPALITIES.parintins.islandCenter[0] - 1, MUNICIPALITIES.parintins.islandCenter[1] - 1).height,
          MUNICIPALITIES.parintins.islandCenter[1] - 1,
        ),
        label: 'Santuário da Iara e Coração da Amazônia',
      },
    ];

    for (const entry of WORLD_COLLECTIBLE_PAGES) {
      const c = MUNICIPALITIES[entry.municipality].islandCenter;
      const x = c[0] + entry.offset[0];
      const z = c[1] + entry.offset[1];
      const y = getIslandHeightAt(x, z).height + 1.15;
      const group = buildAtlasPagePickup();
      group.position.set(x, y, z);
      this.scene.add(group);
      this.pagePickups.set(entry.pageId, {
        group,
        pos: new THREE.Vector3(x, y, z),
        municipality: entry.municipality,
      });
    }

    for (const crate of WORLD_TREASURE_CRATES) {
      const [x, z] = crate.pos;
      const ground = getIslandHeightAt(x, z);
      const y = ground.municipality ? ground.height + 0.1 : 0.12;
      const group = buildTreasureCrateModel();
      group.position.set(x, y, z);
      this.scene.add(group);
      this.cratePickups.set(crate.id, {
        group,
        pos: new THREE.Vector3(x, y, z),
        municipality: crate.municipality,
        rewardCoins: crate.rewardCoins,
        label: crate.label,
      });
    }
  }

  private clearMissionTargets(): void {
    for (const t of this.activeTargets) {
      this.scene.remove(t.group);
      // Free GPU resources: mission target models are built fresh per phase
      // (no pooled/shared assets), but geometry/material can repeat inside a
      // group, so dedupe before disposing to avoid double-dispose.
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      t.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          geometries.add(obj.geometry);
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => materials.add(m));
        }
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => {
        const withMaps = m as THREE.MeshStandardMaterial;
        withMaps.map?.dispose();
        withMaps.emissiveMap?.dispose();
        m.dispose();
      });
    }
    this.activeTargets = [];
  }

  private rebuildMissionActors(phase: MissionPhaseId): void {
    this.activePhaseBuilt = phase;
    this.clearMissionTargets();
    this.failTriggeredForPhase = false;

    const meta = MISSION_PHASES[phase];
    this.activeWaypoints = getMissionWaypoints(phase);
    this.currentWaypointIndex = 0;
    this.missionTimerSec = meta.timeLimitSec;
    this.missionTimerActive = false; // starts when player boards boat or moves!

    const targetSpecs = getMissionTargets(phase);
    targetSpecs.forEach((spec, idx) => {
      const group =
        spec.kind === 'pirate_boat'
          ? buildPirateBoatModel()
          : spec.kind === 'blockade_buoy'
            ? buildBlockadeBuoyModel()
            : buildMegaDragaCoreModel();
      group.position.set(spec.x, 0, spec.z);
      this.scene.add(group);
      this.activeTargets.push({
        id: spec.id,
        kind: spec.kind,
        group,
        pos: new THREE.Vector3(spec.x, 0, spec.z),
        basePos: new THREE.Vector3(spec.x, 0, spec.z),
        yaw: idx * 1.4,
        disabled: false,
        attackCooldown: 2.8 + idx * 1.1,
        telegraphTimer: 0,
        stunTimer: 0,
        koTimer: 0,
        orbitAngle: idx * 2.1,
      });
    });

    // Activate the pursuer speedboats in the phases that have a chase
    const pursuit = getPursuerSetup(phase);
    this.pursuers.forEach((p, idx) => {
      p.active = pursuit !== null;
      p.group.visible = pursuit !== null;
      p.stunTimer = 0;
      p.telegraphTimer = 0;
      p.attackCooldown = 3.2 + idx * 1.8;
      if (pursuit) p.pos.set(pursuit.starts[idx][0], 0, pursuit.starts[idx][1]);
      // Some patrol points sit on a river islet: start on the water beside it.
      const spot = settleBoat({ x: p.pos.x, z: p.pos.z, yaw: p.yaw }, this.boatWorld);
      if (spot) p.pos.set(spot.x, 0, spot.z);
      p.group.position.copy(p.pos);
    });

    this.updateMissionBeaconPlacement();
  }

  private getCurrentObjectiveWorldPos(): [number, number] | null {
    const phase = this.syncState.missionPhase;
    if (this.activeWaypoints.length > 0 && this.currentWaypointIndex < this.activeWaypoints.length) {
      return this.activeWaypoints[this.currentWaypointIndex];
    }
    const aliveTarget = this.activeTargets.find((t) => !t.disabled);
    if (aliveTarget) {
      return [aliveTarget.pos.x, aliveTarget.pos.z];
    }
    if (phase === 'fase1_porto') {
      const d = this.npcEntries.find((n) => n.id === 'dona_raimunda');
      return d ? [d.pos.x, d.pos.z] : [5.5, 9.5];
    }
    if (phase === 'fase2_santuario') {
      const s = this.shrineEntries[0];
      return this.mode === 'boat'
        ? MUNICIPALITIES.careiro.boatDockPosition
        : [s.pos.x, s.pos.z];
    }
    if (phase === 'fase3_santuario') {
      const s = this.shrineEntries[1];
      return this.mode === 'boat'
        ? MUNICIPALITIES.novo_airao.boatDockPosition
        : [s.pos.x, s.pos.z];
    }
    if (this.syncState.storyDestination === 'itacoatiara') {
      const dock = getPoiDock(ITACOATIARA_POI);
      return [dock.x, dock.z];
    }
    if (phase === 'fase5_coracao' || this.syncState.storyDestination === 'parintins') {
      const s = this.shrineEntries[2];
      return this.mode === 'boat'
        ? MUNICIPALITIES.parintins.boatDockPosition
        : [s.pos.x, s.pos.z];
    }
    return null;
  }

  private updateMissionBeaconPlacement(): void {
    // Checkpoint gate for race/convoy phases
    if (this.activeWaypoints.length > 0 && this.currentWaypointIndex < this.activeWaypoints.length) {
      const [wx, wz] = this.activeWaypoints[this.currentWaypointIndex];
      this.checkpointGate.visible = true;
      this.checkpointGate.position.set(wx, 0, wz);
      const nextPt = this.activeWaypoints[this.currentWaypointIndex + 1];
      if (nextPt) {
        this.checkpointGate.rotation.y = Math.atan2(nextPt[0] - wx, nextPt[1] - wz);
      } else {
        this.checkpointGate.rotation.y = 0;
      }
      this.missionBeacon.visible = false;
      return;
    }

    this.checkpointGate.visible = false;
    const objPos = this.getCurrentObjectiveWorldPos();
    if (objPos && this.activeTargets.filter((t) => !t.disabled).length === 0) {
      const h = getIslandHeightAt(objPos[0], objPos[1]).height;
      this.missionBeacon.visible = true;
      this.missionBeacon.position.set(objPos[0], Math.max(0.1, h), objPos[1]);
    } else {
      this.missionBeacon.visible = false;
    }
  }

  public updateSyncState(next: EngineSyncState): void {
    const prev = this.syncState;
    this.syncState = next;

    const stats = computeBoatStats(next.upgrades, next.cargoRatio);
    if (stats.maxHullHp !== this.maxHullHp) {
      const diff = stats.maxHullHp - this.maxHullHp;
      this.maxHullHp = stats.maxHullHp;
      this.hullHp = Math.min(this.maxHullHp, this.hullHp + Math.max(0, diff));
    }

    if (next.timeOfDay !== this.appliedTimeOfDay) {
      this.applyTimeOfDay(next.timeOfDay);
    }

    if (next.missionPhase !== this.activePhaseBuilt) {
      this.rebuildMissionActors(next.missionPhase);
    } else if (next.storyDestination !== prev.storyDestination) {
      this.updateMissionBeaconPlacement();
    }

    this.applySyncVisuals();

    // Celebratory bursts on seals, lighthouses or pages
    if (!prev.itacoatiaraLit && next.itacoatiaraLit) {
      this.spawnBurst(this.riverPois.itacoatiaraLighthouse.lampPos, 34);
    }
    if (!prev.seals.careiro && next.seals.careiro) {
      this.spawnBurst(this.shrineEntries[0].pos, 34);
      this.trauma = Math.min(1, this.trauma + 0.55);
    }
    if (!prev.seals.novo_airao && next.seals.novo_airao) {
      this.spawnBurst(this.shrineEntries[1].pos, 34);
      this.trauma = Math.min(1, this.trauma + 0.55);
    }
    if (!prev.seals.parintins && next.seals.parintins) {
      this.spawnBurst(this.shrineEntries[2].pos, 52);
      this.trauma = Math.min(1, this.trauma + 0.75);
    }
    if (next.collectedPageIds.length > prev.collectedPageIds.length) {
      this.spawnBurst(this.playerPos, 18);
    }
  }

  private applySyncVisuals(): void {
    const visibleCrates = Math.min(this.boat.cargoCrates.length, Math.max(1, this.syncState.cargoItemCount));
    this.boat.cargoCrates.forEach((crate, idx) => {
      crate.visible = idx < visibleCrates;
    });
    this.boat.armorTrim.visible = this.syncState.upgrades.hullLevel >= 2;
    this.boat.sonarDish.scale.setScalar(
      this.syncState.upgrades.sonarLevel === 1 ? 1.0 : this.syncState.upgrades.sonarLevel === 2 ? 1.22 : 1.45,
    );

    this.pagePickups.forEach((item, pageId) => {
      item.group.visible = !this.syncState.collectedPageIds.includes(pageId);
    });
    this.cratePickups.forEach((item, crateId) => {
      item.group.visible = !this.syncState.collectedCrateIds.includes(crateId);
    });
    this.forestWorld.chests.forEach((chest, chestId) => {
      const opened = this.syncState.openedChestIds.includes(chestId);
      chest.opened = opened;
      chest.lidPivot.rotation.x = opened ? -1.15 : 0;
      chest.glowRing.visible = !opened;
    });
    this.tradeWorld.forageSpots.forEach((spot, forageId) => {
      const collected = this.syncState.collectedForageIds.includes(forageId);
      spot.collected = collected;
      spot.group.visible = !collected;
    });
    this.tradeWorld.blockedTrails.forEach((trail, trailId) => {
      const cleared = this.syncState.clearedTrailIds.includes(trailId);
      trail.cleared = cleared;
      trail.group.visible = !cleared;
    });
    this.flashlightBeam.scale.setScalar(this.syncState.gear.hasStrongFlashlight ? 1.32 : 1.0);

    this.monuments.cobraRings.forEach((ring) => {
      const mat = ring.material as THREE.MeshStandardMaterial;
      if (this.syncState.seals.careiro) {
        mat.color.setHex(0x4bf0e0);
        mat.emissive.setHex(0x26c6b8);
        mat.emissiveIntensity = 1.65;
      } else {
        mat.color.setHex(0x3f6e6b);
        mat.emissive.setHex(0x164a47);
        mat.emissiveIntensity = 0.45;
      }
    });

    const flameMat = this.monuments.curupiraFlame.material as THREE.MeshStandardMaterial;
    if (this.syncState.seals.novo_airao) {
      flameMat.color.setHex(0xffe066);
      flameMat.emissive.setHex(0x4fa85d);
      flameMat.emissiveIntensity = 1.8;
    } else {
      // Unlit look from buildMunicipalityLandmarks, needed after switching stories.
      flameMat.color.setHex(0xe86a33);
      flameMat.emissive.setHex(0xd44b1f);
      flameMat.emissiveIntensity = 1.0;
    }

    this.monuments.iaraCrystals.forEach((c) => {
      const mat = c.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = this.syncState.seals.parintins ? 1.9 : 0.65;
    });

    this.riverPois.itacoatiaraLighthouse.setLit(this.syncState.itacoatiaraLit);
  }

  public repairBoatFull(): void {
    const stats = computeBoatStats(this.syncState.upgrades, this.syncState.cargoRatio);
    this.maxHullHp = stats.maxHullHp;
    this.hullHp = stats.maxHullHp;
    this.turboCharge = 100;
    this.spawnBurst(this.boatPos, 24);
  }

  public retryCurrentPhase(): void {
    this.repairBoatFull();
    const phase = this.syncState.missionPhase;
    this.rebuildMissionActors(phase);
    const meta = MISSION_PHASES[phase];
    if (meta.isActionPhase) {
      const startMunicipality: MunicipalityId =
        phase === 'fase1_corrida'
          ? 'manaus'
          : phase === 'fase2_interceptar'
            ? 'manaus'
            : phase === 'fase3_bloqueio'
              ? 'careiro'
              : phase === 'fase4_comboio'
                ? 'novo_airao'
                : 'parintins';
      const m = MUNICIPALITIES[startMunicipality];
      this.placeBoat(
        getMissionStart(phase) ?? {
          x: m.boatDockPosition[0],
          z: m.boatDockPosition[1],
          yaw: m.boatDockHeading,
        },
      );
      this.boatSpeed = 0;
      this.mode = 'boat';
      this.cameraRig.resetView();
      this.callbacks.onModeChanged('boat');
    }
    this.emitTelemetry();
  }

  public triggerSonicPulse(): void {
    if (this.syncState.screen !== 'playing' || this.syncState.modalOpen) return;
    if (this.mode !== 'boat') return;
    if (this.sonicCooldown > 0) return;

    const stats = computeBoatStats(this.syncState.upgrades, this.syncState.cargoRatio);
    this.sonicCooldown = stats.sonarCooldownSec;
    this.sonicPulseAnim = 0.01;
    this.sonicPulseOrigin.set(this.boatPos.x, 0.35, this.boatPos.z);
    this.sonicRingMesh.position.copy(this.sonicPulseOrigin);
    this.sonicRingMesh.scale.setScalar(1);
    this.sonicRingMesh.visible = true;

    amazonAudio.playSonicPulse();
    this.trauma = Math.min(1, this.trauma + 0.32);

    let hitSomething = false;

    // Damage/disable mission targets in radius
    for (const target of this.activeTargets) {
      if (target.disabled) continue;
      const dist = Math.hypot(target.pos.x - this.boatPos.x, target.pos.z - this.boatPos.z);
      if (dist <= stats.sonarRadius) {
        target.disabled = true;
        target.koTimer = 0.48;
        hitSomething = true;
        this.recentAlertTimer = 6.0;
        this.spawnBurst(target.pos, 32);
        amazonAudio.playTargetDisable();
      }
    }

    // Stun & push back pursuing patrol boats
    for (const pursuer of this.pursuers) {
      if (!pursuer.active) continue;
      const dist = Math.hypot(pursuer.pos.x - this.boatPos.x, pursuer.pos.z - this.boatPos.z);
      if (dist <= stats.sonarRadius * 1.1) {
        pursuer.stunTimer = 3.8;
        pursuer.telegraphTimer = 0;
        hitSomething = true;
        const pushX = pursuer.pos.x - this.boatPos.x;
        const pushZ = pursuer.pos.z - this.boatPos.z;
        const len = Math.max(0.1, Math.hypot(pushX, pushZ));
        const pushed = moveBoat(
          { x: pursuer.pos.x, z: pursuer.pos.z, yaw: pursuer.yaw },
          (pushX / len) * 6.5,
          (pushZ / len) * 6.5,
          this.boatWorld,
        );
        pursuer.pos.x = pushed.x;
        pursuer.pos.z = pushed.z;
        this.spawnBurst(pursuer.pos, 18);
      }
    }

    if (hitSomething) {
      this.hitstopTimer = 0.045;
      this.trauma = Math.min(1, this.trauma + 0.45);
    }

    // Check if all targets for this action phase are now disabled!
    if (this.activeTargets.length > 0 && this.activeTargets.every((t) => t.disabled)) {
      this.callbacks.onActionPhaseCompleted(this.syncState.missionPhase);
    }
  }

  /**
   * Entrada virtual de toque (joystick + botões do HUD), somada ao teclado
   * nos dois modos. Chame a cada mudança do joystick; para parar, envie
   * { x: 0, y: 0, boost: false }. Valores fora de -1..1 são clampados.
   * - x: a pé = direita(+)/esquerda(-) relativo à câmera; barco = leme (direita +)
   * - y: frente/acelerar(+), trás/ré(-)
   * - boost: corrida a pé / turbo no barco (equivalente ao Shift)
   * - interact: true na borda de subida dispara triggerInteract() (tecla E)
   */
  public setVirtualInput(input: VirtualInput): void {
    const clampAxis = (v: number) =>
      Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0;
    const wasInteracting = Boolean(this.virtualInput.interact);
    this.virtualInput = {
      x: clampAxis(input.x),
      y: clampAxis(input.y),
      boost: Boolean(input.boost),
      interact: Boolean(input.interact),
    };
    if (this.virtualInput.interact && !wasInteracting) {
      this.triggerInteract();
    }
  }

  /** Snapshot persistível da posição/modo/yaw atuais (para o App salvar). */
  public getPlayerState(): PlayerStateSnapshot {
    return this.mode === 'boat'
      ? { x: this.boatPos.x, z: this.boatPos.z, mode: 'boat', yaw: this.boatYaw }
      : { x: this.playerPos.x, z: this.playerPos.z, mode: 'foot', yaw: this.playerYaw };
  }

  /**
   * Restaura posição/modo/yaw salvos (ex.: continuar onde parou).
   * A pé: encaixa no chão da ilha mais próxima e atraca o barco nela.
   * De barco: posiciona o barco nas coordenadas (clampadas aos limites do mundo).
   */
  public restorePlayerState(state: PlayerStateSnapshot): void {
    if (!state || !Number.isFinite(state.x) || !Number.isFinite(state.z)) return;
    const x = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, state.x));
    const z = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, state.z));
    const yaw = Number.isFinite(state.yaw) ? state.yaw : 0;
    this.fishingController.stop(this.denis);
    this.boatSpeed = 0;
    this.isBoosting = false;
    if (state.mode === 'boat') {
      this.mode = 'boat';
      // Older saves may overlap a shore or a pier; without free water nearby, use the Manaus dock.
      const { boatDockPosition: dock, boatDockHeading } = MUNICIPALITIES.manaus;
      const spot = settleBoat({ x, z, yaw }, this.boatWorld) ?? {
        x: dock[0],
        z: dock[1],
        yaw: boatDockHeading,
      };
      this.placeBoat(spot);
      this.boat.group.position.copy(this.boatPos);
      this.boat.group.rotation.set(0, this.boatYaw, 0);
      this.playerPos.set(spot.x, 1.2, spot.z);
      this.playerYaw = this.boatYaw;
      if (this.missionTimerSec !== null) this.missionTimerActive = true;
    } else {
      // Dock the boat at the nearest port so boarding stays coherent.
      let nearest: MunicipalityId = 'manaus';
      let best = Infinity;
      for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
        const c = MUNICIPALITIES[id].islandCenter;
        const d = Math.hypot(x - c[0], z - c[1]);
        if (d < best) {
          best = d;
          nearest = id;
        }
      }
      const m = MUNICIPALITIES[nearest];
      this.mode = 'foot';
      this.dockedMunicipality = nearest;
      this.boatPos.set(m.boatDockPosition[0], 0, m.boatDockPosition[1]);
      this.boatYaw = m.boatDockHeading;
      this.boat.group.position.copy(this.boatPos);
      this.boat.group.rotation.set(0, this.boatYaw, 0);
      // If the saved spot is not on walkable land, fall back to the pier.
      const ground = getIslandHeightAt(x, z);
      // Older saves may sit inside props that are solid now: step out of them.
      const spot = resolvePoint({ x, z }, PLAYER_RADIUS, this.getFootWorld());
      if (ground.municipality === nearest && ground.height > 0.3 && spot.settled) {
        this.playerPos.set(spot.x, getIslandHeightAt(spot.x, spot.z).height, spot.z);
      } else {
        const dirX = m.islandCenter[0] - m.pierPosition[0];
        const dirZ = m.islandCenter[1] - m.pierPosition[1];
        const len = Math.max(0.01, Math.hypot(dirX, dirZ));
        const px = m.pierPosition[0] + (dirX / len) * 5.2;
        const pz = m.pierPosition[1] + (dirZ / len) * 5.2;
        this.playerPos.set(px, getIslandHeightAt(px, pz).height, pz);
      }
      this.playerYaw = yaw;
      this.playerVelY = 0;
    }
    this.cameraRig.resetView();
    this.denis.group.position.copy(this.playerPos);
    this.denis.group.rotation.set(0, this.playerYaw, 0);
    this.evaluateInteractable();
    this.callbacks.onModeChanged(this.mode);
    this.emitTelemetry();
  }

  /**
   * Replaces the whole running expedition. Unlike updateSyncState, which only
   * applies differences, nothing from the previous story survives: mission
   * actors and timer, hull, vitals, wildlife, discovered points and input all
   * restart, even when both stories are in the same phase.
   */
  public loadExpedition(next: EngineSyncState, position: PlayerStateSnapshot | null): void {
    this.syncState = next;

    // Input and running activities
    this.keys = {};
    this.virtualInput = { x: 0, y: 0, boost: false };
    this.cameraDrag.cancel();
    this.jumpBuffered = 0;
    this.fishingController.stop(this.denis);

    // Survival and exploration
    this.discoveredPoiIds.clear();
    this.vitals = {
      health: 100,
      hunger: 100,
      energy: 100,
      poisoned: false,
      flashlightOn: false,
    };
    this.flashlightBeam.visible = false;
    this.grappledByWildlifeId = null;
    this.grappleProgress = 0;
    this.grappleCoil.visible = false;
    this.wildlifeAlert = null;
    this.wildlifeAudioCooldown = 0;
    this.footDamageInvuln = 0;
    this.isFootMoving = false;
    this.isFootSprinting = false;
    this.inForestZone = false;
    this.inFloodedWater = false;
    for (const w of this.forestWorld.wildlife) {
      w.pos.copy(w.homePos);
      w.group.position.copy(w.homePos);
      w.state = 'idle';
      w.cooldownSec = 0;
      (w.warnRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    // Boat condition and combat
    const stats = computeBoatStats(next.upgrades, next.cargoRatio);
    this.maxHullHp = stats.maxHullHp;
    this.hullHp = stats.maxHullHp;
    this.turboCharge = 100;
    this.isBoosting = false;
    this.fuelTickAccum = 0;
    this.damageInvulnTimer = 0;
    this.recentAlertTimer = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.sonicCooldown = 0;
    this.sonicPulseAnim = 0;
    this.sonicRingMesh.visible = false;
    for (const p of this.burstParticles) p.life = 0;
    for (const p of this.wakeParticles) p.life = 0;

    // Starting point in Manaus, replaced below when the story has a saved position
    const manaus = MUNICIPALITIES.manaus;
    this.mode = 'foot';
    this.dockedMunicipality = 'manaus';
    this.boatPos.set(manaus.boatDockPosition[0], 0, manaus.boatDockPosition[1]);
    this.boatYaw = manaus.boatDockHeading;
    this.boatSpeed = 0;
    this.boatTurnTilt = 0;
    this.boat.group.position.copy(this.boatPos);
    this.boat.group.rotation.set(0, this.boatYaw, 0);
    this.playerPos.set(0, getIslandHeightAt(0, 10).height, 10);
    this.playerYaw = Math.PI;
    this.playerVelY = 0;
    this.coyoteTimer = 0;
    this.denis.group.position.copy(this.playerPos);
    this.denis.group.rotation.set(0, this.playerYaw, 0);

    if (next.timeOfDay !== this.appliedTimeOfDay) this.applyTimeOfDay(next.timeOfDay);
    this.rebuildMissionActors(next.missionPhase);
    this.applySyncVisuals();

    // Restoring on the boat also starts the timer of a timed phase.
    if (position) this.restorePlayerState(position);
    this.updateMissionBeaconPlacement();
    this.cameraRig.resetView();
    this.cameraRigSynced = false;
    this.evaluateInteractable();
    this.emitTelemetry();
  }

  public triggerInteract(): void {
    if (this.syncState.screen !== 'playing' || this.syncState.modalOpen) return;
    if (!this.currentInteractable) return;

    if (this.currentInteractable.kind === 'pier_board') {
      if (!this.syncState.boatPrepared) {
        this.callbacks.onInteract({
          id: 'need_prep',
          kind: 'npc',
          label: 'Preparar o barco primeiro',
          municipality: 'manaus',
          speakerId: 'dona_raimunda',
        });
        return;
      }
      this.enterBoat();
      return;
    }

    if (this.currentInteractable.kind === 'pier_dock') {
      this.dockAtMunicipality(this.currentInteractable.municipality);
      return;
    }

    if (this.currentInteractable.kind === 'chest' && this.currentInteractable.chestId) {
      const chest = this.forestWorld.chests.get(this.currentInteractable.chestId);
      if (chest && !chest.opened) {
        chest.opened = true;
        chest.lidPivot.rotation.x = -1.15;
        chest.glowRing.visible = false;
        amazonAudio.playChestOpen();
        this.spawnBurst(chest.pos, 26);
        this.callbacks.onChestOpened(
          chest.spec.id,
          chest.spec.rewardCoins,
          chest.spec.rewardFood,
          chest.spec.rewardAntidotes,
          chest.spec.label,
        );
      }
      return;
    }

    if (this.currentInteractable.kind === 'forage' && this.currentInteractable.forageId) {
      const spot = this.tradeWorld.forageSpots.get(this.currentInteractable.forageId);
      if (spot && !spot.collected) {
        this.callbacks.onForageCollected(spot.spec.id, spot.spec.itemId, spot.spec.label);
      }
      return;
    }

    if (this.currentInteractable.kind === 'blocked_trail' && this.currentInteractable.trailId) {
      const trail = this.tradeWorld.blockedTrails.get(this.currentInteractable.trailId);
      if (trail && !trail.cleared) {
        if (!this.syncState.gear.hasMachete) {
          amazonAudio.playWrong();
          this.callbacks.onSurvivalToast(
            'Trilha fechada por cipós! Compre o Facão da Mata na Feira do porto.',
          );
          return;
        }
        trail.cleared = true;
        trail.group.visible = false;
        amazonAudio.playMacheteSlash();
        this.spawnBurst(trail.pos, 26);
        this.callbacks.onTrailCleared(
          trail.spec.id,
          trail.spec.rewardItemId,
          trail.spec.rewardCoins,
          trail.spec.label,
        );
      }
      return;
    }

    if (this.currentInteractable.kind === 'fishing' && this.currentInteractable.spotId) {
      this.startFishingAtSpot(this.currentInteractable.spotId);
      return;
    }

    this.callbacks.onInteract(this.currentInteractable);
  }

  public startFishingAtSpot(spotId: string): void {
    const spot = this.tradeWorld.fishingSpots.get(spotId);
    if (!spot) return;
    amazonAudio.playClick();
    this.grappledByWildlifeId = null;
    this.grappleCoil.visible = false;
    this.fishingController.start(spot, this.denis, this.syncState.gear);
    this.emitTelemetry();
  }

  public castFishingLine(useBait: boolean): void {
    if (!this.fishingController.active) return;
    this.fishingController.cast(useBait, this.syncState.gear);
    this.emitTelemetry();
  }

  public setFishingReeling(reeling: boolean): void {
    if (!this.fishingController.active) return;
    this.fishingController.setReeling(reeling);
  }

  public retryFishing(): void {
    if (!this.fishingController.active) return;
    this.fishingController.retry(this.denis, this.syncState.gear);
    this.emitTelemetry();
  }

  public exitFishing(): void {
    if (!this.fishingController.active) return;
    amazonAudio.playClick();
    this.fishingController.stop(this.denis);
    this.emitTelemetry();
  }

  public isFishingActive(): boolean {
    return this.fishingController.active;
  }

  public applyDirectVitalsBoost(hungerDelta: number, healthDelta = 0, energyDelta = 0): void {
    this.vitals = {
      ...this.vitals,
      hunger: Math.min(100, Math.max(0, this.vitals.hunger + hungerDelta)),
      health: Math.min(100, Math.max(1, this.vitals.health + healthDelta)),
      energy: Math.min(100, Math.max(0, this.vitals.energy + energyDelta)),
    };
    amazonAudio.playEat();
    this.spawnBurst(this.playerPos, 10);
  }

  public toggleFlashlight(): void {
    if (this.mode !== 'foot' || this.syncState.screen !== 'playing' || this.syncState.modalOpen) return;
    if (!this.vitals.flashlightOn && this.vitals.energy < 4) {
      this.callbacks.onSurvivalToast('Energia baixa demais para a Lanterna!');
      return;
    }
    this.vitals.flashlightOn = !this.vitals.flashlightOn;
    this.flashlightBeam.visible = this.vitals.flashlightOn;
    amazonAudio.playFlashlightToggle(this.vitals.flashlightOn);
  }

  /** Also called by the inventory dialog, so an open dialog must not block it. */
  public useFoodItem(): void {
    if (this.syncState.screen !== 'playing') return;
    const res = consumeFoodRation(this.vitals, this.syncState.foodCount);
    if (!res.used) {
      this.callbacks.onSurvivalToast(
        this.syncState.foodCount <= 0
          ? 'Sem Frutas/Açaí! Encontre baús na floresta ou compre no Estaleiro [U].'
          : 'Vida e Fome já estão cheias!',
      );
      return;
    }
    this.vitals = res.vitals;
    amazonAudio.playEat();
    this.spawnBurst(this.playerPos, 10);
    this.callbacks.onConsumableUsed('food');
    this.callbacks.onSurvivalToast('Açaí & Frutas consumidos · +45 Fome, +22 Vida!');
  }

  /** Also called by the inventory dialog, so an open dialog must not block it. */
  public useAntidoteItem(): void {
    if (this.syncState.screen !== 'playing') return;
    const res = consumeAntidote(this.vitals, this.syncState.antidoteCount, this.syncState.ageProfile ?? 'mirim_5_8');
    if (!res.used) {
      this.callbacks.onSurvivalToast(
        res.message ??
          (!this.vitals.poisoned
            ? 'Você não está envenenado.'
            : 'Sem kit de socorro! Procure ajuda num porto — soro é só no hospital.'),
      );
      return;
    }
    this.vitals = res.vitals;
    amazonAudio.playAntidote();
    this.spawnBurst(this.playerPos, 14);
    this.callbacks.onConsumableUsed('antidote');
    this.callbacks.onSurvivalToast(res.message ?? 'Kit de socorro usado: estável por um tempo. Soro é só no hospital!');
  }

  public tapGrappleEscape(): void {
    if (!this.grappledByWildlifeId) return;
    const biome = MUNICIPALITY_BIOMES[this.dockedMunicipality];
    const res = applyGrappleEscapePress(this.grappleProgress, biome.difficulty, this.syncState.ageProfile ?? 'mirim_5_8');
    this.grappleProgress = res.nextProgress;
    if (res.escaped) {
      const snake = this.forestWorld.wildlife.find((w) => w.id === this.grappledByWildlifeId);
      if (snake) {
        snake.state = 'cooldown';
        snake.cooldownSec = 7.5;
      }
      this.grappledByWildlifeId = null;
      this.grappleProgress = 0;
      this.grappleCoil.visible = false;
      this.footDamageInvuln = 1.6;
      this.trauma = Math.min(1, this.trauma + 0.35);
      amazonAudio.playGrappleBreak();
      this.spawnBurst(this.playerPos, 18);
      this.callbacks.onSurvivalToast('Você se soltou da Sucuri! Afaste-se rápido!');
    } else {
      amazonAudio.playGrappleTap();
      this.trauma = Math.min(1, this.trauma + 0.14);
    }
  }

  public enterBoat(): void {
    this.mode = 'boat';
    this.boatSpeed = 0;
    this.cameraRig.resetView();
    this.vitals.flashlightOn = false;
    this.flashlightBeam.visible = false;
    this.grappledByWildlifeId = null;
    this.grappleProgress = 0;
    this.grappleCoil.visible = false;
    this.wildlifeAlert = null;
    if (this.missionTimerSec !== null) {
      this.missionTimerActive = true;
    }
    amazonAudio.playSplash();
    this.updateMissionBeaconPlacement();
    this.callbacks.onModeChanged('boat');
  }

  public dockAtMunicipality(id: MunicipalityId): void {
    const m = MUNICIPALITIES[id];
    this.mode = 'foot';
    this.dockedMunicipality = id;
    this.boatSpeed = 0;
    this.isBoosting = false;
    this.hullHp = this.maxHullHp; // Gentle dock hull repair!
    this.vitals.health = Math.min(100, Math.max(this.vitals.health, 80));
    this.vitals.energy = 100;
    this.grappledByWildlifeId = null;
    this.grappleProgress = 0;
    this.grappleCoil.visible = false;
    this.boatPos.set(m.boatDockPosition[0], 0, m.boatDockPosition[1]);
    this.boatYaw = m.boatDockHeading;
    this.boat.group.position.copy(this.boatPos);
    this.boat.group.rotation.set(0, this.boatYaw, 0);

    const dirToCenterX = m.islandCenter[0] - m.pierPosition[0];
    const dirToCenterZ = m.islandCenter[1] - m.pierPosition[1];
    const len = Math.max(0.01, Math.hypot(dirToCenterX, dirToCenterZ));
    const px = m.pierPosition[0] + (dirToCenterX / len) * 5.2;
    const pz = m.pierPosition[1] + (dirToCenterZ / len) * 5.2;
    const py = getIslandHeightAt(px, pz).height;
    this.playerPos.set(px, py, pz);
    this.playerYaw = Math.atan2(dirToCenterX, dirToCenterZ);
    this.playerVelY = 0;
    this.cameraRig.resetView();

    amazonAudio.playSplash();
    this.updateMissionBeaconPlacement();
    this.callbacks.onMunicipalityVisited(id);
    this.callbacks.onModeChanged('foot');
  }

  public resetToManaus(): void {
    this.fishingController.stop(this.denis);
    this.repairBoatFull();
    this.vitals = {
      health: 100,
      hunger: 100,
      energy: 100,
      poisoned: false,
      flashlightOn: false,
    };
    this.flashlightBeam.visible = false;
    this.dockAtMunicipality('manaus');
    this.playerPos.set(0, getIslandHeightAt(0, 10).height, 10);
    this.playerYaw = Math.PI;
  }

  public spawnBurst(origin: THREE.Vector3, count = 24): void {
    let spawned = 0;
    for (const p of this.burstParticles) {
      if (p.life <= 0) {
        p.pos.copy(origin);
        p.pos.y += 1.0;
        const a = Math.random() * Math.PI * 2;
        const sp = 2.8 + Math.random() * 5.5;
        p.vel.set(Math.cos(a) * sp, 4.2 + Math.random() * 4.5, Math.sin(a) * sp);
        p.maxLife = 0.75 + Math.random() * 0.55;
        p.life = p.maxLife;
        spawned++;
        if (spawned >= count) break;
      }
    }
  }

  private getBoatPlacement(): BoatPlacement {
    return { x: this.boatPos.x, z: this.boatPos.z, yaw: this.boatYaw };
  }

  private placeBoat(boat: BoatPlacement): void {
    this.boatPos.set(boat.x, 0, boat.z);
    this.boatYaw = boat.yaw;
  }

  /** Moves the boat along the shores; returns how much of the push was blocked (0..1). */
  private moveBoatBy(dx: number, dz: number): number {
    const moved = moveBoat(this.getBoatPlacement(), dx, dz, this.boatWorld);
    this.placeBoat(moved);
    return moved.blocked;
  }

  /** Turns the boat without swinging the hull over a shore or pier. */
  private turnBoatBy(angle: number): void {
    this.placeBoat(turnBoat(this.getBoatPlacement(), angle, this.boatWorld));
  }

  /** Sets the boat, and the player when aboard, on the current waves. */
  private floatBoat(): void {
    const aboard = this.mode === 'boat';
    const pose = getBoatPose(
      {
        ...this.getBoatPlacement(),
        speed: aboard ? this.boatSpeed : 0,
        turnTilt: aboard ? this.boatTurnTilt : 0,
      },
      this.elapsed,
    );
    const { group, seatAnchor } = this.boat;
    group.position.set(this.boatPos.x, pose.y, this.boatPos.z);
    group.rotation.set(pose.pitch, this.boatYaw, pose.roll);
    if (!aboard) return;
    this.playerPos.copy(seatAnchor).applyEuler(group.rotation).add(group.position);
    this.playerYaw = this.boatYaw;
    this.denis.group.position.copy(this.playerPos);
    this.denis.group.rotation.copy(group.rotation);
  }

  /** Solid props, uncut vines and walkable land around the docked municipality. */
  private getFootWorld(): CollisionWorld {
    const colliders = [...this.propColliders];
    this.tradeWorld.blockedTrails.forEach((trail) => {
      if (trail.cleared) return;
      colliders.push({ x: trail.pos.x, z: trail.pos.z, r: VINE_BLOCK_RADIUS - PLAYER_RADIUS });
    });
    return { colliders, zones: getWalkZones(this.dockedMunicipality) };
  }

  private applyHullDamage(amount: number, knockX: number, knockZ: number): void {
    if (this.damageInvulnTimer > 0 || this.failTriggeredForPhase) return;
    this.damageInvulnTimer = 0.95;
    this.hullHp = Math.max(0, this.hullHp - amount);
    this.trauma = Math.min(1, this.trauma + 0.65);
    this.hitstopTimer = 0.04;
    this.recentAlertTimer = 6.0;
    amazonAudio.playHullHit();
    this.spawnBurst(this.boatPos, 16);

    const len = Math.max(0.1, Math.hypot(knockX, knockZ));
    this.moveBoatBy((knockX / len) * 2.2, (knockZ / len) * 2.2);

    if (this.hullHp <= 0) {
      this.failTriggeredForPhase = true;
      this.boatSpeed = 0;
      this.callbacks.onActionPhaseFailed('hull', this.syncState.missionPhase);
    }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (this.syncState.screen !== 'playing' || this.syncState.modalOpen) return;

    // Dedicated live 3D Fishing controls!
    if (this.fishingController.active) {
      if (e.code === 'Space') {
        e.preventDefault();
        if (this.fishingController.phase === 'fighting') {
          this.fishingController.setReeling(true);
        } else if (
          !e.repeat &&
          (this.fishingController.phase === 'ready' || this.fishingController.phase === 'escaped')
        ) {
          this.callbacks.onFishingQuickCast();
        }
      }
      return;
    }

    if (e.code === 'Space' && this.mode === 'foot') {
      e.preventDefault();
      if (this.grappledByWildlifeId) {
        this.tapGrappleEscape();
      } else {
        this.jumpBuffered = 0.14;
      }
    }
    if (e.code === 'KeyE') {
      this.triggerInteract();
    }
    if (e.code === 'KeyG' && this.currentInteractable?.kind === 'fishing') {
      this.triggerInteract();
    }
    if (e.code === 'KeyF') {
      this.triggerSonicPulse();
    }
    if (e.code === 'KeyL') {
      this.toggleFlashlight();
    }
    if (e.code === 'Digit1') {
      this.useFoodItem();
    }
    if (e.code === 'Digit2') {
      this.useAntidoteItem();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
    if (e.code === 'Space' && this.fishingController.active) {
      this.fishingController.setReeling(false);
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.syncState.screen !== 'playing' || this.syncState.modalOpen) return;
    this.cameraDrag.start(e.pointerId, e.clientX, e.clientY);
  };

  private onPointerMove = (e: PointerEvent) => {
    const { dx, dy } = this.cameraDrag.move(e.pointerId, e.clientX, e.clientY);
    this.cameraRig.drag(dx, dy);
  };

  private onPointerUp = (e: PointerEvent) => {
    const isTap = this.cameraDrag.end(e.pointerId);
    // Quick click on canvas in boat mode triggers Sonic Pulse!
    if (isTap && this.mode === 'boat') {
      this.triggerSonicPulse();
    }
  };

  private onPointerCancel = (e: PointerEvent) => {
    this.cameraDrag.cancel(e.pointerId);
  };

  private onBlur = () => {
    this.keys = {};
    this.virtualInput = { x: 0, y: 0, boost: false };
    this.cameraDrag.cancel();
    this.fishingController.setReeling(false);
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.keys = {};
      this.virtualInput = { x: 0, y: 0, boost: false };
      this.cameraDrag.cancel();
      this.fishingController.setReeling(false);
    }
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - this.lastTimeMs) / 1000, 0.05);
      this.lastTimeMs = now;

      this.updateSimulation(rawDt, now);
      this.renderer.render(this.scene, this.camera);
      this.trackFrameTimeForQuality(rawDt);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  /**
   * Qualidade adaptativa simples (só rebaixa, nunca oscila): se o frame
   * médio ficar acima de ~26ms por uma janela sustentada, reduz o
   * pixelRatio em degraus e, no último degrau, desliga as sombras.
   */
  private trackFrameTimeForQuality(rawDt: number): void {
    if (this.isSoftwareGl || this.qualityTier >= 3) return;
    if (this.elapsed < 4) return; // warmup: shader compile / first frames
    this.frameTimeAccumMs += rawDt * 1000;
    this.frameTimeSamples++;
    if (this.frameTimeSamples < 120) return;
    const avgMs = this.frameTimeAccumMs / this.frameTimeSamples;
    this.frameTimeAccumMs = 0;
    this.frameTimeSamples = 0;
    if (avgMs < 26) return;
    this.qualityTier++;
    const pixelRatioSteps = [1.5, 1.25, 1];
    const nextRatio = pixelRatioSteps[this.qualityTier - 1];
    if (this.renderer.getPixelRatio() > nextRatio) {
      this.renderer.setPixelRatio(nextRatio);
      this.onResize();
    }
    if (this.qualityTier >= 3 && this.renderer.shadowMap.enabled) {
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      this.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            m.needsUpdate = true;
          });
        }
      });
    }
  }

  private updateSimulation(rawDt: number, nowMs: number): void {
    // Hitstop pauses gameplay sim briefly while trauma & VFX still tick
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      this.trauma = Math.max(0, this.trauma - rawDt * 1.4);
      this.updateParticles(rawDt);
      return;
    }

    const dt = rawDt;
    this.elapsed += dt;
    this.waterUniforms.uTime.value = this.elapsed;
    this.skyDome.uniforms.uTime.value = this.elapsed;
    this.skyDome.mesh.position.copy(this.camera.position);

    this.damageInvulnTimer = Math.max(0, this.damageInvulnTimer - dt);
    this.sonicCooldown = Math.max(0, this.sonicCooldown - dt);
    this.recentAlertTimer = Math.max(0, this.recentAlertTimer - dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.65);

    this.updateAmbientEcosystem(dt);
    this.updateSonicRing(dt);
    this.updateParticles(dt);

    // Title screen cinematic golden-hour orbit flyover
    if (this.syncState.screen === 'title') {
      this.floatBoat();
      const orbitAngle = this.elapsed * 0.11;
      _camGoal.set(
        Math.sin(orbitAngle) * 64,
        22 + Math.sin(this.elapsed * 0.35) * 3.5,
        Math.cos(orbitAngle) * 64 + 8,
      );
      _lookGoal.set(-10, 4, 8);
      this.camera.position.lerp(_camGoal, 1 - Math.exp(-2.5 * dt));
      this.camLook.lerp(_lookGoal, 1 - Math.exp(-2.5 * dt));
      this.camera.lookAt(this.camLook);
      this.camPos.copy(this.camera.position);
      this.cameraRigSynced = false;
      return;
    }

    // Active Gameplay Simulation
    if (!this.syncState.modalOpen) {
      if (this.fishingController.active) {
        this.isFootMoving = false;
        this.isFootSprinting = false;
        this.fishingController.update(
          dt,
          this.elapsed,
          this.denis,
          this.syncState.gear,
          this.camera,
          this.camPos,
          this.camLook,
          (t) => {
            this.trauma = Math.min(1, this.trauma + t);
          },
        );
      } else {
        if (this.keys['KeyQ']) this.cameraRig.rotate(dt * 1.9, 0);
        if (this.keys['KeyC']) this.cameraRig.rotate(-dt * 1.9, 0);

        if (this.mode === 'foot') {
          this.updateFootMovement(dt);
        } else {
          this.isFootMoving = false;
          this.isFootSprinting = false;
          this.updateBoatMovement(dt);
        }

        this.updateMissionGameplay(dt);
        this.updateWildlifeAndVitals(dt);
        this.checkCrateAutoCollect();
        if (this.mode === 'boat') {
          for (const poi of WORLD_RIVER_POIS) {
            if (this.discoveredPoiIds.has(poi.id)) continue;
            if (Math.hypot(this.boatPos.x - poi.pos[0], this.boatPos.z - poi.pos[1]) < poi.radius + 16) {
              this.discoveredPoiIds.add(poi.id);
              this.spawnBurst(_vec3A.set(poi.pos[0], 2.5, poi.pos[1]), 20);
              this.callbacks.onSurvivalToast(`Descobriu: ${poi.name}!`);
            }
          }
        }
      }
    }

    // The water keeps moving behind dialogs and at the dock, so the boat does too.
    if (this.mode === 'foot') this.boat.turboFlame.visible = false;
    this.floatBoat();

    if (this.fishingController.active) {
      this.cameraRigSynced = false;
      this.camera.position.copy(this.camPos);
      if (this.trauma > 0.01) {
        const shake = this.trauma * this.trauma * 0.45;
        this.camera.position.x += (Math.random() - 0.5) * shake;
        this.camera.position.y += (Math.random() - 0.5) * shake;
      }
      this.camera.lookAt(this.camLook);
    } else {
      this.updateFollowCamera(dt);
      this.evaluateInteractable();
    }

    const telemetryInterval = this.fishingController.active ? 50 : 85;
    if (nowMs - this.lastTelemetryEmit > telemetryInterval) {
      this.lastTelemetryEmit = nowMs;
      this.emitTelemetry();
    }
  }

  private updateAmbientEcosystem(dt: number): void {
    // Pink dolphins
    this.monuments.dolphins.forEach((d, i) => {
      const a = d.userData.angle + this.elapsed * (0.35 + i * 0.06);
      const r = d.userData.radius;
      const nc = MUNICIPALITIES.novo_airao.islandCenter;
      const x = nc[0] + Math.cos(a) * r;
      const z = nc[1] + Math.sin(a) * r;
      const leap = Math.sin(this.elapsed * 2.1 + i * 2.0);
      const y = leap > 0.25 ? (leap - 0.25) * 2.4 : -0.35;
      d.position.set(x, y, z);
      d.rotation.y = -a;
      d.rotation.x = Math.cos(this.elapsed * 2.1 + i * 2.0) * 0.45;
    });

    // Circling macaws with flapping wings
    for (const m of this.enhanced.macaws) {
      const a = m.phase + this.elapsed * m.speed;
      const x = m.centerX + Math.cos(a) * m.radius;
      const z = m.centerZ + Math.sin(a) * m.radius;
      const y = m.altitude + Math.sin(this.elapsed * 1.8 + m.phase) * 1.2;
      m.group.position.set(x, y, z);
      m.group.rotation.y = -a;
      const flap = Math.sin(this.elapsed * 9.5 + m.phase) * 0.55;
      m.leftWing.rotation.z = flap;
      m.rightWing.rotation.z = -flap;
    }

    // Fireflies / pollen motes
    for (let i = 0; i < this.enhanced.fireflySeeds.length; i++) {
      const f = this.enhanced.fireflySeeds[i];
      _dummy.position.set(
        f.x + Math.sin(this.elapsed * 0.9 + f.phase) * 1.1,
        f.y + Math.cos(this.elapsed * 1.4 + f.phase) * 0.6,
        f.z + Math.cos(this.elapsed * 0.8 + f.phase) * 1.1,
      );
      const pulse = 0.65 + Math.sin(this.elapsed * 3.5 + f.phase) * 0.4;
      _dummy.scale.setScalar(pulse);
      _dummy.updateMatrix();
      this.enhanced.fireflies.setMatrixAt(i, _dummy.matrix);
    }
    this.enhanced.fireflies.instanceMatrix.needsUpdate = true;

    // Whirlpools spin
    for (const wp of this.enhanced.whirlpools) {
      wp.group.rotation.y -= dt * 2.3;
    }

    // Friendly ribeirinho river traffic
    for (const fb of this.enhanced.friendlyBoats) {
      const a = fb.phase + this.elapsed * fb.speed;
      const x = fb.orbitCenter[0] + Math.cos(a) * fb.orbitRadiusX;
      const z = fb.orbitCenter[1] + Math.sin(a) * fb.orbitRadiusZ;
      const dx = -Math.sin(a) * fb.orbitRadiusX * fb.speed;
      const dz = Math.cos(a) * fb.orbitRadiusZ * fb.speed;
      // The model's hull bottom is just above its origin, so sink it into the water.
      fb.group.position.set(x, waterHeightAt(x, z, this.elapsed) - 0.3, z);
      fb.group.rotation.y = Math.atan2(dx, dz);
    }

    // Monuments & collectibles
    this.monuments.iaraCrystals.forEach((c, i) => {
      c.rotation.y += dt * (0.7 + i * 0.15);
      c.position.y += Math.sin(this.elapsed * 2.2 + i) * dt * 0.18;
    });

    this.monuments.waterfallRibbons.forEach((r, i) => {
      r.position.y = 4.2 - ((this.elapsed * 2.2 + i * 0.4) % 0.6) * 0.25;
    });

    const targetHeartScale = this.syncState.heartAwakened ? 1.32 : 0.72;
    const hs = THREE.MathUtils.damp(this.monuments.heartMonument.scale.x, targetHeartScale, 3.5, dt);
    this.monuments.heartMonument.scale.setScalar(hs);
    const core = this.monuments.heartMonument.getObjectByName('heartCore');
    if (core) core.rotation.y += dt * (this.syncState.heartAwakened ? 1.9 : 0.6);

    this.pagePickups.forEach((item, idx) => {
      if (!item.group.visible) return;
      item.group.rotation.y += dt * 1.5;
      item.group.position.y = item.pos.y + Math.sin(this.elapsed * 2.5 + idx.length) * 0.2;
    });

    this.cratePickups.forEach((item, idx) => {
      if (!item.group.visible) return;
      item.group.rotation.y += dt * 0.9;
      item.group.position.y = item.pos.y + Math.sin(this.elapsed * 2.2 + idx.length) * 0.12;
    });

    // Animate fishing spots, market stall lanterns & forage rings
    this.tradeWorld.fishingSpots.forEach((spot, id) => {
      const pulse = 0.85 + Math.sin(this.elapsed * 2.6 + id.length) * 0.28;
      spot.rippleRing.scale.setScalar(pulse);
      const jumpPhase = (this.elapsed * 0.9 + id.length * 0.7) % 3.2;
      if (jumpPhase < 0.7) {
        const arc = Math.sin((jumpPhase / 0.7) * Math.PI);
        spot.jumpingFish.visible = true;
        spot.jumpingFish.position.y = 0.12 + arc * 0.95;
        spot.jumpingFish.rotation.y = this.elapsed * 2.5;
      } else {
        spot.jumpingFish.visible = false;
      }
    });
    this.tradeWorld.marketStalls.forEach((stall, id) => {
      stall.signLantern.rotation.y += dt * 1.6;
      stall.signLantern.position.y = 3.05 + Math.sin(this.elapsed * 2.4 + id.length) * 0.08;
    });
    this.tradeWorld.forageSpots.forEach((spot, id) => {
      if (!spot.group.visible) return;
      const p = 0.92 + Math.sin(this.elapsed * 3.0 + id.length) * 0.12;
      spot.glowRing.scale.setScalar(p);
    });

    this.riverPois.itacoatiaraLighthouse.update(dt);

    // Beacon & checkpoint animations
    if (this.missionBeacon.visible) {
      const dia = this.missionBeacon.getObjectByName('beaconDiamond');
      if (dia) {
        dia.rotation.y += dt * 2.2;
        dia.position.y = 4.5 + Math.sin(this.elapsed * 3.0) * 0.45;
      }
    }
    if (this.checkpointGate.visible) {
      const arrow = this.checkpointGate.getObjectByName('gateArrow');
      if (arrow) {
        arrow.rotation.y += dt * 2.4;
        arrow.position.y = 7.4 + Math.sin(this.elapsed * 3.6) * 0.5;
      }
    }

    // Hanging forest vines gentle breeze sway
    for (const vine of this.forestWorld.vines) {
      const ph = (vine.userData.phase as number) || 0;
      vine.rotation.z = Math.sin(this.elapsed * 1.35 + ph) * 0.08;
    }
  }

  private updateSonicRing(dt: number): void {
    if (this.sonicPulseAnim <= 0) return;
    this.sonicPulseAnim += dt * 2.6;
    const stats = computeBoatStats(this.syncState.upgrades, this.syncState.cargoRatio);
    const radius = Math.min(stats.sonarRadius, this.sonicPulseAnim * stats.sonarRadius);
    this.sonicRingMesh.scale.setScalar(Math.max(1, radius));
    const mat = this.sonicRingMesh.material as THREE.MeshBasicMaterial;
    mat.opacity = Math.max(0, 1 - this.sonicPulseAnim * 0.95);
    if (this.sonicPulseAnim >= 1.05) {
      this.sonicPulseAnim = 0;
      this.sonicRingMesh.visible = false;
    }
  }

  private updateMissionGameplay(dt: number): void {
    // 1. Timed race / convoy timer & checkpoints
    if (this.missionTimerSec !== null && this.missionTimerActive && !this.failTriggeredForPhase) {
      this.missionTimerSec = Math.max(0, this.missionTimerSec - dt);
      if (this.missionTimerSec <= 0) {
        this.failTriggeredForPhase = true;
        this.missionTimerActive = false;
        this.callbacks.onActionPhaseFailed('timer', this.syncState.missionPhase);
        return;
      }
    }

    if (
      this.mode === 'boat' &&
      this.activeWaypoints.length > 0 &&
      this.currentWaypointIndex < this.activeWaypoints.length
    ) {
      const [wx, wz] = this.activeWaypoints[this.currentWaypointIndex];
      const dist = Math.hypot(this.boatPos.x - wx, this.boatPos.z - wz);
      if (dist < 7.8) {
        amazonAudio.playCheckpoint();
        this.spawnBurst(_vec3A.set(wx, 1.5, wz), 22);
        this.turboCharge = Math.min(100, this.turboCharge + 30);
        this.currentWaypointIndex++;
        if (this.currentWaypointIndex >= this.activeWaypoints.length) {
          this.missionTimerActive = false;
          // Already won: a hit before the next phase is built must not count as a defeat.
          this.failTriggeredForPhase = true;
          this.checkpointGate.visible = false;
          this.callbacks.onActionPhaseCompleted(this.syncState.missionPhase);
        } else {
          this.updateMissionBeaconPlacement();
        }
      }
    }

    // 2. Active Mission Targets (Pirate Boats, Blockade Buoys, Mega-Draga Cores)
    for (const t of this.activeTargets) {
      if (t.disabled) {
        // KO topple & sink animation (0.48s)
        if (t.koTimer > 0) {
          t.koTimer = Math.max(0, t.koTimer - dt);
          t.group.position.y -= dt * 4.5;
          t.group.rotation.z += dt * 3.2;
          if (t.koTimer <= 0) t.group.visible = false;
        }
        continue;
      }

      const beacon = t.group.getObjectByName('enemyBeacon');
      if (beacon) beacon.rotation.y += dt * 3.5;

      // Pirate Boats orbit/flank around Encontro das Águas; Mega-Draga & Buoys hold position
      if (t.kind === 'pirate_boat') {
        t.orbitAngle += dt * 0.45;
        t.pos.x = t.basePos.x + Math.cos(t.orbitAngle) * 7.5;
        t.pos.z = t.basePos.z + Math.sin(t.orbitAngle) * 7.5;
        t.yaw = -t.orbitAngle;
        t.group.position.set(t.pos.x, Math.sin(this.elapsed * 2.4 + t.orbitAngle) * 0.12, t.pos.z);
        t.group.rotation.y = t.yaw;
      } else {
        t.group.position.set(t.pos.x, Math.sin(this.elapsed * 2.1 + t.orbitAngle) * 0.1, t.pos.z);
      }

      // Telegraphed Shockwave Attack (Pirate Boats & Mega-Draga Cores)
      if (this.mode === 'boat' && (t.kind === 'pirate_boat' || t.kind === 'megadraga_core')) {
        const distToPlayer = Math.hypot(this.boatPos.x - t.pos.x, this.boatPos.z - t.pos.z);
        const attackRange = t.kind === 'megadraga_core' ? 22 : 16;
        const ring = t.group.getObjectByName('telegraphRing') as THREE.Mesh | undefined;

        if (t.telegraphTimer > 0) {
          t.telegraphTimer -= dt;
          const totalWindup = t.kind === 'megadraga_core' ? 0.8 : 0.65;
          const progress = 1 - Math.max(0, t.telegraphTimer / totalWindup);
          if (ring) {
            const scale = 1 + progress * (t.kind === 'megadraga_core' ? 6.0 : 4.2);
            ring.scale.setScalar(scale);
            (ring.material as THREE.MeshBasicMaterial).opacity = 0.78 * (1 - progress * 0.25);
          }
          if (t.telegraphTimer <= 0) {
            if (ring) {
              ring.scale.setScalar(1);
              (ring.material as THREE.MeshBasicMaterial).opacity = 0;
            }
            if (distToPlayer < attackRange * 0.78) {
              this.applyHullDamage(
                t.kind === 'megadraga_core' ? 24 : 16,
                this.boatPos.x - t.pos.x,
                this.boatPos.z - t.pos.z,
              );
            }
            t.attackCooldown = t.kind === 'megadraga_core' ? 3.0 : 3.4;
          }
        } else {
          t.attackCooldown = Math.max(0, t.attackCooldown - dt);
          if (t.attackCooldown <= 0 && distToPlayer < attackRange) {
            t.telegraphTimer = t.kind === 'megadraga_core' ? 0.8 : 0.65;
            amazonAudio.playEnemyTelegraph();
            this.recentAlertTimer = 5.0;
          }
        }
      }
    }

    // 3. Pursuer Patrol Boats
    const pursueSpeed = getPursuerSetup(this.syncState.missionPhase)?.speed ?? 0;
    for (const p of this.pursuers) {
      if (!p.active) continue;
      const beacon = p.group.getObjectByName('enemyBeacon');
      if (beacon) beacon.rotation.y += dt * 4.5;

      if (p.stunTimer > 0) {
        p.stunTimer = Math.max(0, p.stunTimer - dt);
        p.group.rotation.z = Math.sin(this.elapsed * 18) * 0.22;
        p.group.position.set(p.pos.x, 0.1, p.pos.z);
        continue;
      }
      p.group.rotation.z = 0;

      if (this.mode === 'boat') {
        const dx = this.boatPos.x - p.pos.x;
        const dz = this.boatPos.z - p.pos.z;
        const dist = Math.max(0.01, Math.hypot(dx, dz));
        if (dist > 6.5 && dist < 85) {
          const nx = dx / dist;
          const nz = dz / dist;
          const turned = turnBoat(
            { x: p.pos.x, z: p.pos.z, yaw: p.yaw },
            Math.atan2(nx, nz) - p.yaw,
            this.boatWorld,
          );
          const step = pursueSpeed * dt;
          const moved = moveBoat(turned, nx * step, nz * step, this.boatWorld);
          p.pos.set(moved.x, 0, moved.z);
          p.yaw = moved.yaw;
        }

        // Telegraphed ram/shockwave if close
        const ring = p.group.getObjectByName('telegraphRing') as THREE.Mesh | undefined;
        if (p.telegraphTimer > 0) {
          p.telegraphTimer -= dt;
          const prog = 1 - Math.max(0, p.telegraphTimer / 0.6);
          if (ring) {
            ring.scale.setScalar(1 + prog * 3.8);
            (ring.material as THREE.MeshBasicMaterial).opacity = 0.72;
          }
          if (p.telegraphTimer <= 0) {
            if (ring) {
              ring.scale.setScalar(1);
              (ring.material as THREE.MeshBasicMaterial).opacity = 0;
            }
            if (dist < 11) {
              this.applyHullDamage(18, dx, dz);
            }
            p.attackCooldown = 3.2;
          }
        } else {
          p.attackCooldown = Math.max(0, p.attackCooldown - dt);
          if (dist < 12.5 && p.attackCooldown <= 0) {
            p.telegraphTimer = 0.6;
            amazonAudio.playEnemyTelegraph();
            this.recentAlertTimer = 6.0;
          }
        }
      }
      p.group.position.set(p.pos.x, Math.sin(this.elapsed * 2.8) * 0.12, p.pos.z);
      p.group.rotation.y = p.yaw;
    }

    // 4. River Whirlpool Hazards
    if (this.mode === 'boat') {
      for (const wp of this.enhanced.whirlpools) {
        const dx = wp.pos.x - this.boatPos.x;
        const dz = wp.pos.z - this.boatPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < wp.radius + 3.2) {
          // Gentle vortex pull + minor damage if right in core
          const pull = this.isBoosting ? 2.2 : 6.2;
          const len = Math.max(0.1, dist);
          this.moveBoatBy((dx / len) * pull * dt, (dz / len) * pull * dt);
          this.turnBoatBy(dt * 0.9);
          if (dist < 3.4) {
            this.applyHullDamage(12, -dx, -dz);
          }
        }
      }
    }
  }

  private checkCrateAutoCollect(): void {
    const px = this.mode === 'boat' ? this.boatPos.x : this.playerPos.x;
    const pz = this.mode === 'boat' ? this.boatPos.z : this.playerPos.z;
    this.cratePickups.forEach((crate, id) => {
      if (!crate.group.visible) return;
      const dist = Math.hypot(px - crate.pos.x, pz - crate.pos.z);
      if (dist < (this.mode === 'boat' ? 4.8 : 2.6)) {
        crate.group.visible = false;
        amazonAudio.playPageCollect();
        this.spawnBurst(crate.pos, 20);
        this.callbacks.onCrateCollected(id, crate.rewardCoins, crate.label);
      }
    });
  }

  private handlePlayerFootDefeat(): void {
    const portId = this.dockedMunicipality;
    const m = MUNICIPALITIES[portId];

    // Respawn safely at the last port with vitals restored & poison cured
    this.vitals = {
      health: 100,
      hunger: 75,
      energy: 100,
      poisoned: false,
      flashlightOn: false,
    };
    this.flashlightBeam.visible = false;
    this.grappledByWildlifeId = null;
    this.grappleProgress = 0;
    this.grappleCoil.visible = false;
    this.wildlifeAlert = null;
    this.footDamageInvuln = 2.0;

    // Brief cooldown on wildlife in this municipality
    for (const w of this.forestWorld.wildlife) {
      if (w.municipality === portId) {
        w.cooldownSec = Math.max(w.cooldownSec, 5.0);
        w.state = 'cooldown';
      }
    }

    const dirX = m.islandCenter[0] - m.pierPosition[0];
    const dirZ = m.islandCenter[1] - m.pierPosition[1];
    const len = Math.max(0.01, Math.hypot(dirX, dirZ));
    const px = m.pierPosition[0] + (dirX / len) * 5.2;
    const pz = m.pierPosition[1] + (dirZ / len) * 5.2;
    this.playerPos.set(px, getIslandHeightAt(px, pz).height, pz);
    this.playerVelY = 0;
    amazonAudio.playWrong();
    this.callbacks.onPlayerDefeated(portId);
  }

  private updateWildlifeAndVitals(dt: number): void {
    this.footDamageInvuln = Math.max(0, this.footDamageInvuln - dt);
    this.wildlifeAudioCooldown = Math.max(0, this.wildlifeAudioCooldown - dt);

    // Check if Denis is inside the municipality's forest hinterland zone & flooded várzea
    const biome = MUNICIPALITY_BIOMES[this.dockedMunicipality];
    const forestCenter = WORLD_FOREST_CENTERS[this.dockedMunicipality];
    const distToForest = Math.hypot(
      this.playerPos.x - forestCenter[0],
      this.playerPos.z - forestCenter[1],
    );
    this.inForestZone = this.mode === 'foot' && distToForest < biome.forestRadius + 3.5;
    this.inFloodedWater = this.inForestZone && biome.hasFloodedVarzea;

    // Dynamic biome fog (thick mist in Novo Airão & jungle haze in Parintins)
    if (this.scene.fog instanceof THREE.FogExp2) {
      const targetFog = this.inForestZone
        ? this.baseFogDensity + biome.extraFogDensity
        : this.baseFogDensity;
      this.scene.fog.density = THREE.MathUtils.damp(this.scene.fog.density, targetFog, 2.2, dt);
      const basePreset = TIME_PRESETS[this.appliedTimeOfDay];
      if (this.inForestZone && this.dockedMunicipality === 'novo_airao') {
        this.scene.fog.color.lerp(new THREE.Color(0x88b3a8), 1 - Math.exp(-1.8 * dt));
      } else {
        this.scene.fog.color.lerp(basePreset.fogColor, 1 - Math.exp(-2.0 * dt));
      }
    }

    // 1. Tick Survival Vitals (Health, Hunger, Energy, Poison, Grapple)
    const tick = tickSurvivalVitals(this.vitals, {
      dt,
      isOnFoot: this.mode === 'foot',
      isMoving: this.isFootMoving,
      isSprinting: this.isFootSprinting,
      isGrappled: this.grappledByWildlifeId !== null,
      hasStrongFlashlight: this.syncState.gear.hasStrongFlashlight,
      ageProfile: this.syncState.ageProfile ?? 'mirim_5_8',
    });
    this.vitals = tick.vitals;
    if (tick.flashlightAutoOff) {
      this.flashlightBeam.visible = false;
      this.callbacks.onSurvivalToast('Energia esgotada · Lanterna desligada!');
    }
    this.flashlightBeam.visible = this.mode === 'foot' && this.vitals.flashlightOn;
    this.grappleCoil.visible = this.grappledByWildlifeId !== null;
    if (this.grappleCoil.visible) {
      this.grappleCoil.rotation.y += dt * 4.5;
    }

    if (tick.fainted) {
      if (tick.recoveryMessage) this.callbacks.onSurvivalToast(tick.recoveryMessage);
      this.handlePlayerFootDefeat();
      return;
    }

    // 2. Update Wildlife AI on current municipality (only active when player is on foot)
    let closestAlert: WildlifeAlertInfo | null = null;
    let closestAlertDist = Infinity;

    const facingX = Math.sin(this.playerYaw);
    const facingZ = Math.cos(this.playerYaw);

    for (const w of this.forestWorld.wildlife) {
      const isLocal = this.mode === 'foot' && w.municipality === this.dockedMunicipality;
      w.cooldownSec = Math.max(0, w.cooldownSec - dt);

      if (!isLocal) {
        (w.warnRing.material as THREE.MeshBasicMaterial).opacity = 0;
        continue;
      }

      const dx = this.playerPos.x - w.pos.x;
      const dz = this.playerPos.z - w.pos.z;
      const distToPlayer = Math.hypot(dx, dz);
      const distToHome = Math.hypot(w.pos.x - w.homePos.x, w.pos.z - w.homePos.z);

      // Check if player's flashlight cone is aimed toward this animal
      const toAnimalX = -dx / Math.max(0.01, distToPlayer);
      const toAnimalZ = -dz / Math.max(0.01, distToPlayer);
      const flashlightFacingAnimal = facingX * toAnimalX + facingZ * toAnimalZ > 0.35;

      const decision = evaluateWildlifeAI({
        kind: w.kind,
        distToPlayer,
        distToHome,
        playerSprinting: this.isFootSprinting,
        playerFlashlightOn: this.vitals.flashlightOn,
        flashlightFacingAnimal,
        aggroMultiplier: biome.aggroMultiplier,
        cooldownSec: w.cooldownSec,
        currentState: this.grappledByWildlifeId === w.id ? 'grapple' : w.state,
        ageProfile: this.syncState.ageProfile ?? 'mirim_5_8',
      });

      w.state = decision.nextState;

      // Movement according to state
      if (w.state === 'advance' && distToPlayer > 0.4) {
        const nx = dx / distToPlayer;
        const nz = dz / distToPlayer;
        w.pos.x += nx * w.baseSpeed * dt;
        w.pos.z += nz * w.baseSpeed * dt;
        w.yaw = Math.atan2(nx, nz);
      } else if (w.state === 'retreat' && distToHome > 0.4) {
        const hx = w.homePos.x - w.pos.x;
        const hz = w.homePos.z - w.pos.z;
        const hLen = Math.max(0.01, distToHome);
        const retreatSpeed = decision.repelledByLightOrRun ? w.baseSpeed * 1.15 : w.baseSpeed * 0.72;
        w.pos.x += (hx / hLen) * retreatSpeed * dt;
        w.pos.z += (hz / hLen) * retreatSpeed * dt;
        w.yaw = Math.atan2(hx / hLen, hz / hLen);
      } else if (w.state === 'grapple') {
        w.pos.x = THREE.MathUtils.damp(w.pos.x, this.playerPos.x, 8, dt);
        w.pos.z = THREE.MathUtils.damp(w.pos.z, this.playerPos.z, 8, dt);
      }

      const wy = getIslandHeightAt(w.pos.x, w.pos.z).height;
      w.pos.y = wy;
      w.group.position.copy(w.pos);
      w.group.rotation.y = w.yaw;

      // Subtle procedural animal animations
      if (w.kind === 'jacare' && w.bodyParts[0]) {
        const tailFreq = w.state === 'advance' || w.state === 'retreat' ? 11 : 2.5;
        w.bodyParts[0].rotation.y = Math.sin(this.elapsed * tailFreq + w.phase) * 0.35;
      } else if (w.kind === 'sucuri') {
        w.bodyParts.forEach((part, idx) => {
          part.position.y =
            (idx === w.bodyParts.length - 1 ? 0.72 : 0.34) +
            Math.sin(this.elapsed * 4.5 + idx * 0.7 + w.phase) * 0.08;
        });
      } else if (w.kind === 'jararaca' && w.bodyParts[0]) {
        const shake = decision.warnLevel !== 'none' ? Math.sin(this.elapsed * 26) * 0.14 : 0;
        w.bodyParts[0].rotation.z = shake;
      }

      // Ground warning ring pulse
      const ringMat = w.warnRing.material as THREE.MeshBasicMaterial;
      if (decision.warnLevel === 'danger') {
        ringMat.opacity = 0.55 + Math.sin(this.elapsed * 12) * 0.25;
      } else if (decision.warnLevel === 'near') {
        ringMat.opacity = 0.28 + Math.sin(this.elapsed * 6) * 0.14;
      } else {
        ringMat.opacity = 0;
      }

      // Apply strikes, grapple, or venom
      if (decision.startGrapple && !this.grappledByWildlifeId && this.footDamageInvuln <= 0) {
        this.grappledByWildlifeId = w.id;
        this.grappleProgress = 10;
        this.vitals.health = Math.max(0, this.vitals.health - decision.inflictBiteDamage);
        this.trauma = Math.min(1, this.trauma + 0.55);
        amazonAudio.playAnimalStrike();
        this.callbacks.onSurvivalToast('A Sucuri te prendeu! Aperte o botão ESCAPAR rapidamente!');
      } else if (decision.inflictBiteDamage > 0 && this.footDamageInvuln <= 0) {
        this.footDamageInvuln = 1.4;
        w.cooldownSec = 3.8;
        this.vitals.health = Math.max(0, this.vitals.health - decision.inflictBiteDamage);
        this.trauma = Math.min(1, this.trauma + 0.5);
        amazonAudio.playAnimalStrike();
        this.spawnBurst(this.playerPos, 12);

        if (decision.inflictPoison) {
          this.vitals.poisoned = true;
          this.callbacks.onSurvivalToast('Picada de jararaca! Não aperte nem chupe: use o kit de socorro e procure ajuda — soro é só no hospital.');
        } else {
          this.callbacks.onSurvivalToast('Mordida de jacaré! Corra ou use a lanterna!');
        }
      }

      if (this.vitals.health <= 1) {
        this.callbacks.onSurvivalToast('Você desmaiou e acordou no porto, em segurança. Ninguém se machucou de verdade.');
        this.handlePlayerFootDefeat();
        return;
      }

      // Track closest proximity alert for HUD + sound
      if (decision.warnLevel !== 'none' && distToPlayer < closestAlertDist) {
        closestAlertDist = distToPlayer;
        const label =
          w.kind === 'jacare'
            ? 'Jacaré na Margem'
            : w.kind === 'sucuri'
              ? 'Sucuri Escondida'
              : 'Jararaca na Trilha';
        const tip =
          w.kind === 'jacare'
            ? 'Use a lanterna ou corra para fazê-lo recuar'
            : w.kind === 'sucuri'
              ? 'Mantenha distância ou prepare o botão ESCAPAR se for preso'
              : 'Desvie da trilha — picada precisa de hospital';
        closestAlert = {
          kind: w.kind,
          label,
          tip,
          level: decision.warnLevel,
          distanceM: Math.max(1, Math.round(distToPlayer)),
        };
      }
    }

    if (closestAlert && this.wildlifeAudioCooldown <= 0) {
      amazonAudio.playWildlifeWarn(closestAlert.kind);
      this.wildlifeAudioCooldown = closestAlert.level === 'danger' ? 2.4 : 4.2;
    }
    this.wildlifeAlert = closestAlert;
  }

  private updateFootMovement(dt: number): void {
    // Locked in place while grappled by Sucuri
    if (this.grappledByWildlifeId) {
      this.isFootMoving = false;
      this.isFootSprinting = false;
      this.denis.group.position.copy(this.playerPos);
      this.denis.group.rotation.set(0, this.playerYaw, Math.sin(this.elapsed * 22) * 0.08);
      return;
    }

    const forward = Math.max(
      -1,
      Math.min(
        1,
        (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
          (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) +
          this.virtualInput.y,
      ),
    );
    const right = Math.max(
      -1,
      Math.min(
        1,
        (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
          (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) +
          this.virtualInput.x,
      ),
    );
    const wantsSprint = Boolean(
      this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.virtualInput.boost,
    );
    const sprinting = wantsSprint && this.vitals.energy > 4;
    const floodedMult = this.inFloodedWater
      ? this.syncState.gear.hasBoots
        ? 1.18
        : 0.68
      : 1.0;
    const speed = (sprinting ? 13.4 : 9.4) * floodedMult;
    let moving = false;

    if (forward !== 0 || right !== 0) {
      moving = true;
      _vec3A.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
      _vec3A.y = 0;
      _vec3A.normalize();
      _vec3B.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
      _vec3B.y = 0;
      _vec3B.normalize();

      const moveX = _vec3A.x * forward + _vec3B.x * right;
      const moveZ = _vec3A.z * forward + _vec3B.z * right;
      const len = Math.max(0.001, Math.hypot(moveX, moveZ));
      const nx = moveX / len;
      const nz = moveZ / len;
      // Analog magnitude (joystick tilt) scales speed; keyboard stays full.
      const analogScale = Math.min(1, len);

      const step = speed * analogScale * dt;
      const moved = moveWithCollisions(
        this.playerPos,
        { x: this.playerPos.x + nx * step, z: this.playerPos.z + nz * step },
        PLAYER_RADIUS,
        this.getFootWorld(),
        PLAYER_MAX_STEP,
      );
      this.playerPos.x = moved.x;
      this.playerPos.z = moved.z;

      const targetYaw = Math.atan2(nx, nz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-12 * dt));
    }

    this.isFootMoving = moving;
    this.isFootSprinting = moving && sprinting;

    const groundInfo = getIslandHeightAt(this.playerPos.x, this.playerPos.z);
    const groundY = Math.max(0.95, groundInfo.height);
    const onGround = this.playerPos.y <= groundY + 0.08 && this.playerVelY <= 0;

    if (onGround) {
      this.coyoteTimer = 0.12;
      this.playerPos.y = groundY;
      this.playerVelY = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      this.playerVelY -= 22 * dt;
    }

    if (this.jumpBuffered > 0) {
      this.jumpBuffered = Math.max(0, this.jumpBuffered - dt);
      if (this.coyoteTimer > 0) {
        this.playerVelY = 8.6;
        this.coyoteTimer = 0;
        this.jumpBuffered = 0;
        amazonAudio.playJump();
      }
    }

    this.playerPos.y = Math.max(groundY, this.playerPos.y + this.playerVelY * dt);

    if (moving && onGround) {
      this.walkCycle += dt * (sprinting ? 14.5 : 11);
      const swing = Math.sin(this.walkCycle) * 0.68;
      this.denis.leftLeg.rotation.x = swing;
      this.denis.rightLeg.rotation.x = -swing;
      this.denis.leftArm.rotation.x = -swing * 0.72;
      this.denis.rightArm.rotation.x = swing * 0.72;

      this.stepAudioTimer -= dt;
      if (this.stepAudioTimer <= 0) {
        this.stepAudioTimer = sprinting ? 0.24 : 0.34;
        amazonAudio.playStep();
      }
    } else {
      this.denis.leftLeg.rotation.x = THREE.MathUtils.damp(this.denis.leftLeg.rotation.x, 0, 10, dt);
      this.denis.rightLeg.rotation.x = THREE.MathUtils.damp(this.denis.rightLeg.rotation.x, 0, 10, dt);
      this.denis.leftArm.rotation.x = THREE.MathUtils.damp(this.denis.leftArm.rotation.x, 0, 10, dt);
      this.denis.rightArm.rotation.x = THREE.MathUtils.damp(this.denis.rightArm.rotation.x, 0, 10, dt);
    }

    this.denis.group.position.copy(this.playerPos);
    this.denis.group.rotation.set(0, this.playerYaw, 0);
  }

  private updateBoatMovement(dt: number): void {
    const throttle = Math.max(
      -1,
      Math.min(
        1,
        (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
          (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) +
          this.virtualInput.y,
      ),
    );
    // Virtual x is "right positive" (joystick); steer is left-positive here.
    const steer = Math.max(
      -1,
      Math.min(
        1,
        (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
          (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
          this.virtualInput.x,
      ),
    );
    const boostKey = Boolean(
      this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.virtualInput.boost,
    );

    if (throttle !== 0 && this.missionTimerSec !== null && !this.missionTimerActive) {
      this.missionTimerActive = true;
    }

    const stats = computeBoatStats(this.syncState.upgrades, this.syncState.cargoRatio);
    const hasFuel = this.syncState.fuel > 0;
    const wantsBoost = boostKey && throttle > 0 && this.turboCharge > 6 && hasFuel;
    if (wantsBoost && !this.isBoosting) {
      amazonAudio.playTurboBoost();
    }
    this.isBoosting = wantsBoost;

    if (this.isBoosting) {
      this.turboCharge = Math.max(0, this.turboCharge - dt * 36);
    } else {
      this.turboCharge = Math.min(100, this.turboCharge + dt * stats.turboRechargeRate);
    }

    const baseMax = hasFuel ? stats.maxSpeed : stats.maxSpeed * 0.55;
    const maxSpeed = this.isBoosting ? baseMax * stats.boostSpeedMultiplier : baseMax;
    const targetSpeed =
      throttle > 0 ? maxSpeed * throttle : throttle < 0 ? baseMax * 0.45 * throttle : 0;

    this.boatSpeed = THREE.MathUtils.damp(this.boatSpeed, targetSpeed, this.isBoosting ? 4.8 : 3.2, dt);

    const turnRate = (Math.abs(this.boatSpeed) > 0.5 ? 1.75 : 0.95) * steer;
    this.turnBoatBy(turnRate * dt);
    this.boatTurnTilt = THREE.MathUtils.damp(
      this.boatTurnTilt,
      -steer * (this.isBoosting ? 0.22 : 0.15) * (Math.abs(this.boatSpeed) / Math.max(1, maxSpeed)),
      6,
      dt,
    );

    const blocked = this.moveBoatBy(
      Math.sin(this.boatYaw) * this.boatSpeed * dt,
      Math.cos(this.boatYaw) * this.boatSpeed * dt,
    );
    this.boatSpeed = applyContactDrag(this.boatSpeed, blocked, dt);

    if (Math.abs(throttle) > 0 && hasFuel) {
      this.fuelTickAccum += dt * (this.isBoosting ? 1.15 : 0.65);
      if (this.fuelTickAccum >= 1) {
        this.fuelTickAccum -= 1;
        this.callbacks.onFuelDelta(-1);
      }
    }

    this.boat.propeller.rotation.z += dt * (4 + Math.abs(this.boatSpeed) * 1.1);

    this.boat.turboFlame.visible = this.isBoosting;
    if (this.isBoosting) {
      const fScale = 0.85 + Math.sin(this.elapsed * 38) * 0.25;
      this.boat.turboFlame.scale.set(1, fScale, 1);
    }

    this.denis.leftLeg.rotation.x = 0;
    this.denis.rightLeg.rotation.x = 0;

    if (Math.abs(this.boatSpeed) > 3) {
      this.wakeSpawnTimer -= dt;
      if (this.wakeSpawnTimer <= 0) {
        this.wakeSpawnTimer = this.isBoosting ? 0.045 : 0.075;
        for (const w of this.wakeParticles) {
          if (w.life <= 0) {
            const wakeX =
              this.boatPos.x - Math.sin(this.boatYaw) * 2.9 + (Math.random() - 0.5) * 0.85;
            const wakeZ =
              this.boatPos.z - Math.cos(this.boatYaw) * 2.9 + (Math.random() - 0.5) * 0.85;
            w.pos.set(wakeX, waterHeightAt(wakeX, wakeZ, this.elapsed) + 0.14, wakeZ);
            w.life = 1.0;
            break;
          }
        }
      }
    }
  }

  private updateFollowCamera(dt: number): void {
    const isBoat = this.mode === 'boat';
    const targetFov = isBoat && this.isBoosting ? 64 : isBoat ? 56 : 52;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5.5, dt);
    this.camera.updateProjectionMatrix();

    if (!this.cameraRigSynced) {
      this.cameraRig.syncFrom(this.camPos, this.camLook);
      this.cameraRigSynced = true;
    }
    // On foot the default view faces north (-z); on the boat it follows the bow.
    // Focus height, pitch and distance reproduce the original resting framing.
    this.cameraRig.update(
      isBoat
        ? {
            focus: { x: this.boatPos.x, y: 3.87, z: this.boatPos.z },
            baseYaw: this.boatYaw,
            basePitch: 0.232,
            distance: 16.2 + Math.abs(this.boatSpeed) * 0.16,
          }
        : {
            focus: { x: this.playerPos.x, y: this.playerPos.y + 1.55, z: this.playerPos.z },
            baseYaw: Math.PI,
            basePitch: 0.363,
            distance: 12,
          },
      dt,
    );
    const { position, focus } = this.cameraRig;
    this.camPos.set(position.x, position.y, position.z);
    this.camLook.set(focus.x, focus.y, focus.z);

    // Keep the tight shadow frustum centered on the player/boat
    if (this.sunLight.castShadow) {
      const focusX = Math.round((isBoat ? this.boatPos.x : this.playerPos.x) / 2) * 2;
      const focusZ = Math.round((isBoat ? this.boatPos.z : this.playerPos.z) / 2) * 2;
      this.sunLight.target.position.set(focusX, 0, focusZ);
      this.sunLight.position.set(
        focusX + this.sunDir.x * 130,
        this.sunDir.y * 130,
        focusZ + this.sunDir.z * 130,
      );
    }

    this.camera.position.copy(this.camPos);
    if (this.trauma > 0.01) {
      const shake = this.trauma * this.trauma * 0.9;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
    }
    this.camera.lookAt(this.camLook);
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < this.burstParticles.length; i++) {
      const p = this.burstParticles[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vel.y -= 9.5 * dt;
        p.pos.addScaledVector(p.vel, dt);
        const s = Math.max(0.001, p.life / p.maxLife);
        _dummy.position.copy(p.pos);
        _dummy.scale.setScalar(s);
      } else {
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
      }
      _dummy.updateMatrix();
      this.burstMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.burstMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < this.wakeParticles.length; i++) {
      const w = this.wakeParticles[i];
      if (w.life > 0) {
        w.life -= dt * 0.95;
        const s = 0.55 + (1 - w.life) * 2.2;
        _dummy.position.copy(w.pos);
        _dummy.scale.setScalar(Math.max(0.001, w.life > 0 ? s : 0.001));
      } else {
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
      }
      _dummy.updateMatrix();
      this.wakeMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.wakeMesh.instanceMatrix.needsUpdate = true;
  }

  private evaluateInteractable(): void {
    let best: InteractableHint | null = null;
    let bestDist = Infinity;

    if (this.mode === 'boat') {
      for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
        const m = MUNICIPALITIES[id];
        const dist = Math.hypot(
          this.boatPos.x - m.boatDockPosition[0],
          this.boatPos.z - m.boatDockPosition[1],
        );
        if (dist < 14 && dist < bestDist) {
          bestDist = dist;
          best = {
            id: `dock_${id}`,
            kind: 'pier_dock',
            label: `Atracar em ${m.name}`,
            sublabel: 'Reabastece e repara o casco no porto',
            municipality: id,
          };
        }
      }
      // Arriving opens the route plan by itself; this brings it back after closing it.
      if (this.syncState.storyDestination === 'itacoatiara') {
        const [x, z] = ITACOATIARA_POI.pos;
        const dist = Math.hypot(this.boatPos.x - x, this.boatPos.z - z);
        if (dist < ITACOATIARA_ARRIVAL_RADIUS && dist < bestDist) {
          best = {
            id: 'story_itacoatiara',
            kind: 'story_port',
            label: 'Encostar em Itacoatiara',
            sublabel: 'Planejar a rota com o Curupira',
            municipality: 'parintins', // same stretch of river as the chase
          };
        }
      }
      this.currentInteractable = best;
      return;
    }

    this.pagePickups.forEach((item, pageId) => {
      if (!item.group.visible) return;
      const dist = Math.hypot(this.playerPos.x - item.pos.x, this.playerPos.z - item.pos.z);
      if (dist < 3.8 && dist < bestDist) {
        bestDist = dist;
        best = {
          id: `page_${pageId}`,
          kind: 'page',
          label: 'Coletar Página do Atlas',
          sublabel: 'Anotação de campo do Professor Samuel',
          municipality: item.municipality,
          pageId,
        };
      }
    });

    this.forestWorld.chests.forEach((chest, chestId) => {
      if (chest.opened || chest.spec.municipality !== this.dockedMunicipality) return;
      const dist = Math.hypot(this.playerPos.x - chest.pos.x, this.playerPos.z - chest.pos.z);
      if (dist < 3.9 && dist < bestDist) {
        bestDist = dist;
        best = {
          id: `chest_${chestId}`,
          kind: 'chest',
          label: `Abrir ${chest.spec.label}`,
          sublabel: `+R$ ${chest.spec.rewardCoins} · Frutas e kit de socorro`,
          municipality: chest.spec.municipality,
          chestId,
        };
      }
    });

    for (const npc of this.npcEntries) {
      const dist = Math.hypot(this.playerPos.x - npc.pos.x, this.playerPos.z - npc.pos.z);
      if (dist < 4.8 && dist < bestDist) {
        bestDist = dist;
        const speaker = DIALOGUES[npc.id];
        best = {
          id: npc.id,
          kind: 'npc',
          label: `Conversar com ${speaker.name}`,
          sublabel: speaker.role,
          municipality: npc.municipality,
          speakerId: npc.id,
        };
      }
    }

    for (const shrine of this.shrineEntries) {
      const dist = Math.hypot(this.playerPos.x - shrine.pos.x, this.playerPos.z - shrine.pos.z);
      if (dist < 6.6 && dist < bestDist) {
        bestDist = dist;
        best = {
          id: `shrine_${shrine.municipality}`,
          kind: 'shrine',
          label: `Ativar ${shrine.label}`,
          sublabel: 'Desafio matemático do Guardião',
          municipality: shrine.municipality,
        };
      }
    }

    // Port Feira Market Stalls
    this.tradeWorld.marketStalls.forEach((stall, stallId) => {
      if (stall.spec.municipality !== this.dockedMunicipality) return;
      const dist = Math.hypot(this.playerPos.x - stall.pos.x, this.playerPos.z - stall.pos.z);
      if (dist < 4.8 && dist < bestDist) {
        bestDist = dist;
        best = {
          id: stallId,
          kind: 'market',
          label: `Feira & Loja · ${MUNICIPALITIES[stall.spec.municipality].name}`,
          sublabel: `${stall.spec.vendorName} · Venda de peixes/frutas e equipamentos`,
          municipality: stall.spec.municipality,
        };
      }
    });

    // Fishing Spots (Rivers & Igarapés)
    this.tradeWorld.fishingSpots.forEach((spot, spotId) => {
      if (spot.spec.municipality !== this.dockedMunicipality) return;
      const dist = Math.hypot(this.playerPos.x - spot.pos.x, this.playerPos.z - spot.pos.z);
      if (dist < 4.5 && dist < bestDist) {
        bestDist = dist;
        best = {
          id: spotId,
          kind: 'fishing',
          label: `Pescar · ${spot.spec.label}`,
          sublabel: 'Minigame de pesca [E ou G] · Peixes locais',
          municipality: spot.spec.municipality,
          spotId,
        };
      }
    });

    // Wild Fruits & Forest Finds (Forage)
    this.tradeWorld.forageSpots.forEach((spot, forageId) => {
      if (spot.collected || spot.spec.municipality !== this.dockedMunicipality) return;
      const dist = Math.hypot(this.playerPos.x - spot.pos.x, this.playerPos.z - spot.pos.z);
      if (dist < 3.6 && dist < bestDist) {
        bestDist = dist;
        best = {
          id: forageId,
          kind: 'forage',
          label: `Colher ${spot.spec.label}`,
          sublabel: 'Vai para sua mochila (coma ou venda na Feira)',
          municipality: spot.spec.municipality,
          forageId,
        };
      }
    });

    // Blocked Thorny-Vine Trails (Requires Facão da Mata)
    this.tradeWorld.blockedTrails.forEach((trail, trailId) => {
      if (trail.cleared || trail.spec.municipality !== this.dockedMunicipality) return;
      const dist = Math.hypot(this.playerPos.x - trail.pos.x, this.playerPos.z - trail.pos.z);
      if (dist < 4.4 && dist < bestDist) {
        bestDist = dist;
        best = {
          id: trailId,
          kind: 'blocked_trail',
          label: this.syncState.gear.hasMachete
            ? `Cortar Cipós com Facão · ${trail.spec.label}`
            : `Trilha Fechada · ${trail.spec.label}`,
          sublabel: this.syncState.gear.hasMachete
            ? 'Abre passagem e revela item raro da floresta!'
            : 'Compre o Facão da Mata na Feira do porto para abrir',
          municipality: trail.spec.municipality,
          trailId,
        };
      }
    });

    const curM = MUNICIPALITIES[this.dockedMunicipality];
    const distPier = Math.hypot(
      this.playerPos.x - curM.pierPosition[0],
      this.playerPos.z - curM.pierPosition[1],
    );
    if (distPier < 7.5 && distPier < bestDist) {
      best = {
        id: `board_${this.dockedMunicipality}`,
        kind: 'pier_board',
        label: this.syncState.boatPrepared
          ? 'Embarcar no Barco "Esperança do Negro"'
          : 'Barco no Trapiche (Fale com Dona Raimunda)',
        sublabel: this.syncState.boatPrepared
          ? 'WASD Navegar · SHIFT Turbo · F Pulso Sônico'
          : 'Prepare a carga antes de zarpar',
        municipality: this.dockedMunicipality,
      };
    }

    // Landmarks come last: they never take the button from the story or a pickup.
    if (!best) {
      const landmark = findLandmarkInReach(this.playerPos);
      if (landmark) {
        best = {
          id: `landmark_${landmark.id}`,
          kind: 'landmark',
          label: `Conhecer: ${landmark.name}`,
          sublabel: 'Lugares de Manaus',
          municipality: 'manaus',
          landmarkId: landmark.id,
        };
      }
    }

    this.currentInteractable = best;
  }

  private emitTelemetry(): void {
    const px = this.mode === 'boat' ? this.boatPos.x : this.playerPos.x;
    const pz = this.mode === 'boat' ? this.boatPos.z : this.playerPos.z;

    let nearest: MunicipalityId = 'manaus';
    let minD = Infinity;
    for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
      const c = MUNICIPALITIES[id].islandCenter;
      const d = Math.hypot(px - c[0], pz - c[1]);
      if (d < minD) {
        minD = d;
        nearest = id;
      }
    }

    const objPos = this.getCurrentObjectiveWorldPos();
    const targetMeta = MUNICIPALITIES[this.syncState.trackedMunicipality];
    const tx = objPos ? objPos[0] : targetMeta.islandCenter[0];
    const tz = objPos ? objPos[1] : targetMeta.islandCenter[1];
    const dx = tx - px;
    const dz = tz - pz;
    const dist = Math.hypot(dx, dz);
    const bearingDeg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;

    // Build live GTA radar blips
    const radarBlips: RadarBlip[] = [];
    if (this.activeWaypoints.length > 0 && this.currentWaypointIndex < this.activeWaypoints.length) {
      const [wx, wz] = this.activeWaypoints[this.currentWaypointIndex];
      radarBlips.push({ id: 'cp_active', x: wx, z: wz, kind: 'checkpoint' });
    }
    for (const t of this.activeTargets) {
      if (t.disabled) continue;
      radarBlips.push({
        id: t.id,
        x: t.pos.x,
        z: t.pos.z,
        kind: t.kind === 'megadraga_core' ? 'boss' : 'enemy',
      });
    }
    for (let i = 0; i < this.pursuers.length; i++) {
      const p = this.pursuers[i];
      if (!p.active) continue;
      radarBlips.push({ id: `pursuer_${i}`, x: p.pos.x, z: p.pos.z, kind: 'enemy' });
    }
    if (objPos && this.activeWaypoints.length === 0 && this.activeTargets.filter((t) => !t.disabled).length === 0) {
      radarBlips.push({ id: 'obj_beacon', x: objPos[0], z: objPos[1], kind: 'objective' });
    }
    this.cratePickups.forEach((c, id) => {
      if (c.group.visible) {
        radarBlips.push({ id, x: c.pos.x, z: c.pos.z, kind: 'crate' });
      }
    });

    // Show forest chests, active nearby wildlife, fishing decks & port Feira on radar when on foot
    if (this.mode === 'foot') {
      this.tradeWorld.marketStalls.forEach((stall, id) => {
        if (stall.spec.municipality === this.dockedMunicipality) {
          radarBlips.push({ id, x: stall.pos.x, z: stall.pos.z, kind: 'market' });
        }
      });
      this.tradeWorld.fishingSpots.forEach((spot, id) => {
        if (spot.spec.municipality === this.dockedMunicipality) {
          radarBlips.push({ id, x: spot.pos.x, z: spot.pos.z, kind: 'fishing' });
        }
      });
      this.forestWorld.chests.forEach((chest, id) => {
        if (!chest.opened && chest.spec.municipality === this.dockedMunicipality) {
          radarBlips.push({ id, x: chest.pos.x, z: chest.pos.z, kind: 'chest' });
        }
      });
      for (const w of this.forestWorld.wildlife) {
        if (w.municipality === this.dockedMunicipality) {
          radarBlips.push({ id: w.id, x: w.pos.x, z: w.pos.z, kind: 'wildlife' });
        }
      }
    }

    const nearbyHostiles =
      this.activeTargets.filter((t) => !t.disabled && Math.hypot(t.pos.x - px, t.pos.z - pz) < 55).length +
      this.pursuers.filter((p) => p.active && Math.hypot(p.pos.x - px, p.pos.z - pz) < 60).length;

    const wantedStars = computeWantedStars(
      this.syncState.missionPhase,
      nearbyHostiles,
      this.recentAlertTimer,
    );

    const stats = computeBoatStats(this.syncState.upgrades, this.syncState.cargoRatio);
    const sonarCooldownPct = Math.round(
      Math.max(0, Math.min(100, (1 - this.sonicCooldown / Math.max(0.1, stats.sonarCooldownSec)) * 100)),
    );

    const progressTotal = MISSION_PHASES[this.syncState.missionPhase].targetCount;
    const progressCurrent =
      this.activeWaypoints.length > 0
        ? this.currentWaypointIndex
        : this.activeTargets.length > 0
          ? this.activeTargets.filter((t) => t.disabled).length
          : 0;

    this.callbacks.onTelemetry({
      playerMode: this.mode,
      currentMunicipality: this.mode === 'foot' ? this.dockedMunicipality : minD < 28 ? nearest : 'rio',
      nearestMunicipality: nearest,
      playerX: px,
      playerZ: pz,
      headingRad: this.mode === 'boat' ? this.boatYaw : this.playerYaw,
      speedKnots: Math.round(Math.abs(this.boatSpeed) * 0.96),
      targetBearingDeg: bearingDeg,
      targetDistanceM: Math.round(dist),
      interactable: this.currentInteractable,
      hullHp: Math.round(this.hullHp),
      maxHullHp: Math.round(this.maxHullHp),
      turboCharge: Math.round(this.turboCharge),
      sonarCooldownPct,
      wantedStars,
      missionProgressCurrent: progressCurrent,
      missionProgressTotal: progressTotal,
      missionTimerSec: this.missionTimerSec !== null ? Math.ceil(this.missionTimerSec) : null,
      activeObjectivePos: objPos,
      radarBlips,
      isBoosting: this.isBoosting,
      playerHealth: Math.round(this.vitals.health),
      playerHunger: Math.round(this.vitals.hunger),
      playerEnergy: Math.round(this.vitals.energy),
      isPoisoned: this.vitals.poisoned,
      flashlightOn: this.vitals.flashlightOn,
      grappleActive: this.grappledByWildlifeId !== null,
      grappleProgress: Math.round(this.grappleProgress),
      wildlifeAlert: this.wildlifeAlert,
      inForestZone: this.inForestZone,
      inFloodedWater: this.inFloodedWater,
      fishing: this.fishingController.getTelemetry(),
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.textures.dispose();
    this.rainforest.dispose();
    this.enhanced.dispose();
    this.forestWorld.dispose();
    this.tradeWorld.dispose();
    this.riverPois.dispose();
    this.landmarks.dispose();
    this.fishingController.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

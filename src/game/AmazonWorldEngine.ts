import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  DIALOGUES,
  MUNICIPALITIES,
  WORLD_COLLECTIBLE_PAGES,
  WORLD_TREASURE_CRATES,
} from '../data/worldData';
import type {
  BoatUpgrades,
  GameScreen,
  GuardianSealId,
  InteractableHint,
  LiveTelemetry,
  MissionPhaseId,
  MunicipalityId,
  PlayerMode,
  RadarBlip,
  TimeOfDayPreset,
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
  buildTreasureCrateModel,
  createAmazonSkyDome,
  type EnhancedWorldHandles,
  type SkyDomeHandle,
} from './amazonEnvironment';
import {
  computeBoatStats,
  computeWantedStars,
  getMissionTargets,
  getMissionWaypoints,
  MISSION_PHASES,
} from './missionLogic';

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
  trackedMunicipality: MunicipalityId;
  heartAwakened: boolean;
  missionPhase: MissionPhaseId;
  upgrades: BoatUpgrades;
  timeOfDay: TimeOfDayPreset;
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
  onContextLost: (lost: boolean) => void;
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
  private rainforest: { dispose: () => void };
  private enhanced: EnhancedWorldHandles;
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

  // Camera rig with optional manual orbit
  private camPos = new THREE.Vector3(0, 24, 58);
  private camLook = new THREE.Vector3(0, 2, 0);
  private camOrbitOffsetYaw = 0;
  private isPointerDragging = false;
  private pointerDownX = 0;
  private pointerMovedDist = 0;

  // Input state
  private keys: Record<string, boolean> = {};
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
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.3, 480);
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
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 280;
    const d = 120;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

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

    // Denis & Boat
    this.denis = buildDenisModel();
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

    // Pre-build 2 pursuer patrol speedboats (activated during Phases 3 & 4 chases)
    for (let i = 0; i < 2; i++) {
      const grp = buildPirateBoatModel();
      grp.visible = false;
      this.scene.add(grp);
      this.pursuers.push({
        group: grp,
        pos: new THREE.Vector3(-45 + i * 24, 0, -35),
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
    this.scene.background = cfg.horizon.clone();
    this.scene.fog = new THREE.FogExp2(cfg.fogColor.getHex(), cfg.fogDensity);
    this.sunLight.color.copy(cfg.sunColor);
    this.sunLight.intensity = cfg.sunIntensity;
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
    const npcLayout: Array<{
      id: string;
      municipality: MunicipalityId;
      offset: [number, number];
      shirt: number;
      hat: number;
    }> = [
      { id: 'dona_raimunda', municipality: 'manaus', offset: [5.5, 9.5], shirt: 0xd45b3e, hat: 0xe5a93c },
      { id: 'seu_raimundo', municipality: 'careiro', offset: [9, -5], shirt: 0x2b6cb0, hat: 0xd9a85b },
      { id: 'mestre_joaquim', municipality: 'novo_airao', offset: [8, 9], shirt: 0x3b7d4f, hat: 0xc28a4b },
      { id: 'cantadora_iracema', municipality: 'parintins', offset: [-10, -2], shirt: 0xc83e3b, hat: 0x2674c4 },
    ];

    for (const item of npcLayout) {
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

    // Activate patrol pursuer speedboats during Phase 3 (Novo Airão siege) and Phase 4 (Convoy chase)
    const wantPursuers = phase === 'fase3_bloqueio' || phase === 'fase4_comboio';
    this.pursuers.forEach((p, idx) => {
      p.active = wantPursuers;
      p.group.visible = wantPursuers;
      p.stunTimer = 0;
      p.telegraphTimer = 0;
      p.attackCooldown = 3.2 + idx * 1.8;
      if (phase === 'fase3_bloqueio') {
        p.pos.set(-54 + idx * 24, 0, -24 - idx * 28);
      } else if (phase === 'fase4_comboio') {
        p.pos.set(-10 + idx * 34, 0, -28 + idx * 18);
      }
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
    if (phase === 'fase5_coracao') {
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
    }

    this.applySyncVisuals();

    // Celebratory bursts on seals or pages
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
    }

    this.monuments.iaraCrystals.forEach((c) => {
      const mat = c.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = this.syncState.seals.parintins ? 1.9 : 0.65;
    });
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
      this.boatPos.set(m.boatDockPosition[0], 0, m.boatDockPosition[1]);
      this.boatYaw = m.boatDockHeading;
      this.boatSpeed = 0;
      this.mode = 'boat';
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
        pursuer.pos.x += (pushX / len) * 6.5;
        pursuer.pos.z += (pushZ / len) * 6.5;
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

    this.callbacks.onInteract(this.currentInteractable);
  }

  public enterBoat(): void {
    this.mode = 'boat';
    this.boatSpeed = 0;
    this.camOrbitOffsetYaw = 0;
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

    amazonAudio.playSplash();
    this.updateMissionBeaconPlacement();
    this.callbacks.onMunicipalityVisited(id);
    this.callbacks.onModeChanged('foot');
  }

  public resetToManaus(): void {
    this.repairBoatFull();
    this.dockAtMunicipality('manaus');
    this.playerPos.set(0, getIslandHeightAt(0, 10).height, 10);
    this.playerYaw = Math.PI;
    this.camOrbitOffsetYaw = 0;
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
    this.boatPos.x += (knockX / len) * 2.2;
    this.boatPos.z += (knockZ / len) * 2.2;

    if (this.hullHp <= 0) {
      this.failTriggeredForPhase = true;
      this.boatSpeed = 0;
      this.callbacks.onActionPhaseFailed('hull', this.syncState.missionPhase);
    }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (this.syncState.screen !== 'playing' || this.syncState.modalOpen) return;

    if (e.code === 'Space' && this.mode === 'foot') {
      this.jumpBuffered = 0.14;
    }
    if (e.code === 'KeyE') {
      this.triggerInteract();
    }
    if (e.code === 'KeyF') {
      this.triggerSonicPulse();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.syncState.screen !== 'playing' || this.syncState.modalOpen) return;
    this.isPointerDragging = true;
    this.pointerDownX = e.clientX;
    this.pointerMovedDist = 0;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isPointerDragging) return;
    const dx = e.clientX - this.pointerDownX;
    this.pointerDownX = e.clientX;
    this.pointerMovedDist += Math.abs(dx);
    this.camOrbitOffsetYaw -= dx * 0.0055;
  };

  private onPointerUp = () => {
    if (!this.isPointerDragging) return;
    this.isPointerDragging = false;
    // Quick click on canvas in boat mode triggers Sonic Pulse!
    if (this.pointerMovedDist < 6 && this.mode === 'boat') {
      this.triggerSonicPulse();
    }
  };

  private onBlur = () => {
    this.keys = {};
    this.isPointerDragging = false;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.keys = {};
      this.isPointerDragging = false;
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

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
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
      return;
    }

    // Active Gameplay Simulation
    if (!this.syncState.modalOpen) {
      if (this.keys['KeyQ']) this.camOrbitOffsetYaw += dt * 1.9;
      if (this.keys['KeyC']) this.camOrbitOffsetYaw -= dt * 1.9;

      if (this.mode === 'foot') {
        this.updateFootMovement(dt);
      } else {
        this.updateBoatMovement(dt);
      }

      this.updateMissionGameplay(dt);
      this.checkCrateAutoCollect();
    }

    // Gentle boat buoyancy when docked
    if (this.mode === 'foot') {
      this.boat.turboFlame.visible = false;
      this.boat.group.position.set(
        this.boatPos.x,
        Math.sin(this.elapsed * 1.8) * 0.1,
        this.boatPos.z,
      );
      this.boat.group.rotation.set(
        Math.sin(this.elapsed * 1.4) * 0.03,
        this.boatYaw,
        Math.cos(this.elapsed * 1.2) * 0.03,
      );
    }

    this.updateFollowCamera(dt);
    this.evaluateInteractable();

    if (nowMs - this.lastTelemetryEmit > 85) {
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
      fb.group.position.set(x, Math.sin(this.elapsed * 2.0 + fb.phase) * 0.1, z);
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

    // 3. Pursuer Patrol Boats (Chasers during Phases 3 & 4)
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
        const pursueSpeed = this.syncState.missionPhase === 'fase4_comboio' ? 16.5 : 13.8;
        if (dist > 6.5 && dist < 85) {
          const nx = dx / dist;
          const nz = dz / dist;
          const nextX = p.pos.x + nx * pursueSpeed * dt;
          const nextZ = p.pos.z + nz * pursueSpeed * dt;
          // Avoid overlapping islands
          let hitsIsland = false;
          for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
            const m = MUNICIPALITIES[id];
            if (Math.hypot(nextX - m.islandCenter[0], nextZ - m.islandCenter[1]) < m.islandRadius + 3.5) {
              hitsIsland = true;
              break;
            }
          }
          if (!hitsIsland) {
            p.pos.x = nextX;
            p.pos.z = nextZ;
          }
          p.yaw = Math.atan2(nx, nz);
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
          this.boatPos.x += (dx / len) * pull * dt;
          this.boatPos.z += (dz / len) * pull * dt;
          this.boatYaw += dt * 0.9;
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

  private updateFootMovement(dt: number): void {
    const forward =
      (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const right =
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
      (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
    const sprinting = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
    const speed = sprinting ? 13.2 : 9.4;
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

      const candX = this.playerPos.x + nx * speed * dt;
      const candZ = this.playerPos.z + nz * speed * dt;

      const m = MUNICIPALITIES[this.dockedMunicipality];
      const distCenter = Math.hypot(candX - m.islandCenter[0], candZ - m.islandCenter[1]);
      const distPier = Math.hypot(candX - m.pierPosition[0], candZ - m.pierPosition[1]);
      if (distCenter <= m.islandRadius - 0.5 || distPier <= 6.2) {
        this.playerPos.x = candX;
        this.playerPos.z = candZ;
      }

      const targetYaw = Math.atan2(nx, nz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-12 * dt));
    }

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
    const throttle =
      (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const steer =
      (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);
    const boostKey = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']);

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
    const targetSpeed = throttle > 0 ? maxSpeed : throttle < 0 ? -baseMax * 0.45 : 0;

    this.boatSpeed = THREE.MathUtils.damp(this.boatSpeed, targetSpeed, this.isBoosting ? 4.8 : 3.2, dt);

    const turnRate = (Math.abs(this.boatSpeed) > 0.5 ? 1.75 : 0.95) * steer;
    this.boatYaw += turnRate * dt;
    this.boatTurnTilt = THREE.MathUtils.damp(
      this.boatTurnTilt,
      -steer * (this.isBoosting ? 0.22 : 0.15) * (Math.abs(this.boatSpeed) / Math.max(1, maxSpeed)),
      6,
      dt,
    );

    const nextX = this.boatPos.x + Math.sin(this.boatYaw) * this.boatSpeed * dt;
    const nextZ = this.boatPos.z + Math.cos(this.boatYaw) * this.boatSpeed * dt;

    let blocked = Math.hypot(nextX, nextZ) > 136;
    if (!blocked) {
      for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
        const m = MUNICIPALITIES[id];
        const dist = Math.hypot(nextX - m.islandCenter[0], nextZ - m.islandCenter[1]);
        if (dist < m.islandRadius + 3.2) {
          blocked = true;
          const pushAngle = Math.atan2(
            this.boatPos.z - m.islandCenter[1],
            this.boatPos.x - m.islandCenter[0],
          );
          this.boatPos.x = m.islandCenter[0] + Math.cos(pushAngle) * (m.islandRadius + 3.3);
          this.boatPos.z = m.islandCenter[1] + Math.sin(pushAngle) * (m.islandRadius + 3.3);
          this.boatSpeed *= 0.62;
          break;
        }
      }
    }
    if (!blocked) {
      this.boatPos.x = nextX;
      this.boatPos.z = nextZ;
    }

    if (Math.abs(throttle) > 0 && hasFuel) {
      this.fuelTickAccum += dt * (this.isBoosting ? 1.15 : 0.65);
      if (this.fuelTickAccum >= 1) {
        this.fuelTickAccum -= 1;
        this.callbacks.onFuelDelta(-1);
      }
    }

    const bob = Math.sin(this.elapsed * 2.5 + this.boatPos.x * 0.08) * 0.14;
    const pitch = Math.cos(this.elapsed * 2.0) * 0.04 - (this.boatSpeed / 28) * 0.09;
    this.boat.group.position.set(this.boatPos.x, bob, this.boatPos.z);
    this.boat.group.rotation.set(pitch, this.boatYaw, this.boatTurnTilt);
    this.boat.propeller.rotation.z += dt * (4 + Math.abs(this.boatSpeed) * 1.1);

    this.boat.turboFlame.visible = this.isBoosting;
    if (this.isBoosting) {
      const fScale = 0.85 + Math.sin(this.elapsed * 38) * 0.25;
      this.boat.turboFlame.scale.set(1, fScale, 1);
    }

    _vec3A.copy(this.boat.seatAnchor).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.boatYaw);
    this.playerPos.set(this.boatPos.x + _vec3A.x, bob + _vec3A.y, this.boatPos.z + _vec3A.z);
    this.playerYaw = this.boatYaw;
    this.denis.group.position.copy(this.playerPos);
    this.denis.group.rotation.set(pitch, this.boatYaw, this.boatTurnTilt);
    this.denis.leftLeg.rotation.x = 0;
    this.denis.rightLeg.rotation.x = 0;

    if (Math.abs(this.boatSpeed) > 3) {
      this.wakeSpawnTimer -= dt;
      if (this.wakeSpawnTimer <= 0) {
        this.wakeSpawnTimer = this.isBoosting ? 0.045 : 0.075;
        for (const w of this.wakeParticles) {
          if (w.life <= 0) {
            w.pos.set(
              this.boatPos.x - Math.sin(this.boatYaw) * 2.9 + (Math.random() - 0.5) * 0.85,
              0.14,
              this.boatPos.z - Math.cos(this.boatYaw) * 2.9 + (Math.random() - 0.5) * 0.85,
            );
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

    const distBack = isBoat ? 15.8 + Math.abs(this.boatSpeed) * 0.16 : 11.2;
    const height = isBoat ? 7.6 : 5.8;

    if (isBoat) {
      // Gently relax manual orbit when sailing forward
      if (!this.isPointerDragging && Math.abs(this.boatSpeed) > 5) {
        this.camOrbitOffsetYaw = THREE.MathUtils.damp(this.camOrbitOffsetYaw, 0, 1.4, dt);
      }
      const viewYaw = this.boatYaw + this.camOrbitOffsetYaw;
      _camGoal.set(
        this.boatPos.x - Math.sin(viewYaw) * distBack,
        height,
        this.boatPos.z - Math.cos(viewYaw) * distBack,
      );
      _lookGoal.set(
        this.boatPos.x + Math.sin(this.boatYaw) * 7.5,
        2.1,
        this.boatPos.z + Math.cos(this.boatYaw) * 7.5,
      );
    } else {
      const viewYaw = this.camOrbitOffsetYaw;
      _camGoal.set(
        this.playerPos.x + Math.sin(viewYaw) * distBack,
        this.playerPos.y + height,
        this.playerPos.z + Math.cos(viewYaw) * distBack,
      );
      _lookGoal.set(this.playerPos.x, this.playerPos.y + 1.55, this.playerPos.z);
    }

    const damping = isBoat ? 4.8 : 6.0;
    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _camGoal.x, damping, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _camGoal.y, damping, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _camGoal.z, damping, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, _lookGoal.x, 7.5, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, _lookGoal.y, 7.5, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, _lookGoal.z, 7.5, dt);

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
      speedKnots: Math.round(Math.abs(this.boatSpeed) * 1.15),
      targetBearingDeg: bearingDeg,
      targetDistanceM: Math.round(dist * 4),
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
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.textures.dispose();
    this.rainforest.dispose();
    this.enhanced.dispose();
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

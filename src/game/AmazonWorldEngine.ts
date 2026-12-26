import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  DIALOGUES,
  MUNICIPALITIES,
  WORLD_COLLECTIBLE_PAGES,
} from '../data/worldData';
import type {
  GameScreen,
  GuardianSealId,
  InteractableHint,
  LiveTelemetry,
  MunicipalityId,
  PlayerMode,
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

export interface EngineSyncState {
  screen: GameScreen;
  modalOpen: boolean;
  boatPrepared: boolean;
  cargoRatio: number;
  cargoItemCount: number;
  fuel: number;
  seals: Record<GuardianSealId, boolean>;
  collectedPageIds: string[];
  trackedMunicipality: MunicipalityId;
  heartAwakened: boolean;
}

export interface EngineCallbacks {
  onTelemetry: (telemetry: LiveTelemetry) => void;
  onInteract: (hint: InteractableHint) => void;
  onModeChanged: (mode: PlayerMode) => void;
  onFuelDelta: (delta: number) => void;
  onMunicipalityVisited: (municipality: MunicipalityId) => void;
  onContextLost: (lost: boolean) => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();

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
  private waterUniforms: { uTime: { value: number } };
  private denis: DenisRig;
  private boat: BoatRig;
  private monuments: MonumentHandles;

  private pagePickups = new Map<string, { group: THREE.Group; pos: THREE.Vector3; municipality: MunicipalityId }>();
  private npcEntries: Array<{ id: string; municipality: MunicipalityId; pos: THREE.Vector3; mesh: THREE.Group }> = [];
  private shrineEntries: Array<{ municipality: Exclude<MunicipalityId, 'manaus'>; pos: THREE.Vector3; label: string }> = [];

  // Particle burst pool (gold / water sparks)
  private burstMesh: THREE.InstancedMesh;
  private burstParticles: Array<{
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    life: number;
    maxLife: number;
  }> = [];

  // Wake foam pool behind boat
  private wakeMesh: THREE.InstancedMesh;
  private wakeParticles: Array<{
    pos: THREE.Vector3;
    life: number;
  }> = [];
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

  private camPos = new THREE.Vector3(0, 24, 58);
  private camLook = new THREE.Vector3(0, 2, 0);
  private shakeTimer = 0;
  private shakeStrength = 0;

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

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x88cfe0);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0x9bd3d9, 0.0046);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.3, 420);
    this.camera.position.copy(this.camPos);

    // Mandatory RoomEnvironment PBR reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Warm tropical key light + cool sky/forest hemisphere fill
    const hemi = new THREE.HemisphereLight(0xbbeeff, 0x2d5e3a, 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1cc, 1.95);
    sun.position.set(55, 78, 42);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 260;
    const d = 110;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun);

    // Subtle rim backlight for Zelda-like tropical silhouette pop
    const rim = new THREE.DirectionalLight(0x7be0d6, 0.45);
    rim.position.set(-70, 35, -60);
    this.scene.add(rim);

    // Textures & World
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    const water = createDualRiverWater(this.isSoftwareGl);
    this.waterUniforms = water.uniforms;
    this.scene.add(water.mesh);

    // Build all 4 Amazonas Municipality Islands
    (Object.keys(MUNICIPALITIES) as MunicipalityId[]).forEach((id) => {
      this.scene.add(buildIslandMesh(id, this.textures));
    });

    this.monuments = buildMunicipalityLandmarks(this.scene, this.textures);
    this.rainforest = buildRainforestInstances(this.scene);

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

    this.setupNpcsAndPickups();

    // Particle pools
    const burstGeo = new THREE.OctahedronGeometry(0.24, 0);
    const burstMat = new THREE.MeshBasicMaterial({ color: 0xffdf7a });
    this.burstMesh = new THREE.InstancedMesh(burstGeo, burstMat, 60);
    this.burstMesh.frustumCulled = false;
    for (let i = 0; i < 60; i++) {
      this.burstParticles.push({
        pos: new THREE.Vector3(0, -100, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
      });
    }
    this.scene.add(this.burstMesh);

    const wakeGeo = new THREE.CircleGeometry(0.55, 10);
    wakeGeo.rotateX(-Math.PI / 2);
    const wakeMat = new THREE.MeshBasicMaterial({
      color: 0xeaf7f5,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.wakeMesh = new THREE.InstancedMesh(wakeGeo, wakeMat, 40);
    this.wakeMesh.frustumCulled = false;
    for (let i = 0; i < 40; i++) {
      this.wakeParticles.push({ pos: new THREE.Vector3(0, -50, 0), life: 0 });
    }
    this.scene.add(this.wakeMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.applySyncVisuals();
    this.bindEvents();
    this.startLoop();
  }

  private setupNpcsAndPickups(): void {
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

    // Guardian Shrines on Careiro, Novo Airão, Parintins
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

    // Collectible Atlas Pages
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
  }

  public updateSyncState(next: EngineSyncState): void {
    const prev = this.syncState;
    this.syncState = next;
    this.applySyncVisuals();

    // Trigger celebratory bursts on new seals or heart awakening
    if (!prev.seals.careiro && next.seals.careiro) {
      this.spawnBurst(this.shrineEntries[0].pos, 32);
      this.triggerShake(0.45, 0.35);
    }
    if (!prev.seals.novo_airao && next.seals.novo_airao) {
      this.spawnBurst(this.shrineEntries[1].pos, 32);
      this.triggerShake(0.45, 0.35);
    }
    if (!prev.seals.parintins && next.seals.parintins) {
      this.spawnBurst(this.shrineEntries[2].pos, 48);
      this.triggerShake(0.65, 0.45);
    }
    if (next.collectedPageIds.length > prev.collectedPageIds.length) {
      this.spawnBurst(this.playerPos, 18);
    }
  }

  private applySyncVisuals(): void {
    // Update cargo crates visibility on boat
    const visibleCrates = Math.min(this.boat.cargoCrates.length, Math.max(1, this.syncState.cargoItemCount));
    this.boat.cargoCrates.forEach((crate, idx) => {
      crate.visible = idx < visibleCrates;
    });

    // Update page pickups visibility
    this.pagePickups.forEach((item, pageId) => {
      item.group.visible = !this.syncState.collectedPageIds.includes(pageId);
    });

    // Update Cobra Grande glowing rings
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

    // Update Curupira flame
    const flameMat = this.monuments.curupiraFlame.material as THREE.MeshStandardMaterial;
    if (this.syncState.seals.novo_airao) {
      flameMat.color.setHex(0xffe066);
      flameMat.emissive.setHex(0x4fa85d);
      flameMat.emissiveIntensity = 1.8;
    }

    // Update Iara crystals & Heart of Amazonia
    this.monuments.iaraCrystals.forEach((c) => {
      const mat = c.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = this.syncState.seals.parintins ? 1.9 : 0.65;
    });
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
    amazonAudio.playSplash();
    this.callbacks.onModeChanged('boat');
  }

  public dockAtMunicipality(id: MunicipalityId): void {
    const m = MUNICIPALITIES[id];
    this.mode = 'foot';
    this.dockedMunicipality = id;
    this.boatSpeed = 0;
    this.boatPos.set(m.boatDockPosition[0], 0, m.boatDockPosition[1]);
    this.boatYaw = m.boatDockHeading;
    this.boat.group.position.copy(this.boatPos);
    this.boat.group.rotation.set(0, this.boatYaw, 0);

    // Place Denis cleanly on pier/island shore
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
    this.callbacks.onMunicipalityVisited(id);
    this.callbacks.onModeChanged('foot');
  }

  public resetToManaus(): void {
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
        const sp = 2.5 + Math.random() * 4.5;
        p.vel.set(Math.cos(a) * sp, 3.8 + Math.random() * 4.2, Math.sin(a) * sp);
        p.maxLife = 0.8 + Math.random() * 0.6;
        p.life = p.maxLife;
        spawned++;
        if (spawned >= count) break;
      }
    }
  }

  private triggerShake(duration: number, strength: number): void {
    this.shakeTimer = duration;
    this.shakeStrength = strength;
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
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onBlur = () => {
    this.keys = {};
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
    window.addEventListener('resize', this.onResize);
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
      const dt = Math.min((now - this.lastTimeMs) / 1000, 0.05);
      this.lastTimeMs = now;

      this.updateSimulation(dt, now);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private updateSimulation(dt: number, nowMs: number): void {
    this.elapsed += dt;
    this.waterUniforms.uTime.value = this.elapsed;

    // Animate ambient landmarks: dolphins, crystals, pages, waterfall, heart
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

    this.monuments.iaraCrystals.forEach((c, i) => {
      c.rotation.y += dt * (0.7 + i * 0.15);
      c.position.y += Math.sin(this.elapsed * 2.2 + i) * dt * 0.18;
    });

    this.monuments.waterfallRibbons.forEach((r, i) => {
      r.position.y = 4.2 - ((this.elapsed * 2.2 + i * 0.4) % 0.6) * 0.25;
    });

    const targetHeartScale = this.syncState.heartAwakened ? 1.28 : 0.72;
    const hs = THREE.MathUtils.damp(this.monuments.heartMonument.scale.x, targetHeartScale, 3.5, dt);
    this.monuments.heartMonument.scale.setScalar(hs);
    const core = this.monuments.heartMonument.getObjectByName('heartCore');
    if (core) {
      core.rotation.y += dt * (this.syncState.heartAwakened ? 1.8 : 0.6);
    }

    this.pagePickups.forEach((item, idx) => {
      if (!item.group.visible) return;
      item.group.rotation.y += dt * 1.4;
      item.group.position.y = item.pos.y + Math.sin(this.elapsed * 2.5 + idx.length) * 0.18;
    });

    // Update particles
    this.updateParticles(dt);

    // Title screen cinematic orbit camera over the Amazonas basin
    if (this.syncState.screen === 'title') {
      const orbitAngle = this.elapsed * 0.12;
      _camGoal.set(
        Math.sin(orbitAngle) * 58,
        24 + Math.sin(this.elapsed * 0.35) * 3.5,
        Math.cos(orbitAngle) * 58 + 10,
      );
      _lookGoal.set(-12, 3, 12);
      this.camera.position.lerp(_camGoal, 1 - Math.exp(-2.5 * dt));
      this.camLook.lerp(_lookGoal, 1 - Math.exp(-2.5 * dt));
      this.camera.lookAt(this.camLook);
      return;
    }

    // Active Gameplay Movement
    if (!this.syncState.modalOpen) {
      if (this.mode === 'foot') {
        this.updateFootMovement(dt);
      } else {
        this.updateBoatMovement(dt);
      }
    }

    // Gentle boat buoyancy when docked too
    if (this.mode === 'foot') {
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

    // Camera follow with exponential damping
    this.updateFollowCamera(dt);

    // Proximity interactable check & throttled HUD telemetry
    this.evaluateInteractable();
    if (nowMs - this.lastTelemetryEmit > 90) {
      this.lastTelemetryEmit = nowMs;
      this.emitTelemetry();
    }
  }

  private updateFootMovement(dt: number): void {
    const forward = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const right = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
      (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);

    const speed = 9.2;
    let moving = false;

    if (forward !== 0 || right !== 0) {
      moving = true;
      // Camera-relative ground direction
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

      // Stay on current island or its pier
      const m = MUNICIPALITIES[this.dockedMunicipality];
      const distCenter = Math.hypot(candX - m.islandCenter[0], candZ - m.islandCenter[1]);
      const distPier = Math.hypot(candX - m.pierPosition[0], candZ - m.pierPosition[1]);
      if (distCenter <= m.islandRadius - 0.6 || distPier <= 5.8) {
        this.playerPos.x = candX;
        this.playerPos.z = candZ;
      }

      const targetYaw = Math.atan2(nx, nz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-12 * dt));
    }

    // Ground height & Jump with coyote time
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
        this.playerVelY = 8.4;
        this.coyoteTimer = 0;
        this.jumpBuffered = 0;
        amazonAudio.playJump();
      }
    }

    this.playerPos.y = Math.max(groundY, this.playerPos.y + this.playerVelY * dt);

    // Limb animation
    if (moving && onGround) {
      this.walkCycle += dt * 11;
      const swing = Math.sin(this.walkCycle) * 0.65;
      this.denis.leftLeg.rotation.x = swing;
      this.denis.rightLeg.rotation.x = -swing;
      this.denis.leftArm.rotation.x = -swing * 0.7;
      this.denis.rightArm.rotation.x = swing * 0.7;

      this.stepAudioTimer -= dt;
      if (this.stepAudioTimer <= 0) {
        this.stepAudioTimer = 0.34;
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
    const throttle = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const steer = (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);

    // Speed subtly reflects boat load & fuel
    const hasFuel = this.syncState.fuel > 0;
    const loadPenalty = Math.max(0.75, 1.08 - this.syncState.cargoRatio * 0.25);
    const maxSpeed = (hasFuel ? 23 : 11) * loadPenalty;
    const targetSpeed = throttle > 0 ? maxSpeed : throttle < 0 ? -maxSpeed * 0.45 : 0;

    this.boatSpeed = THREE.MathUtils.damp(this.boatSpeed, targetSpeed, 2.8, dt);

    const turnRate = (Math.abs(this.boatSpeed) > 0.5 ? 1.55 : 0.85) * steer;
    this.boatYaw += turnRate * dt;
    this.boatTurnTilt = THREE.MathUtils.damp(this.boatTurnTilt, -steer * 0.14 * (Math.abs(this.boatSpeed) / maxSpeed), 5, dt);

    const nextX = this.boatPos.x + Math.sin(this.boatYaw) * this.boatSpeed * dt;
    const nextZ = this.boatPos.z + Math.cos(this.boatYaw) * this.boatSpeed * dt;

    // Collide smoothly with islands & outer rainforest rim
    let blocked = Math.hypot(nextX, nextZ) > 136;
    if (!blocked) {
      for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
        const m = MUNICIPALITIES[id];
        const dist = Math.hypot(nextX - m.islandCenter[0], nextZ - m.islandCenter[1]);
        if (dist < m.islandRadius + 3.2) {
          blocked = true;
          // Slide tangentially along shore
          const pushAngle = Math.atan2(this.boatPos.z - m.islandCenter[1], this.boatPos.x - m.islandCenter[0]);
          this.boatPos.x = m.islandCenter[0] + Math.cos(pushAngle) * (m.islandRadius + 3.3);
          this.boatPos.z = m.islandCenter[1] + Math.sin(pushAngle) * (m.islandRadius + 3.3);
          this.boatSpeed *= 0.6;
          break;
        }
      }
    }
    if (!blocked) {
      this.boatPos.x = nextX;
      this.boatPos.z = nextZ;
    }

    // Gentle fuel consumption while actively sailing
    if (Math.abs(throttle) > 0 && hasFuel) {
      this.fuelTickAccum += dt * 0.9;
      if (this.fuelTickAccum >= 1) {
        this.fuelTickAccum -= 1;
        this.callbacks.onFuelDelta(-1);
      }
    }

    // Boat transform + wave motion
    const bob = Math.sin(this.elapsed * 2.4 + this.boatPos.x * 0.08) * 0.14;
    const pitch = Math.cos(this.elapsed * 2.0) * 0.04 - (this.boatSpeed / 25) * 0.06;
    this.boat.group.position.set(this.boatPos.x, bob, this.boatPos.z);
    this.boat.group.rotation.set(pitch, this.boatYaw, this.boatTurnTilt);
    this.boat.propeller.rotation.z += dt * (4 + Math.abs(this.boatSpeed) * 0.9);

    // Seat Denis inside boat
    _vec3A.copy(this.boat.seatAnchor).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.boatYaw);
    this.playerPos.set(this.boatPos.x + _vec3A.x, bob + _vec3A.y, this.boatPos.z + _vec3A.z);
    this.playerYaw = this.boatYaw;
    this.denis.group.position.copy(this.playerPos);
    this.denis.group.rotation.set(pitch, this.boatYaw, this.boatTurnTilt);
    this.denis.leftLeg.rotation.x = 0;
    this.denis.rightLeg.rotation.x = 0;

    // Wake foam trail
    if (Math.abs(this.boatSpeed) > 3) {
      this.wakeSpawnTimer -= dt;
      if (this.wakeSpawnTimer <= 0) {
        this.wakeSpawnTimer = 0.075;
        for (const w of this.wakeParticles) {
          if (w.life <= 0) {
            w.pos.set(
              this.boatPos.x - Math.sin(this.boatYaw) * 2.8 + (Math.random() - 0.5) * 0.7,
              0.12,
              this.boatPos.z - Math.cos(this.boatYaw) * 2.8 + (Math.random() - 0.5) * 0.7,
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
    const distBack = isBoat ? 16.5 + Math.abs(this.boatSpeed) * 0.18 : 11.5;
    const height = isBoat ? 8.2 : 6.4;

    if (isBoat) {
      _camGoal.set(
        this.boatPos.x - Math.sin(this.boatYaw) * distBack,
        height,
        this.boatPos.z - Math.cos(this.boatYaw) * distBack,
      );
      _lookGoal.set(
        this.boatPos.x + Math.sin(this.boatYaw) * 6,
        2.0,
        this.boatPos.z + Math.cos(this.boatYaw) * 6,
      );
    } else {
      // Gentle fixed-angle Zelda adventure follow cam on islands
      _camGoal.set(this.playerPos.x, this.playerPos.y + height, this.playerPos.z + distBack);
      _lookGoal.set(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z);
    }

    const damping = isBoat ? 4.2 : 5.5;
    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _camGoal.x, damping, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _camGoal.y, damping, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _camGoal.z, damping, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, _lookGoal.x, 7, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, _lookGoal.y, 7, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, _lookGoal.z, 7, dt);

    this.camera.position.copy(this.camPos);
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeStrength * (this.shakeTimer / 0.5);
      this.camera.position.x += (Math.random() - 0.5) * decay;
      this.camera.position.y += (Math.random() - 0.5) * decay;
    }
    this.camera.lookAt(this.camLook);
  }

  private updateParticles(dt: number): void {
    const dummy = new THREE.Object3D();
    for (let i = 0; i < this.burstParticles.length; i++) {
      const p = this.burstParticles[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vel.y -= 9.5 * dt;
        p.pos.addScaledVector(p.vel, dt);
        const s = Math.max(0.001, p.life / p.maxLife);
        dummy.position.copy(p.pos);
        dummy.scale.setScalar(s);
      } else {
        dummy.position.set(0, -100, 0);
        dummy.scale.setScalar(0.001);
      }
      dummy.updateMatrix();
      this.burstMesh.setMatrixAt(i, dummy.matrix);
    }
    this.burstMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < this.wakeParticles.length; i++) {
      const w = this.wakeParticles[i];
      if (w.life > 0) {
        w.life -= dt * 0.9;
        const s = 0.5 + (1 - w.life) * 2.1;
        dummy.position.copy(w.pos);
        dummy.scale.setScalar(Math.max(0.001, w.life > 0 ? s : 0.001));
      } else {
        dummy.position.set(0, -50, 0);
        dummy.scale.setScalar(0.001);
      }
      dummy.updateMatrix();
      this.wakeMesh.setMatrixAt(i, dummy.matrix);
    }
    this.wakeMesh.instanceMatrix.needsUpdate = true;
  }

  private evaluateInteractable(): void {
    let best: InteractableHint | null = null;
    let bestDist = Infinity;

    if (this.mode === 'boat') {
      // Check docking proximity to any municipality pier
      for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
        const m = MUNICIPALITIES[id];
        const dist = Math.hypot(
          this.boatPos.x - m.boatDockPosition[0],
          this.boatPos.z - m.boatDockPosition[1],
        );
        if (dist < 13 && dist < bestDist) {
          bestDist = dist;
          best = {
            id: `dock_${id}`,
            kind: 'pier_dock',
            label: `Atracar em ${m.name}`,
            sublabel: m.regionSubtitle,
            municipality: id,
          };
        }
      }
      this.currentInteractable = best;
      return;
    }

    // On foot: check Atlas pages first
    this.pagePickups.forEach((item, pageId) => {
      if (!item.group.visible) return;
      const dist = Math.hypot(this.playerPos.x - item.pos.x, this.playerPos.z - item.pos.z);
      if (dist < 3.6 && dist < bestDist) {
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

    // Check NPCs
    for (const npc of this.npcEntries) {
      const dist = Math.hypot(this.playerPos.x - npc.pos.x, this.playerPos.z - npc.pos.z);
      if (dist < 4.5 && dist < bestDist) {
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

    // Check Guardian shrines
    for (const shrine of this.shrineEntries) {
      const dist = Math.hypot(this.playerPos.x - shrine.pos.x, this.playerPos.z - shrine.pos.z);
      if (dist < 6.4 && dist < bestDist) {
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

    // Check boarding boat at current municipality pier
    const curM = MUNICIPALITIES[this.dockedMunicipality];
    const distPier = Math.hypot(
      this.playerPos.x - curM.pierPosition[0],
      this.playerPos.z - curM.pierPosition[1],
    );
    if (distPier < 7.2 && distPier < bestDist) {
      best = {
        id: `board_${this.dockedMunicipality}`,
        kind: 'pier_board',
        label: this.syncState.boatPrepared
          ? 'Embarcar no Barco "Esperança do Negro"'
          : 'Barco no Trapiche (Fale com Dona Raimunda)',
        sublabel: this.syncState.boatPrepared
          ? 'Navegar pelos rios do Amazonas'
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

    const targetMeta = MUNICIPALITIES[this.syncState.trackedMunicipality];
    const tx = targetMeta.islandCenter[0];
    const tz = targetMeta.islandCenter[1];
    const dx = tx - px;
    const dz = tz - pz;
    const dist = Math.hypot(dx, dz);
    // Compass angle in degrees (0 = North / -Z, 90 = East / +X)
    const bearingDeg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;

    this.callbacks.onTelemetry({
      playerMode: this.mode,
      currentMunicipality: this.mode === 'foot' ? this.dockedMunicipality : minD < 28 ? nearest : 'rio',
      nearestMunicipality: nearest,
      playerX: px,
      playerZ: pz,
      headingRad: this.mode === 'boat' ? this.boatYaw : this.playerYaw,
      speedKnots: Math.round(Math.abs(this.boatSpeed) * 0.9),
      targetBearingDeg: bearingDeg,
      targetDistanceM: Math.round(dist * 4),
      interactable: this.currentInteractable,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.textures.dispose();
    this.rainforest.dispose();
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

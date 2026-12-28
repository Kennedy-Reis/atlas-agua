import * as THREE from 'three';
import {
  getPoiDock,
  ITACOATIARA_POI,
  MUNICIPALITIES,
  POI_DOCK_LENGTH,
  POI_DOCK_WIDTH,
  WORLD_RIVER_POIS,
  type RiverPoiSpec,
} from '../data/worldData';
import type { MunicipalityId, TimeOfDayPreset } from '../types/game';
import { boxColliders, type CircleCollider } from './collisionLogic';
import { isNearLandmark } from './landmarkLogic';
import {
  getIslandHeightAt,
  LANDMARK_TREE_MARGIN,
  type ProceduralTexturePack,
} from './proceduralAssets';
import { keepInteractivePointsClear } from './worldCollision';

export interface SkyLightingPreset {
  zenith: THREE.Color;
  horizon: THREE.Color;
  sunColor: THREE.Color;
  sunDir: THREE.Vector3;
  fogColor: THREE.Color;
  fogDensity: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  exposure: number;
}

export const TIME_PRESETS: Record<TimeOfDayPreset, SkyLightingPreset> = {
  manha: {
    zenith: new THREE.Color(0x1c63a8),
    horizon: new THREE.Color(0x9edbe8),
    sunColor: new THREE.Color(0xfff1cc),
    sunDir: new THREE.Vector3(0.55, 0.52, 0.45).normalize(),
    fogColor: new THREE.Color(0x8bcad8),
    fogDensity: 0.001,
    sunIntensity: 1.75,
    hemiSky: 0xbce6ff,
    hemiGround: 0x1d4728,
    hemiIntensity: 0.58,
    rimColor: 0x52d4c8,
    rimIntensity: 0.4,
    exposure: 1.0,
  },
  entardecer: {
    // Cinematic Golden Hour (rich warm sunset + deep lush rainforest contrast)
    zenith: new THREE.Color(0x1a3970),
    horizon: new THREE.Color(0xe68846),
    sunColor: new THREE.Color(0xffbe68),
    sunDir: new THREE.Vector3(-0.68, 0.26, -0.52).normalize(),
    fogColor: new THREE.Color(0xc27e54),
    fogDensity: 0.0011,
    sunIntensity: 1.9,
    hemiSky: 0xffc690,
    hemiGround: 0x1b3d27,
    hemiIntensity: 0.52,
    rimColor: 0x2ec7b8,
    rimIntensity: 0.48,
    exposure: 1.02,
  },
  crepusculo: {
    zenith: new THREE.Color(0x09132b),
    horizon: new THREE.Color(0x4a315e),
    sunColor: new THREE.Color(0xff8452),
    sunDir: new THREE.Vector3(-0.75, 0.14, -0.45).normalize(),
    fogColor: new THREE.Color(0x232440),
    fogDensity: 0.0014,
    sunIntensity: 1.25,
    hemiSky: 0x6c7eb8,
    hemiGround: 0x102920,
    hemiIntensity: 0.46,
    rimColor: 0x26c6b8,
    rimIntensity: 0.65,
    exposure: 0.98,
  },
};

export interface SkyDomeHandle {
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uZenith: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
  };
  applyPreset: (preset: TimeOfDayPreset) => SkyLightingPreset;
}

export function createAmazonSkyDome(initial: TimeOfDayPreset): SkyDomeHandle {
  const p = TIME_PRESETS[initial];
  const uniforms = {
    uTime: { value: 0 },
    uZenith: { value: p.zenith.clone() },
    uHorizon: { value: p.horizon.clone() },
    uSunColor: { value: p.sunColor.clone() },
    uSunDir: { value: p.sunDir.clone() },
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float elev = clamp(d.y, 0.0, 1.0);

        // Rich atmospheric sky gradient
        vec3 col = mix(uHorizon, uZenith, pow(elev, 0.52));

        // Warm horizon scatter glow
        float horizonBand = exp(-abs(d.y) * 6.5);
        col += uSunColor * horizonBand * 0.22;

        // Sun disc + atmospheric corona
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        float sunHalo = pow(sunDot, 12.0) * 0.55;
        float sunDisc = smoothstep(0.994, 0.9985, sunDot);
        col += uSunColor * sunHalo;
        col = mix(col, vec3(1.0, 0.98, 0.9), sunDisc);

        // Stylized drifting Amazonian cumulus cloud bands
        if (d.y > 0.04) {
          vec2 cloudUv = d.xz / (d.y + 0.28) * 1.45 + vec2(uTime * 0.012, uTime * 0.005);
          float c1 = noise(cloudUv * 2.1);
          float c2 = noise(cloudUv * 4.5 - vec2(uTime * 0.008, 0.0));
          float clouds = smoothstep(0.56, 0.84, c1 * 0.65 + c2 * 0.35) * smoothstep(0.04, 0.22, d.y);
          vec3 cloudCol = mix(uHorizon * 1.15, vec3(1.0, 0.95, 0.88), 0.55 + sunDot * 0.3);
          col = mix(col, cloudCol, clouds * 0.62);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(850, 28, 18), mat);
  mesh.frustumCulled = false;

  return {
    mesh,
    uniforms,
    applyPreset: (preset: TimeOfDayPreset) => {
      const next = TIME_PRESETS[preset];
      uniforms.uZenith.value.copy(next.zenith);
      uniforms.uHorizon.value.copy(next.horizon);
      uniforms.uSunColor.value.copy(next.sunColor);
      uniforms.uSunDir.value.copy(next.sunDir);
      return next;
    },
  };
}

export interface MacawActor {
  group: THREE.Group;
  leftWing: THREE.Object3D;
  rightWing: THREE.Object3D;
  centerX: number;
  centerZ: number;
  radius: number;
  altitude: number;
  speed: number;
  phase: number;
}

export interface EnhancedWorldHandles {
  macaws: MacawActor[];
  fireflies: THREE.InstancedMesh;
  fireflySeeds: Array<{ x: number; y: number; z: number; phase: number }>;
  whirlpools: Array<{ group: THREE.Group; pos: THREE.Vector3; radius: number }>;
  friendlyBoats: Array<{
    group: THREE.Group;
    orbitCenter: [number, number];
    orbitRadiusX: number;
    orbitRadiusZ: number;
    speed: number;
    phase: number;
  }>;
  /** Footprints of the large props that block walking, in world coordinates. */
  colliders: CircleCollider[];
  dispose: () => void;
}

/** Boulders at least this wide block the way; smaller ones stay decorative. */
const SOLID_BOULDER_MIN_RADIUS = 1.3;
/** The widest boulder, plus some room to walk around the landmark. */
const LANDMARK_BOULDER_MARGIN = 2.4;

export function buildEnhancedAmazonProps(
  scene: THREE.Scene,
  textures: ProceduralTexturePack,
): EnhancedWorldHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const colliders: CircleCollider[] = [];
  const seeded = (n: number) => {
    const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return s - Math.floor(s);
  };

  // ── 1. Shoreline River Boulders (InstancedMesh) ───────────────────────────
  const boulderCoords: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number; tint: number }> = [];
  let bIdx = 101;
  for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
    const m = MUNICIPALITIES[id];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + seeded(bIdx++) * 0.3;
      const r = m.islandRadius * (0.86 + seeded(bIdx++) * 0.22);
      const x = m.islandCenter[0] + Math.cos(ang) * r;
      const z = m.islandCenter[1] + Math.sin(ang) * r;
      if (Math.hypot(x - m.pierPosition[0], z - m.pierPosition[1]) < 8.5) continue;
      const h = getIslandHeightAt(x, z).height;
      const boulder = {
        x,
        y: Math.max(0.15, h - 0.15),
        z,
        sx: 0.7 + seeded(bIdx++) * 1.4,
        sy: 0.5 + seeded(bIdx++) * 0.9,
        sz: 0.7 + seeded(bIdx++) * 1.3,
        rot: seeded(bIdx++) * Math.PI * 2,
        tint: seeded(bIdx++),
      };
      if (!isNearLandmark(x, z, LANDMARK_BOULDER_MARGIN)) boulderCoords.push(boulder);
    }
  }
  const boulderGeo = new THREE.DodecahedronGeometry(1.0, 0);
  const boulderMat = new THREE.MeshStandardMaterial({
    map: textures.carvedStone,
    color: 0xffffff,
    roughness: 0.88,
  });
  const boulders = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderCoords.length);
  boulders.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  boulderCoords.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.rotation.set(b.rot * 0.3, b.rot, 0);
    dummy.scale.set(b.sx, b.sy, b.sz);
    dummy.updateMatrix();
    boulders.setMatrixAt(i, dummy.matrix);
    const boulderRadius = (b.sx + b.sz) / 2;
    if (boulderRadius >= SOLID_BOULDER_MIN_RADIUS) {
      colliders.push({ x: b.x, z: b.z, r: boulderRadius * 0.85 });
    }
    color.setHSL(0.32, 0.12, 0.42 + b.tint * 0.18);
    boulders.setColorAt(i, color);
  });
  boulders.instanceMatrix.needsUpdate = true;
  if (boulders.instanceColor) boulders.instanceColor.needsUpdate = true;
  boulders.computeBoundingSphere();
  scene.add(boulders);
  disposables.push(boulderGeo, boulderMat);

  // ── 2. Amazonian Palm / Açaí Trees along sandy shores (Composite Groups) ──
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x694628, roughness: 0.88 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x286e34, roughness: 0.72, side: THREE.DoubleSide });
  disposables.push(palmTrunkMat, palmFrondMat);

  const frondGeo = new THREE.ConeGeometry(0.55, 3.2, 4);
  frondGeo.scale(1.0, 1.0, 0.22);
  frondGeo.rotateX(Math.PI / 2.6);
  frondGeo.translate(0, 0, 1.45);
  disposables.push(frondGeo);

  const trunkSegGeo = new THREE.CylinderGeometry(0.16, 0.24, 5.4, 7);
  trunkSegGeo.translate(0, 2.7, 0);
  disposables.push(trunkSegGeo);

  let pIdx = 500;
  const palmTransforms: Array<{ x: number; y: number; z: number; rotY: number; tilt: number; scale: number }> = [];
  for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
    const m = MUNICIPALITIES[id];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.42;
      const r = m.islandRadius * 0.82;
      const x = m.islandCenter[0] + Math.cos(ang) * r;
      const z = m.islandCenter[1] + Math.sin(ang) * r;
      if (Math.hypot(x - m.pierPosition[0], z - m.pierPosition[1]) < 9.5) continue;
      if (id === 'manaus' && Math.hypot(x - 0, z - 11.5) < 11.0) continue;
      const h = getIslandHeightAt(x, z).height;
      const palm = {
        x,
        y: h - 0.1,
        z,
        rotY: seeded(pIdx++) * Math.PI * 2,
        tilt: 0.14 + seeded(pIdx++) * 0.14,
        scale: 0.85 + seeded(pIdx++) * 0.4,
      };
      if (!isNearLandmark(x, z, LANDMARK_TREE_MARGIN)) palmTransforms.push(palm);
    }
  }
  // 2 draw calls for every palm in the world (trunks + fronds), was ~7 meshes/palm
  const palmTrunks = new THREE.InstancedMesh(trunkSegGeo, palmTrunkMat, palmTransforms.length);
  const palmFronds = new THREE.InstancedMesh(frondGeo, palmFrondMat, palmTransforms.length * 6);
  palmTrunks.castShadow = true;
  {
    const dummyP = new THREE.Object3D();
    const crownP = new THREE.Object3D();
    palmTransforms.forEach((palm, i) => {
      dummyP.position.set(palm.x, palm.y, palm.z);
      dummyP.rotation.set(0, palm.rotY, palm.tilt);
      dummyP.scale.setScalar(palm.scale);
      dummyP.updateMatrix();
      palmTrunks.setMatrixAt(i, dummyP.matrix);
      crownP.position.set(
        palm.x - Math.sin(palm.tilt) * 5.2 * palm.scale * Math.cos(palm.rotY),
        palm.y + Math.cos(palm.tilt) * 5.2 * palm.scale,
        palm.z + Math.sin(palm.tilt) * 5.2 * palm.scale * Math.sin(palm.rotY),
      );
      for (let f = 0; f < 6; f++) {
        crownP.rotation.set(0.18, palm.rotY + (f / 6) * Math.PI * 2, 0);
        crownP.scale.setScalar(palm.scale);
        crownP.updateMatrix();
        palmFronds.setMatrixAt(i * 6 + f, crownP.matrix);
      }
    });
    palmTrunks.instanceMatrix.needsUpdate = true;
    palmFronds.instanceMatrix.needsUpdate = true;
    palmTrunks.computeBoundingSphere();
    palmFronds.computeBoundingSphere();
    scene.add(palmTrunks, palmFronds);
  }

  // ── 3. Port Landmarks: Manaus Port Crane + Watchtower + Extra Palafitas ───
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlanks, color: 0xffffff, roughness: 0.78 });
  const steelGold = new THREE.MeshStandardMaterial({ color: 0xd99429, roughness: 0.35, metalness: 0.65 });
  const warmWindow = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffb338,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  disposables.push(woodMat, steelGold, warmWindow);

  // Manaus Port Watchtower & Beacon (tall spawn landmark visible immediately!)
  const towerH = getIslandHeightAt(-11, 10).height;
  const watchtower = new THREE.Group();
  watchtower.position.set(-11, towerH, 10);
  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 7.5, 8), woodMat);
  tBase.position.y = 3.75;
  tBase.castShadow = true;
  const tDeck = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.1, 0.4, 8), steelGold);
  tDeck.position.y = 7.6;
  const tCabin = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.1, 8), warmWindow);
  tCabin.position.y = 8.85;
  const tRoof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0xc94932, roughness: 0.65 }));
  tRoof.position.y = 10.7;
  watchtower.add(tBase, tDeck, tCabin, tRoof);
  scene.add(watchtower);
  colliders.push({ x: -11, z: 10, r: 2.0 });

  // Extra Ribeirinho Palafita houses on Careiro & Parintins for lived-in GTA town feel
  const extraHouses: Array<[number, number, number]> = [
    [MUNICIPALITIES.careiro.islandCenter[0] - 9, MUNICIPALITIES.careiro.islandCenter[1] + 6, 0x268c82],
    [MUNICIPALITIES.parintins.islandCenter[0] - 9, MUNICIPALITIES.parintins.islandCenter[1] + 9, 0x2268b8],
    [MUNICIPALITIES.parintins.islandCenter[0] + 10, MUNICIPALITIES.parintins.islandCenter[1] + 7, 0xd44034],
  ];
  extraHouses.forEach(([hx, hz, wallHex]) => {
    const hy = getIslandHeightAt(hx, hz).height;
    const house = new THREE.Group();
    house.position.set(hx, hy, hz);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.6, 3.6),
      new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.72 }),
    );
    body.position.y = 1.9;
    body.castShadow = true;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(3.6, 1.9, 4),
      new THREE.MeshStandardMaterial({ map: textures.thatchRoof, color: 0xffffff, roughness: 0.85 }),
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.1;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.12), warmWindow);
    win.position.set(0, 2.0, 1.82);
    const stiltBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.9, 4.0), woodMat);
    stiltBase.position.y = 0.45;
    house.add(stiltBase, body, roof, win);
    scene.add(house);
    colliders.push(...boxColliders(hx, hz, 2.3, 2.0));
  });

  // ── 4. Circling Flocks of Scarlet & Blue-Gold Macaws (Araras) ─────────────
  const macaws: MacawActor[] = [];
  const wingGeo = new THREE.BoxGeometry(1.15, 0.08, 0.42);
  wingGeo.translate(0.55, 0, 0);
  const bodyGeo = new THREE.ConeGeometry(0.22, 1.1, 6);
  bodyGeo.rotateX(Math.PI / 2);
  disposables.push(wingGeo, bodyGeo);

  const macawConfigs: Array<{ id: MunicipalityId; count: number; col1: number; col2: number }> = [
    { id: 'manaus', count: 3, col1: 0xd93829, col2: 0xf0b832 },
    { id: 'careiro', count: 2, col1: 0x1d70c4, col2: 0xf0b832 },
    { id: 'novo_airao', count: 3, col1: 0xd93829, col2: 0x26c6b8 },
    { id: 'parintins', count: 3, col1: 0x2268b8, col2: 0xd44034 },
  ];
  let mPhase = 0;
  for (const cfg of macawConfigs) {
    const c = MUNICIPALITIES[cfg.id].islandCenter;
    const bMat = new THREE.MeshStandardMaterial({ color: cfg.col1, roughness: 0.45 });
    const wMat = new THREE.MeshStandardMaterial({ color: cfg.col2, roughness: 0.45 });
    disposables.push(bMat, wMat);
    for (let i = 0; i < cfg.count; i++) {
      const g = new THREE.Group();
      const b = new THREE.Mesh(bodyGeo, bMat);
      const lw = new THREE.Group();
      const lwMesh = new THREE.Mesh(wingGeo, wMat);
      lw.add(lwMesh);
      const rw = new THREE.Group();
      const rwMesh = new THREE.Mesh(wingGeo, wMat);
      rwMesh.scale.x = -1;
      rw.add(rwMesh);
      g.add(b, lw, rw);
      scene.add(g);
      macaws.push({
        group: g,
        leftWing: lw,
        rightWing: rw,
        centerX: c[0],
        centerZ: c[1],
        radius: 16 + i * 5.5,
        altitude: 14 + (i % 3) * 3.5,
        speed: 0.42 + i * 0.08,
        phase: mPhase++ * 1.35,
      });
    }
  }

  // ── 5. Floating Fireflies / Golden Pollen Motes ───────────────────────────
  const fireflyCount = 80;
  const fireflyGeo = new THREE.OctahedronGeometry(0.14, 0);
  const fireflyMat = new THREE.MeshBasicMaterial({ color: 0xffe88a });
  const fireflies = new THREE.InstancedMesh(fireflyGeo, fireflyMat, fireflyCount);
  fireflies.frustumCulled = false;
  const fireflySeeds: Array<{ x: number; y: number; z: number; phase: number }> = [];
  const ids = Object.keys(MUNICIPALITIES) as MunicipalityId[];
  for (let i = 0; i < fireflyCount; i++) {
    const m = MUNICIPALITIES[ids[i % ids.length]];
    const a = seeded(i * 17 + 1) * Math.PI * 2;
    const r = seeded(i * 23 + 2) * (m.islandRadius + 14);
    const fx = m.islandCenter[0] + Math.cos(a) * r;
    const fz = m.islandCenter[1] + Math.sin(a) * r;
    const fy = 1.8 + seeded(i * 31 + 3) * 6.5;
    fireflySeeds.push({ x: fx, y: fy, z: fz, phase: seeded(i * 41) * Math.PI * 2 });
  }
  scene.add(fireflies);
  disposables.push(fireflyGeo, fireflyMat);

  // ── 6. River Whirlpools (Live Navigation Hazards!) ────────────────────────
  const whirlpoolPositions: Array<[number, number]> = [
    [-57, 48],
    [-101, -40],
    [48, -35],
    [70, 57],
    [-150, 30],
    [118, 52],
  ];
  const whirlpools: Array<{ group: THREE.Group; pos: THREE.Vector3; radius: number }> = [];
  const swirlMat = new THREE.MeshBasicMaterial({
    color: 0xd9f7f4,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const swirlCoreMat = new THREE.MeshBasicMaterial({
    color: 0x0b2629,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(swirlMat, swirlCoreMat);

  whirlpoolPositions.forEach(([wx, wz]) => {
    const g = new THREE.Group();
    g.position.set(wx, 0.18, wz);
    const core = new THREE.Mesh(new THREE.CircleGeometry(2.0, 20), swirlCoreMat);
    core.rotation.x = -Math.PI / 2;
    const r1 = new THREE.Mesh(new THREE.RingGeometry(2.1, 3.1, 24, 1, 0, Math.PI * 1.45), swirlMat);
    r1.rotation.x = -Math.PI / 2;
    r1.position.y = 0.03;
    const r2 = new THREE.Mesh(new THREE.RingGeometry(3.8, 4.7, 24, 1, Math.PI * 0.5, Math.PI * 1.4), swirlMat);
    r2.rotation.x = -Math.PI / 2;
    r2.position.y = 0.05;
    g.add(core, r1, r2);
    scene.add(g);
    whirlpools.push({ group: g, pos: new THREE.Vector3(wx, 0, wz), radius: 5.2 });
  });

  // ── 7. Ambient Friendly Ribeirinho River Boats (Living Open-World Traffic) ─
  const friendlyBoats: EnhancedWorldHandles['friendlyBoats'] = [];
  // These boats have no collision, so their ellipses must stay on open water.
  const trafficRoutes: Array<{ center: [number, number]; rx: number; rz: number; speed: number; color: number }> = [
    { center: [0, 0], rx: 50, rz: 56, speed: 0.09, color: 0x2b8c7c },
    { center: [-115, -10], rx: 55, rz: 32, speed: -0.09, color: 0xd97d34 },
    { center: [80, -45], rx: 45, rz: 35, speed: 0.1, color: 0x386cb0 },
  ];
  trafficRoutes.forEach((tr, idx) => {
    const boat = buildFriendlyBoatModel(tr.color);
    scene.add(boat);
    friendlyBoats.push({
      group: boat,
      orbitCenter: tr.center,
      orbitRadiusX: tr.rx,
      orbitRadiusZ: tr.rz,
      speed: tr.speed,
      phase: idx * 2.1,
    });
  });

  return {
    macaws,
    fireflies,
    fireflySeeds,
    whirlpools,
    friendlyBoats,
    colliders: keepInteractivePointsClear(colliders),
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

function buildFriendlyBoatModel(canopyHex: number): THREE.Group {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.75, 4.8),
    new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.72 }),
  );
  hull.position.y = 0.45;
  const prow = new THREE.Mesh(
    new THREE.ConeGeometry(0.96, 1.6, 4),
    new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.72 }),
  );
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.position.set(0, 0.45, 3.15);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 1.1, 2.4),
    new THREE.MeshStandardMaterial({ color: canopyHex, roughness: 0.55 }),
  );
  cabin.position.set(0, 1.35, -0.2);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffb338, emissiveIntensity: 1.5 }),
  );
  lamp.position.set(0, 1.35, 2.3);
  g.add(hull, prow, cabin, lamp);
  return g;
}

export function buildPirateBoatModel(): THREE.Group {
  const g = new THREE.Group();
  const darkHull = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.42, metalness: 0.55 });
  const hazardRed = new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.48, metalness: 0.25 });
  const beaconGlow = new THREE.MeshStandardMaterial({
    color: 0xff5a42,
    emissive: 0xff2b1a,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  // Angular armored speedboat hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 5.8), darkHull);
  hull.position.y = 0.55;
  hull.castShadow = true;
  const prow = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.2, 4), hazardRed);
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.position.set(0, 0.58, 3.9);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.4, 2.3), darkHull);
  bridge.position.set(0, 1.6, -0.5);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.26, 4.6), hazardRed);
  stripe.position.set(0, 0.85, 0);
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), beaconGlow);
  beacon.position.set(0, 2.85, -0.5);
  beacon.name = 'enemyBeacon';

  // Telegraph attack ring on water (hidden until enemy charges attack!)
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(1.2, 1.7, 28),
    new THREE.MeshBasicMaterial({
      color: 0xff3b2f,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.25;
  telegraphRing.name = 'telegraphRing';

  g.add(hull, prow, bridge, stripe, beacon, telegraphRing);
  return g;
}

export function buildBlockadeBuoyModel(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.6, 1.3, 12),
    new THREE.MeshStandardMaterial({ color: 0xc9382b, roughness: 0.45, metalness: 0.25 }),
  );
  base.position.y = 0.6;
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.48, 0.35, 12),
    new THREE.MeshStandardMaterial({ color: 0xf4c842, roughness: 0.5 }),
  );
  band.position.y = 0.7;
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.55, 2.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.5, metalness: 0.6 }),
  );
  tower.position.y = 2.1;
  const strobe = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({
      color: 0xff4c3b,
      emissive: 0xff2b1a,
      emissiveIntensity: 2.2,
    }),
  );
  strobe.position.y = 3.6;
  strobe.name = 'enemyBeacon';

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.5, 24),
    new THREE.MeshBasicMaterial({
      color: 0xff4c3b,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.2;

  g.add(base, band, tower, strobe, ring);
  return g;
}

export function buildMegaDragaCoreModel(): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.4, metalness: 0.72 });
  const rust = new THREE.MeshStandardMaterial({ color: 0x8f3424, roughness: 0.65, metalness: 0.3 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xff623b,
    emissive: 0xff2a14,
    emissiveIntensity: 2.4,
    roughness: 0.15,
  });

  const barge = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.5, 6.2), steel);
  barge.position.y = 0.75;
  const crane = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.8, 1.1), rust);
  crane.position.set(-1.7, 3.2, -1.6);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 4.4, 10), steel);
  stack.position.set(1.7, 3.0, -1.6);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), coreMat);
  core.position.set(0, 3.2, 0.6);
  core.name = 'enemyBeacon';

  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(2.0, 2.9, 32),
    new THREE.MeshBasicMaterial({
      color: 0xff3b2f,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.28;
  telegraphRing.name = 'telegraphRing';

  g.add(barge, crane, stack, core, telegraphRing);
  return g;
}

export function buildCheckpointGateModel(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd561,
    emissive: 0xe5a93c,
    emissiveIntensity: 1.8,
    roughness: 0.25,
    metalness: 0.6,
  });
  const cyanMat = new THREE.MeshBasicMaterial({
    color: 0x26c6b8,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.32, 10, 28, Math.PI), goldMat);
  arch.position.y = 0.4;
  const buoyL = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 1.5, 10), goldMat);
  buoyL.position.set(-4.8, 0.55, 0);
  const buoyR = buoyL.clone();
  buoyR.position.x = 4.8;

  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 16, 12, 1, true), cyanMat);
  beam.position.y = 8;

  const arrow = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.1, 4), goldMat);
  arrow.rotation.x = Math.PI;
  arrow.position.y = 7.5;
  arrow.name = 'gateArrow';

  g.add(arch, buoyL, buoyR, beam, arrow);
  return g;
}

export function buildMissionBeaconModel(): THREE.Group {
  const g = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xf0ba52,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf0ba52,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.35, 34, 14, 1, true), beamMat);
  column.position.y = 17;
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.0, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.25;
  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffe484,
      emissive: 0xe5a93c,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    }),
  );
  diamond.position.y = 4.5;
  diamond.name = 'beaconDiamond';

  g.add(column, ring, diamond);
  return g;
}

export function buildTreasureCrateModel(): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.05, 1.4),
    new THREE.MeshStandardMaterial({ color: 0xb87635, roughness: 0.65 }),
  );
  box.position.y = 0.55;
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.24, 1.48),
    new THREE.MeshStandardMaterial({ color: 0xe5a93c, roughness: 0.28, metalness: 0.78 }),
  );
  band.position.y = 0.75;
  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.08, 8, 22),
    new THREE.MeshBasicMaterial({ color: 0xffe073 }),
  );
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = 0.35;
  g.add(box, band, glowRing);
  return g;
}

/** River islets are flat discs that getIslandHeightAt does not know about. */
const ISLET_THICKNESS = 1.5;
const ISLET_CENTER_Y = 0.15;

export interface LighthouseHandle {
  /** Lamp position, for the celebration burst. */
  lampPos: THREE.Vector3;
  setLit: (lit: boolean) => void;
  /** Turns the light beams; nothing moves while the lamp is out. */
  update: (dt: number) => void;
}

/** Striped lighthouse with a dark lamp; `setLit` turns on the lamp and its two beams. */
function buildLighthouse(
  scene: THREE.Scene,
  [x, z]: [number, number],
  disposables: Array<{ dispose: () => void }>,
): LighthouseHandle {
  const towerHeight = 9;
  const lampHeight = towerHeight + 0.8;
  const beamLength = 26;
  const group = new THREE.Group();
  group.name = 'lighthouse_itacoatiara';
  group.position.set(x, ISLET_CENTER_Y + ISLET_THICKNESS / 2, z);

  const towerGeo = new THREE.CylinderGeometry(0.85, 1.35, towerHeight, 14);
  towerGeo.translate(0, towerHeight / 2, 0);
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xf6efe2, roughness: 0.75 });
  const stripeGeo = new THREE.CylinderGeometry(1.08, 1.2, 1.6, 14);
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xc83e3b, roughness: 0.7 });
  const roofGeo = new THREE.ConeGeometry(1.15, 1.1, 14);
  const lampGeo = new THREE.CylinderGeometry(0.62, 0.62, 1.4, 12);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x4a4f4c, roughness: 0.35 });

  const tower = new THREE.Mesh(towerGeo, towerMat);
  tower.castShadow = true;
  const stripe = new THREE.Mesh(stripeGeo, trimMat);
  stripe.position.y = towerHeight * 0.48;
  const lamp = new THREE.Mesh(lampGeo, lampMat);
  lamp.position.y = lampHeight;
  const roof = new THREE.Mesh(roofGeo, trimMat);
  roof.position.y = lampHeight + 1.2;

  // Narrow at the lamp and wide at the far end, one on each side.
  const beamGeo = new THREE.CylinderGeometry(2.4, 0.3, beamLength, 12, 1, true);
  beamGeo.translate(0, beamLength / 2, 0);
  beamGeo.rotateZ(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffdf7a,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beams = new THREE.Group();
  beams.name = 'lighthouseBeams';
  beams.position.y = lampHeight;
  beams.visible = false;
  const opposite = new THREE.Mesh(beamGeo, beamMat);
  opposite.rotation.y = Math.PI;
  beams.add(new THREE.Mesh(beamGeo, beamMat), opposite);

  group.add(tower, stripe, lamp, roof, beams);
  scene.add(group);
  disposables.push(towerGeo, towerMat, stripeGeo, trimMat, roofGeo);
  disposables.push(lampGeo, lampMat, beamGeo, beamMat);

  return {
    lampPos: new THREE.Vector3(x, group.position.y + lampHeight, z),
    setLit: (lit) => {
      beams.visible = lit;
      lampMat.color.setHex(lit ? 0xffe9a8 : 0x4a4f4c);
      lampMat.emissive.setHex(lit ? 0xffc53d : 0x000000);
      lampMat.emissiveIntensity = lit ? 2.2 : 0;
    },
    update: (dt) => {
      if (beams.visible) beams.rotation.y += dt * 0.7;
    },
  };
}

export interface RiverPoiHandles {
  pois: RiverPoiSpec[];
  itacoatiaraLighthouse: LighthouseHandle;
  dispose: () => void;
}

/**
 * Ilhazinhas decorativas entre os portos (comunidades ribeirinhas, furos e
 * pesqueiros de WORLD_RIVER_POIS). Tudo instanciado: ~7 draw calls no total
 * para os 10 POIs (discos, casas, telhados, troncos, copas, trapiches, boias).
 */
export function buildRiverJourneyPois(
  scene: THREE.Scene,
  textures: ProceduralTexturePack,
): RiverPoiHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const seeded = (n: number) => {
    const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let idx = 3100;

  // Sandy-green islet discs
  const discGeo = new THREE.CylinderGeometry(1, 1.18, ISLET_THICKNESS, 18);
  const discMat = new THREE.MeshStandardMaterial({
    map: textures.islandGrass,
    color: 0x9db877,
    roughness: 0.92,
  });
  const discs = new THREE.InstancedMesh(discGeo, discMat, WORLD_RIVER_POIS.length);
  discs.name = 'river_poi_land';
  discs.receiveShadow = true;
  WORLD_RIVER_POIS.forEach((poi, i) => {
    dummy.position.set(poi.pos[0], ISLET_CENTER_Y, poi.pos[1]);
    dummy.rotation.set(0, seeded(idx++) * Math.PI, 0);
    dummy.scale.set(poi.radius, 1, poi.radius * (0.82 + seeded(idx++) * 0.3));
    dummy.updateMatrix();
    discs.setMatrixAt(i, dummy.matrix);
  });
  discs.instanceMatrix.needsUpdate = true;
  discs.computeBoundingSphere();
  scene.add(discs);
  disposables.push(discGeo, discMat);

  // Palafita houses (comunidades) + thatch roofs, instance-colored walls
  const houseSpots: Array<{ x: number; y: number; z: number; rot: number; tint: number }> = [];
  const treeSpots: Array<{ x: number; y: number; z: number; scale: number; tint: number }> = [];
  const dockSpots: Array<{ x: number; z: number; rot: number }> = [];
  for (const poi of WORLD_RIVER_POIS) {
    const [cx, cz] = poi.pos;
    const houses = poi.kind === 'comunidade' ? 5 : poi.kind === 'pesca' ? 1 : 0;
    for (let i = 0; i < houses; i++) {
      const ang = seeded(idx++) * Math.PI * 2;
      const r = poi.radius * (0.25 + seeded(idx++) * 0.45);
      const x = cx + Math.cos(ang) * r;
      const z = cz + Math.sin(ang) * r;
      houseSpots.push({
        x,
        y: getIslandHeightAt(x, z).height,
        z,
        rot: seeded(idx++) * Math.PI * 2,
        tint: seeded(idx++),
      });
    }
    const trees = poi.kind === 'ilha' ? 9 : 6;
    for (let i = 0; i < trees; i++) {
      const ang = seeded(idx++) * Math.PI * 2;
      const r = poi.radius * (0.35 + seeded(idx++) * 0.55);
      const x = cx + Math.cos(ang) * r;
      const z = cz + Math.sin(ang) * r;
      treeSpots.push({
        x,
        y: getIslandHeightAt(x, z).height - 0.1,
        z,
        scale: 0.75 + seeded(idx++) * 0.55,
        tint: seeded(idx++),
      });
    }
    // Small wooden dock pointing toward the nearest port route (toward Manaus)
    const dock = getPoiDock(poi);
    dockSpots.push({ x: dock.x, z: dock.z, rot: dock.yaw });
  }

  const houseGeo = new THREE.BoxGeometry(2.6, 1.9, 2.2);
  houseGeo.translate(0, 1.35, 0);
  const houseMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const houses = new THREE.InstancedMesh(houseGeo, houseMat, houseSpots.length);
  houses.castShadow = true;
  const roofGeo = new THREE.ConeGeometry(2.35, 1.35, 4);
  roofGeo.rotateY(Math.PI / 4);
  roofGeo.translate(0, 2.95, 0);
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.thatchRoof, roughness: 0.88 });
  const roofs = new THREE.InstancedMesh(roofGeo, roofMat, houseSpots.length);
  const wallPalette = [0x2b8c82, 0xd97d34, 0x386cb0, 0xc83e3b, 0xe5a93c, 0xf0e1c6];
  houseSpots.forEach((h, i) => {
    dummy.position.set(h.x, h.y, h.z);
    dummy.rotation.set(0, h.rot, 0);
    dummy.scale.setScalar(0.9 + h.tint * 0.35);
    dummy.updateMatrix();
    houses.setMatrixAt(i, dummy.matrix);
    roofs.setMatrixAt(i, dummy.matrix);
    color.setHex(wallPalette[Math.floor(h.tint * wallPalette.length) % wallPalette.length]);
    houses.setColorAt(i, color);
  });
  houses.instanceMatrix.needsUpdate = true;
  roofs.instanceMatrix.needsUpdate = true;
  if (houses.instanceColor) houses.instanceColor.needsUpdate = true;
  houses.computeBoundingSphere();
  roofs.computeBoundingSphere();
  scene.add(houses, roofs);
  disposables.push(houseGeo, houseMat, roofGeo, roofMat);

  // Canopy trees (trunk + crown instanced)
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.48, 3.8, 7);
  trunkGeo.translate(0, 1.9, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x573a22, roughness: 0.9 });
  const crownGeo = new THREE.DodecahedronGeometry(2.0, 1);
  crownGeo.scale(1.2, 0.75, 1.15);
  crownGeo.translate(0, 4.3, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeSpots.length);
  crowns.castShadow = true;
  treeSpots.forEach((t, i) => {
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(0, t.tint * Math.PI * 2, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    crowns.setMatrixAt(i, dummy.matrix);
    color.setHSL(0.34 + (t.tint - 0.5) * 0.07, 0.55, 0.2 + t.tint * 0.1);
    crowns.setColorAt(i, color);
  });
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  scene.add(trunks, crowns);
  disposables.push(trunkGeo, trunkMat, crownGeo, crownMat);

  // Wooden docks + golden discovery buoys
  const dockGeo = new THREE.BoxGeometry(POI_DOCK_WIDTH, 0.28, POI_DOCK_LENGTH);
  const dockMat = new THREE.MeshStandardMaterial({ map: textures.woodPlanks, roughness: 0.85 });
  const docks = new THREE.InstancedMesh(dockGeo, dockMat, dockSpots.length);
  dockSpots.forEach((d, i) => {
    dummy.position.set(d.x, 0.55, d.z);
    dummy.rotation.set(0, d.rot, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    docks.setMatrixAt(i, dummy.matrix);
  });
  docks.instanceMatrix.needsUpdate = true;
  docks.computeBoundingSphere();
  scene.add(docks);
  disposables.push(dockGeo, dockMat);

  const buoyGeo = new THREE.OctahedronGeometry(0.55, 0);
  const buoyMat = new THREE.MeshStandardMaterial({
    color: 0xffd561,
    emissive: 0xe5a93c,
    emissiveIntensity: 1.1,
    roughness: 0.3,
  });
  const buoys = new THREE.InstancedMesh(buoyGeo, buoyMat, WORLD_RIVER_POIS.length);
  WORLD_RIVER_POIS.forEach((poi, i) => {
    dummy.position.set(poi.pos[0], 2.6, poi.pos[1]);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    buoys.setMatrixAt(i, dummy.matrix);
  });
  buoys.instanceMatrix.needsUpdate = true;
  buoys.computeBoundingSphere();
  scene.add(buoys);
  disposables.push(buoyGeo, buoyMat);

  return {
    pois: WORLD_RIVER_POIS,
    // In the middle of the islet, where no boat gets.
    itacoatiaraLighthouse: buildLighthouse(scene, ITACOATIARA_POI.pos, disposables),
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

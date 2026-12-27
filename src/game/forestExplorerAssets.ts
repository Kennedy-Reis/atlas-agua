import * as THREE from 'three';
import { MUNICIPALITIES, WORLD_FOREST_CENTERS, WORLD_FOREST_CHESTS } from '../data/worldData';
import type { ForestChestSpec, MunicipalityId, WildlifeKind } from '../types/game';
import type { CircleCollider } from './collisionLogic';
import { getIslandHeightAt, type ProceduralTexturePack } from './proceduralAssets';
import { MUNICIPALITY_BIOMES, type WildlifeBehaviorState } from './survivalLogic';
import { buildClearingGeometry, buildCreekGeometry, getCreekCourse } from './terrainDrape';
import { keepInteractivePointsClear } from './worldCollision';

export interface ForestChestHandle {
  spec: ForestChestSpec;
  group: THREE.Group;
  lidPivot: THREE.Object3D;
  glowRing: THREE.Mesh;
  pos: THREE.Vector3;
  opened: boolean;
}

export interface WildlifeActorHandle {
  id: string;
  kind: WildlifeKind;
  municipality: MunicipalityId;
  group: THREE.Group;
  bodyParts: THREE.Object3D[];
  warnRing: THREE.Mesh;
  homePos: THREE.Vector3;
  pos: THREE.Vector3;
  yaw: number;
  state: WildlifeBehaviorState;
  cooldownSec: number;
  baseSpeed: number;
  phase: number;
}

export interface ForestWorldHandles {
  chests: Map<string, ForestChestHandle>;
  wildlife: WildlifeActorHandle[];
  vines: THREE.Object3D[];
  /** Giant samaúma trunks, in world coordinates. */
  colliders: CircleCollider[];
  dispose: () => void;
}

const seeded = (n: number) => {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};

export function buildForestPeninsulasAndWildlife(
  scene: THREE.Scene,
  textures: ProceduralTexturePack,
): ForestWorldHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const vines: THREE.Object3D[] = [];
  const chests = new Map<string, ForestChestHandle>();

  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x8a653e, roughness: 0.94 });
  const mudMat = new THREE.MeshStandardMaterial({ color: 0x5c4b34, roughness: 0.9 });
  const creekMat = new THREE.MeshStandardMaterial({
    color: 0x166d6b,
    roughness: 0.25,
    metalness: 0.1,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
  });
  const varzeaWaterMat = new THREE.MeshStandardMaterial({
    color: 0x5a4c2d,
    roughness: 0.3,
    metalness: 0.08,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlanks,
    color: 0xc2925f,
    roughness: 0.82,
  });
  const giantTrunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3520, roughness: 0.92 });
  const giantCrownMat = new THREE.MeshStandardMaterial({ color: 0x20592b, roughness: 0.82 });
  const giantCrownTopMat = new THREE.MeshStandardMaterial({ color: 0x2f7539, roughness: 0.8 });
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x3a6e2d, roughness: 0.85 });
  const fernMat = new THREE.MeshStandardMaterial({
    color: 0x2e7d3a,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffdf7a,
    emissive: 0xffb338,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xf5c84c,
    emissive: 0xc98b1e,
    emissiveIntensity: 0.3,
    roughness: 0.5,
  });

  disposables.push(
    dirtMat,
    mudMat,
    creekMat,
    varzeaWaterMat,
    woodMat,
    giantTrunkMat,
    giantCrownMat,
    giantCrownTopMat,
    vineMat,
    fernMat,
    lanternGlowMat,
    flowerMat,
  );

  let seedIdx = 900;

  // Instancing collectors: repeated forest props become a handful of
  // InstancedMesh draw calls instead of hundreds of individual meshes.
  const patchSpots: Array<{ x: number; y: number; z: number; mud: boolean }> = [];
  const postSpots: Array<{ x: number; y: number; z: number }> = [];
  const flowerSpots: Array<{ x: number; y: number; z: number }> = [];
  const giantSpots: Array<{ x: number; y: number; z: number; height: number }> = [];
  const fernSpots: Array<{ x: number; y: number; z: number }> = [];

  // ── 1. Build Expanded Forest Hinterland Lobes for all 4 Municipalities ──
  for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
    const m = MUNICIPALITIES[id];
    const biome = MUNICIPALITY_BIOMES[id];
    const [fx, fz] = WORLD_FOREST_CENTERS[id];
    const fRadius = biome.forestRadius;

    // Multi-ring sculpted radial terrain mesh so the forest hills & clearing rise smoothly above water
    const rings = 9;
    const segs = 36;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    // Center vertex
    const centerH = Math.max(0.65, getIslandHeightAt(fx, fz).height);
    positions.push(0, centerH, 0);
    uvs.push(0.5, 0.5);

    for (let r = 1; r <= rings; r++) {
      const frac = r / rings;
      const rad = fRadius * 1.05 * frac;
      for (let s = 0; s < segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        const vx = Math.cos(ang) * rad;
        const vz = Math.sin(ang) * rad;
        const wx = fx + vx;
        const wz = fz + vz;
        const h = frac >= 0.98 ? -0.45 : Math.max(0.32, getIslandHeightAt(wx, wz).height);
        positions.push(vx, h, vz);
        uvs.push(0.5 + (vx / (fRadius * 2.1)), 0.5 + (vz / (fRadius * 2.1)));
      }
    }

    // Center fan
    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs;
      indices.push(0, 1 + next, 1 + s);
    }
    // Outer rings
    for (let r = 1; r < rings; r++) {
      const rowA = 1 + (r - 1) * segs;
      const rowB = 1 + r * segs;
      for (let s = 0; s < segs; s++) {
        const next = (s + 1) % segs;
        indices.push(rowA + s, rowA + next, rowB + next);
        indices.push(rowA + s, rowB + next, rowB + s);
      }
    }

    const lobeGeo = new THREE.BufferGeometry();
    lobeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    lobeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    lobeGeo.setIndex(indices);
    lobeGeo.computeVertexNormals();

    const turfTint =
      id === 'careiro'
        ? 0x4b8747
        : id === 'novo_airao'
          ? 0x2b6b42
          : id === 'parintins'
            ? 0x3b8449
            : 0x418d4b;
    const lobeMat = new THREE.MeshStandardMaterial({
      map: textures.islandGrass,
      color: turfTint,
      roughness: 0.9,
    });
    const lobeMesh = new THREE.Mesh(lobeGeo, lobeMat);
    lobeMesh.name = `forest_ground_${id}`;
    lobeMesh.position.set(fx, 0, fz);
    lobeMesh.receiveShadow = true;

    const rimGeo = new THREE.CylinderGeometry(fRadius * 1.04, fRadius * 1.2, 0.72, 32);
    const rimMat = new THREE.MeshStandardMaterial({
      color: biome.hasFloodedVarzea ? 0x9b8255 : 0xc8ae7a,
      roughness: 0.92,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.name = `forest_rim_${id}`;
    rimMesh.position.set(fx, -0.14, fz);
    rimMesh.receiveShadow = true;

    // Lush green isthmus saddle bridging port center and forest peninsula seamlessly over the beach seam
    const neckX = (m.islandCenter[0] + fx) * 0.5;
    const neckZ = (m.islandCenter[1] + fz) * 0.5;
    const neckH = Math.max(0.75, getIslandHeightAt(neckX, neckZ).height);
    const neckGeo = new THREE.CylinderGeometry(9.5, 11.2, neckH + 0.4, 20);
    const neckMesh = new THREE.Mesh(neckGeo, lobeMat);
    neckMesh.name = `forest_neck_${id}`;
    neckMesh.position.set(neckX, (neckH - 0.4) * 0.5, neckZ);
    neckMesh.receiveShadow = true;

    scene.add(rimMesh, lobeMesh, neckMesh);
    disposables.push(lobeGeo, lobeMat, rimGeo, rimMat, neckGeo);

    // Direction vector from port center into forest center
    const dirX = fx - m.islandCenter[0];
    const dirZ = fz - m.islandCenter[1];
    const dirLen = Math.max(0.01, Math.hypot(dirX, dirZ));
    const ux = dirX / dirLen;
    const uz = dirZ / dirLen;
    const perpX = -uz;
    const perpZ = ux;

    // ── Trails (Trilhas) winding from port edge to forest clearing & chests ──
    const trailNodes: Array<[number, number]> = [
      [m.islandCenter[0] + ux * (m.islandRadius * 0.48), m.islandCenter[1] + uz * (m.islandRadius * 0.48)],
      [m.islandCenter[0] + ux * (m.islandRadius * 0.88) + perpX * 2.5, m.islandCenter[1] + uz * (m.islandRadius * 0.88) + perpZ * 2.5],
      [fx - ux * 5 + perpX * 1.5, fz - uz * 5 + perpZ * 1.5],
      [fx, fz],
      [fx + ux * 8 - perpX * 6, fz + uz * 8 - perpZ * 6],
      [fx + ux * 7 + perpX * 8, fz + uz * 7 + perpZ * 8],
    ];

    const placeTrailStepping = (ax: number, az: number, bx: number, bz: number, steps: number) => {
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const px = ax + (bx - ax) * t;
        const pz = az + (bz - az) * t;
        const py = getIslandHeightAt(px, pz).height;
        patchSpots.push({ x: px, y: py + 0.03, z: pz, mud: id === 'careiro' });
      }
    };

    placeTrailStepping(trailNodes[0][0], trailNodes[0][1], trailNodes[1][0], trailNodes[1][1], 5);
    placeTrailStepping(trailNodes[1][0], trailNodes[1][1], trailNodes[2][0], trailNodes[2][1], 6);
    placeTrailStepping(trailNodes[2][0], trailNodes[2][1], trailNodes[3][0], trailNodes[3][1], 5);
    placeTrailStepping(trailNodes[3][0], trailNodes[3][1], trailNodes[4][0], trailNodes[4][1], 6);
    placeTrailStepping(trailNodes[3][0], trailNodes[3][1], trailNodes[5][0], trailNodes[5][1], 6);

    // Signaled wooden lantern trail posts on Manaus (tutorial) + subtle posts on other trails
    const postCount = id === 'manaus' ? 6 : 2;
    for (let p = 0; p < postCount; p++) {
      const node = trailNodes[Math.min(trailNodes.length - 1, p)];
      const sx = node[0] + perpX * (p % 2 === 0 ? 2.4 : -2.4);
      const sz = node[1] + perpZ * (p % 2 === 0 ? 2.4 : -2.4);
      const sy = getIslandHeightAt(sx, sz).height;
      postSpots.push({ x: sx, y: sy, z: sz });
    }

    // ── Sunlit Forest Clearing (Clareira) at Forest Center ──
    // Follows the terrain like the creek; a flat disc would cover the water.
    const clearingGeo = buildClearingGeometry(fx, fz, 5.6);
    const clearingDisc = new THREE.Mesh(
      clearingGeo,
      new THREE.MeshStandardMaterial({ color: 0x5c9649, roughness: 0.88 }),
    );
    clearingDisc.name = `clearing_${id}`;
    clearingDisc.position.set(fx, 0, fz);
    scene.add(clearingDisc);
    disposables.push(clearingGeo);

    // Wildflowers around clearing perimeter
    for (let fl = 0; fl < 9; fl++) {
      const a = (fl / 9) * Math.PI * 2;
      const r = 4.2 + seeded(seedIdx++) * 1.4;
      const flx = fx + Math.cos(a) * r;
      const flz = fz + Math.sin(a) * r;
      const fly = getIslandHeightAt(flx, flz).height;
      flowerSpots.push({ x: flx, y: fly + 0.25, z: flz });
    }

    // ── Igarapé (Forest Creek) + Wooden Log Footbridge (Pinguela) ──
    const creekCourse = getCreekCourse(id);
    const { x: creekCenterX, z: creekCenterZ } = creekCourse.center;
    const creekY = getIslandHeightAt(creekCenterX, creekCenterZ).height;
    const creekGeo = buildCreekGeometry(creekCourse);
    const creekMesh = new THREE.Mesh(
      creekGeo,
      biome.hasFloodedVarzea ? varzeaWaterMat : creekMat,
    );
    creekMesh.name = `creek_${id}`;
    creekMesh.position.set(creekCenterX, 0, creekCenterZ);
    scene.add(creekMesh);
    disposables.push(creekGeo);

    // Wooden footbridge crossing the igarapé right along the trail
    const bridge = new THREE.Group();
    bridge.position.set(creekCenterX, creekY + 0.28, creekCenterZ);
    bridge.rotation.y = Math.atan2(ux, uz);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 5.2), woodMat);
    deck.receiveShadow = true;
    deck.castShadow = true;
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 5.2), woodMat);
    railL.position.set(-1.25, 0.48, 0);
    const railR = railL.clone();
    railR.position.x = 1.25;
    bridge.add(deck, railL, railR);
    scene.add(bridge);

    // Flooded várzea shallow pools for Careiro & Parintins
    if (biome.hasFloodedVarzea) {
      const poolOffsets: Array<[number, number, number]> = [
        [perpX * 9 + ux * 4, perpZ * 9 + uz * 4, 4.8],
        [-perpX * 10 - ux * 3, -perpZ * 10 - uz * 3, 5.4],
        [perpX * 4 + ux * 12, perpZ * 4 + uz * 12, 4.4],
      ];
      poolOffsets.forEach(([ox, oz, pr]) => {
        const px = fx + ox;
        const pz = fz + oz;
        const py = getIslandHeightAt(px, pz).height;
        const pool = new THREE.Mesh(new THREE.CircleGeometry(pr, 16), varzeaWaterMat);
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(px, py + 0.09, pz);
        scene.add(pool);
      });
    }

    // ── Giant Samaúmas (Árvores Grandes) + Hanging Cipós (Vines) ──
    const giantCount = id === 'manaus' ? 5 : id === 'careiro' ? 6 : 8;
    for (let g = 0; g < giantCount; g++) {
      const ang = (g / giantCount) * Math.PI * 2 + 0.35;
      const dist = fRadius * (0.58 + seeded(seedIdx++) * 0.28);
      const gx = fx + Math.cos(ang) * dist;
      const gz = fz + Math.sin(ang) * dist;
      // Keep trail entrance and clearing open
      if (Math.hypot(gx - fx, gz - fz) < 7.2) continue;
      if (Math.hypot(gx - m.islandCenter[0], gz - m.islandCenter[1]) < m.islandRadius * 0.72) continue;

      const gy = getIslandHeightAt(gx, gz).height;
      const height = 9.5 + seeded(seedIdx++) * 3.5;
      giantSpots.push({ x: gx, y: gy - 0.2, z: gz, height });

      // Hanging Cipós (vines descending from canopy branches, sway-animated)
      for (let v = 0; v < 3; v++) {
        const va = (v / 3) * Math.PI * 2 + seeded(seedIdx++) * 0.8;
        const vr = 2.4 + seeded(seedIdx++) * 1.7;
        const vineLen = 4.2 + seeded(seedIdx++) * 3.2;
        const vinePivot = new THREE.Group();
        vinePivot.position.set(gx + Math.cos(va) * vr, gy - 0.2 + height - 0.3, gz + Math.sin(va) * vr);
        const vineMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.04, vineLen, 5),
          vineMat,
        );
        vineMesh.position.y = -vineLen * 0.5;
        vinePivot.add(vineMesh);
        vinePivot.userData = { phase: seeded(seedIdx++) * Math.PI * 2 };
        scene.add(vinePivot);
        vines.push(vinePivot);
      }
    }

    // Forest understory fern bushes (instanced below)
    for (let f = 0; f < 14; f++) {
      const a = (f / 14) * Math.PI * 2 + seeded(seedIdx++) * 0.3;
      const r = 6.5 + seeded(seedIdx++) * (fRadius - 8.5);
      const bx = fx + Math.cos(a) * r;
      const bz = fz + Math.sin(a) * r;
      const by = getIslandHeightAt(bx, bz).height;
      fernSpots.push({ x: bx, y: by, z: bz });
    }
  }

  // ── Instanced forest props (one draw call per prop type, world-wide) ──
  {
    const dummy = new THREE.Object3D();
    const addInstanced = <T extends { x: number; y: number; z: number }>(
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      spots: T[],
      place: (spot: T, i: number) => void,
      castShadow = false,
    ) => {
      if (spots.length === 0) return;
      const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      spots.forEach((spot, i) => {
        dummy.position.set(spot.x, spot.y, spot.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        place(spot, i);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      scene.add(mesh);
      disposables.push(geo);
    };

    const patchGeo = new THREE.CylinderGeometry(1.45, 1.65, 0.14, 10);
    addInstanced(patchGeo, dirtMat, patchSpots.filter((s2) => !s2.mud), () => {});
    addInstanced(patchGeo.clone(), mudMat, patchSpots.filter((s2) => s2.mud), () => {});

    const poleGeo = new THREE.CylinderGeometry(0.1, 0.13, 2.3, 6);
    poleGeo.translate(0, 1.15, 0);
    addInstanced(poleGeo, woodMat, postSpots, () => {});
    const armGeo = new THREE.BoxGeometry(0.85, 0.1, 0.1);
    armGeo.translate(0.32, 2.15, 0);
    addInstanced(armGeo, woodMat, postSpots, () => {});
    const bulbGeo = new THREE.OctahedronGeometry(0.2, 0);
    bulbGeo.translate(0.65, 1.92, 0);
    addInstanced(bulbGeo, lanternGlowMat, postSpots, () => {});

    addInstanced(new THREE.OctahedronGeometry(0.22, 0), flowerMat, flowerSpots, () => {});

    // Giant samaúmas: trunk (unit height, scaled), buttress roots, two crowns
    const giantTrunkGeo = new THREE.CylinderGeometry(0.68, 1.45, 1, 8);
    giantTrunkGeo.translate(0, 0.5, 0);
    addInstanced(giantTrunkGeo, giantTrunkMat, giantSpots, (spot) => {
      dummy.scale.set(1, spot.height, 1);
    }, true);
    const rootSpots = giantSpots.flatMap((g) =>
      [0, 1, 2, 3].map((r) => {
        const ra = (r / 4) * Math.PI * 2 + (g.x + g.z) * 0.01;
        return { x: g.x + Math.cos(ra) * 1.15, y: g.y + 0.9, z: g.z + Math.sin(ra) * 1.15, ra };
      }),
    );
    addInstanced(new THREE.BoxGeometry(0.45, 2.4, 2.3), giantTrunkMat, rootSpots, (spot) => {
      dummy.rotation.set(0.32, -spot.ra, 0);
    });
    const crown1Geo = new THREE.DodecahedronGeometry(4.4, 1);
    addInstanced(crown1Geo, giantCrownMat, giantSpots, (spot) => {
      dummy.position.y = spot.y + spot.height + 0.4;
      dummy.scale.set(1.3, 0.65, 1.3);
    }, true);
    const crown2Geo = new THREE.DodecahedronGeometry(3.2, 1);
    addInstanced(crown2Geo, giantCrownTopMat, giantSpots, (spot) => {
      dummy.position.set(spot.x + 1.2, spot.y + spot.height + 2.3, spot.z - 0.8);
      dummy.scale.set(1.2, 0.72, 1.2);
    });

    // Fern blades: 4 per bush
    const bladeSpots = fernSpots.flatMap((f) =>
      [0, 1, 2, 3].map((leaf) => ({ x: f.x, y: f.y + 0.38, z: f.z, leaf })),
    );
    addInstanced(new THREE.ConeGeometry(0.55, 1.5, 4), fernMat, bladeSpots, (spot) => {
      dummy.rotation.set(0, (spot.leaf / 4) * Math.PI * 2, 0.72);
    });
  }

  // ── 2. Build Hidden Forest Treasure Chests (Baús Escondidos) ──
  const chestWoodMat = new THREE.MeshStandardMaterial({ color: 0x7a4822, roughness: 0.7 });
  const chestGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe5a93c,
    emissive: 0x8a5b10,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.75,
  });
  disposables.push(chestWoodMat, chestGoldMat);

  for (const spec of WORLD_FOREST_CHESTS) {
    const [cx, cz] = spec.pos;
    const cy = getIslandHeightAt(cx, cz).height;
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 1.05), chestWoodMat);
    base.position.y = 0.42;
    base.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 1.1), chestGoldMat);
    trim.position.y = 0.78;

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.85, -0.52);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.38, 1.06), chestWoodMat);
    lid.position.set(0, 0.19, 0.52);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.12), chestGoldMat);
    clasp.position.set(0, 0.08, 1.06);
    lidPivot.add(lid, clasp);

    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.48, 22),
      new THREE.MeshBasicMaterial({
        color: 0xffdf7a,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = 0.08;

    g.add(base, trim, lidPivot, glowRing);
    scene.add(g);

    chests.set(spec.id, {
      spec,
      group: g,
      lidPivot,
      glowRing,
      pos: new THREE.Vector3(cx, cy, cz),
      opened: false,
    });
  }

  // ── 3. Spawn Municipality-Scaled Dangerous Wildlife (Jacaré, Sucuri, Jararaca) ──
  const wildlifeSpecs: Array<{
    id: string;
    kind: WildlifeKind;
    municipality: MunicipalityId;
    pos: [number, number];
  }> = [
    // Manaus (Fácil · Tutorial): 1 slow Jacaré near far igarapé bank
    { id: 'wild_manaus_jacare_1', kind: 'jacare', municipality: 'manaus', pos: [9, -24] },

    // Careiro da Várzea (Médio · Várzea Alagada): Jacarés lurking along flooded margins
    { id: 'wild_careiro_jacare_1', kind: 'jacare', municipality: 'careiro', pos: [-205, 148] },
    { id: 'wild_careiro_jacare_2', kind: 'jacare', municipality: 'careiro', pos: [-220, 156] },
    { id: 'wild_careiro_jacare_3', kind: 'jacare', municipality: 'careiro', pos: [-210, 165] },

    // Novo Airão (Difícil · Mata Fechada & Neblina): Sucuris + Jararacas
    { id: 'wild_novo_sucuri_1', kind: 'sucuri', municipality: 'novo_airao', pos: [-177, -199] },
    { id: 'wild_novo_sucuri_2', kind: 'sucuri', municipality: 'novo_airao', pos: [-185, -215] },
    { id: 'wild_novo_jararaca_1', kind: 'jararaca', municipality: 'novo_airao', pos: [-171, -194] },
    { id: 'wild_novo_jararaca_2', kind: 'jararaca', municipality: 'novo_airao', pos: [-188, -205] },

    // Parintins (Muito Difícil · Todos os perigos juntos e mais rápidos)
    { id: 'wild_parintins_jacare_1', kind: 'jacare', municipality: 'parintins', pos: [221, 52] },
    { id: 'wild_parintins_jacare_2', kind: 'jacare', municipality: 'parintins', pos: [235, 68] },
    { id: 'wild_parintins_sucuri_1', kind: 'sucuri', municipality: 'parintins', pos: [228, 60] },
    { id: 'wild_parintins_sucuri_2', kind: 'sucuri', municipality: 'parintins', pos: [238, 52] },
    { id: 'wild_parintins_jararaca_1', kind: 'jararaca', municipality: 'parintins', pos: [217, 59] },
    { id: 'wild_parintins_jararaca_2', kind: 'jararaca', municipality: 'parintins', pos: [231, 46] },
  ];

  const wildlife: WildlifeActorHandle[] = wildlifeSpecs.map((w, idx) => {
    const built =
      w.kind === 'jacare'
        ? buildJacareModel()
        : w.kind === 'sucuri'
          ? buildSucuriModel()
          : buildJararacaModel();
    const wy = getIslandHeightAt(w.pos[0], w.pos[1]).height;
    built.group.position.set(w.pos[0], wy, w.pos[1]);
    scene.add(built.group);

    const biome = MUNICIPALITY_BIOMES[w.municipality];
    const baseSpeed =
      (w.kind === 'jacare' ? 5.6 : w.kind === 'sucuri' ? 4.4 : 3.2) * biome.speedMultiplier;

    return {
      id: w.id,
      kind: w.kind,
      municipality: w.municipality,
      group: built.group,
      bodyParts: built.bodyParts,
      warnRing: built.warnRing,
      homePos: new THREE.Vector3(w.pos[0], wy, w.pos[1]),
      pos: new THREE.Vector3(w.pos[0], wy, w.pos[1]),
      yaw: seeded(idx * 37 + 1) * Math.PI * 2,
      state: 'idle',
      cooldownSec: 0,
      baseSpeed,
      phase: idx * 1.4,
    };
  });

  return {
    chests,
    wildlife,
    vines,
    colliders: keepInteractivePointsClear(giantSpots.map(({ x, z }) => ({ x, z, r: 1.6 }))),
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

function buildJacareModel(): { group: THREE.Group; bodyParts: THREE.Object3D[]; warnRing: THREE.Mesh } {
  const g = new THREE.Group();
  const scaleMat = new THREE.MeshStandardMaterial({ color: 0x2f4729, roughness: 0.78 });
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x1e301a, roughness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xffd24d,
    emissive: 0xffa812,
    emissiveIntensity: 1.5,
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.5, 2.3), scaleMat);
  torso.position.y = 0.34;
  torso.castShadow = true;

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 1.35), scaleMat);
  snout.position.set(0, 0.34, 1.65);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), eyeMat);
  eyeL.position.set(-0.3, 0.56, 1.15);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.3;

  // Armored dorsal ridges
  for (let i = 0; i < 4; i++) {
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 4), ridgeMat);
    ridge.position.set(0, 0.65, -0.75 + i * 0.5);
    g.add(ridge);
  }

  // Splayed legs
  for (const [lx, lz] of [
    [-0.68, 0.65],
    [0.68, 0.65],
    [-0.68, -0.65],
    [0.68, -0.65],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.36), ridgeMat);
    leg.position.set(lx, 0.16, lz);
    g.add(leg);
  }

  // Articulated swinging tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.3, -1.15);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.1, 5), scaleMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.z = -1.0;
  tailPivot.add(tail);

  const warnRing = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 1.95, 24),
    new THREE.MeshBasicMaterial({
      color: 0xff6b35,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  warnRing.rotation.x = -Math.PI / 2;
  warnRing.position.y = 0.08;

  g.add(torso, snout, eyeL, eyeR, tailPivot, warnRing);
  return { group: g, bodyParts: [tailPivot], warnRing };
}

function buildSucuriModel(): { group: THREE.Group; bodyParts: THREE.Object3D[]; warnRing: THREE.Mesh } {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x3b5927, roughness: 0.55 });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0x1b2912, roughness: 0.65 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xffc83b,
    emissive: 0xe68a00,
    emissiveIntensity: 1.4,
  });

  const bodyParts: THREE.Object3D[] = [];
  // Coiled thick segmented anaconda body
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 1.75;
    const r = 0.85 - i * 0.04;
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.36 - i * 0.025, 10, 8), i % 2 === 0 ? skinMat : spotMat);
    seg.position.set(Math.cos(a) * r, 0.34, Math.sin(a) * r);
    seg.castShadow = true;
    g.add(seg);
    bodyParts.push(seg);
  }

  // Raised striking head
  const headPivot = new THREE.Group();
  headPivot.position.set(0.75, 0.72, 0.35);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.85, 6), skinMat);
  head.rotation.x = Math.PI / 2;
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), eyeMat);
  e1.position.set(-0.14, 0.1, 0.18);
  const e2 = e1.clone();
  e2.position.x = 0.14;
  headPivot.add(head, e1, e2);
  g.add(headPivot);
  bodyParts.push(headPivot);

  const warnRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 1.85, 24),
    new THREE.MeshBasicMaterial({
      color: 0xff3b2f,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  warnRing.rotation.x = -Math.PI / 2;
  warnRing.position.y = 0.08;
  g.add(warnRing);

  return { group: g, bodyParts, warnRing };
}

function buildJararacaModel(): { group: THREE.Group; bodyParts: THREE.Object3D[]; warnRing: THREE.Mesh } {
  const g = new THREE.Group();
  const tanMat = new THREE.MeshStandardMaterial({ color: 0x8a6d3b, roughness: 0.72 });
  const diamondMat = new THREE.MeshStandardMaterial({ color: 0x3b2a14, roughness: 0.78 });
  const venomEye = new THREE.MeshStandardMaterial({
    color: 0x9bff45,
    emissive: 0x5cd618,
    emissiveIntensity: 1.5,
  });

  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.17, 8, 18), tanMat);
  coil.rotation.x = Math.PI / 2;
  coil.position.y = 0.18;

  const coilTop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.14, 8, 16), diamondMat);
  coilTop.rotation.x = Math.PI / 2;
  coilTop.position.y = 0.34;

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.62, 0.35);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 4), diamondMat);
  head.rotation.x = Math.PI / 2;
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), venomEye);
  e1.position.set(-0.1, 0.07, 0.1);
  const e2 = e1.clone();
  e2.position.x = 0.1;
  headPivot.add(head, e1, e2);

  const warnRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.48, 22),
    new THREE.MeshBasicMaterial({
      color: 0x8ef238,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  warnRing.rotation.x = -Math.PI / 2;
  warnRing.position.y = 0.08;

  g.add(coil, coilTop, headPivot, warnRing);
  return { group: g, bodyParts: [headPivot], warnRing };
}

export function buildDenisFlashlightBeam(): THREE.Group {
  const g = new THREE.Group();
  const coneGeo = new THREE.ConeGeometry(2.6, 12.5, 16, 1, true);
  coneGeo.translate(0, -6.25, 0);
  coneGeo.rotateX(-Math.PI / 2);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xfff0a8,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(coneGeo, coneMat);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff8d6 }),
  );
  g.add(beam, bulb);
  g.position.set(0.32, 1.32, 0.35);
  g.visible = false;
  return g;
}

export function buildGrappleCoilVfx(): THREE.Group {
  const g = new THREE.Group();
  const coilMat = new THREE.MeshStandardMaterial({
    color: 0x3b5927,
    emissive: 0x243b14,
    emissiveIntensity: 0.6,
    roughness: 0.5,
  });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.15, 8, 18), coilMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.65 + i * 0.36;
    g.add(ring);
  }
  g.visible = false;
  return g;
}

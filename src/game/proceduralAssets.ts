import * as THREE from 'three';
import {
  MUNICIPALITIES,
  PIER_WIDTH,
  WORLD_FOREST_CENTERS,
  WORLD_PIERS,
  WORLD_RIVER_POIS,
} from '../data/worldData';
import type { MunicipalityId } from '../types/game';
import { boxColliders, capsuleColliders, type CircleCollider } from './collisionLogic';
import { MUNICIPALITY_BIOMES } from './survivalLogic';
import { WATER_HEIGHT_GLSL } from './waterSurface';
import { keepInteractivePointsClear } from './worldCollision';

export interface ProceduralTexturePack {
  woodPlanks: THREE.CanvasTexture;
  islandGrass: THREE.CanvasTexture;
  carvedStone: THREE.CanvasTexture;
  thatchRoof: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  const makeTexture = (
    size: number,
    draw: (ctx: CanvasRenderingContext2D, s: number) => void,
    repeatX = 1,
    repeatY = 1,
  ): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    draw(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  const woodPlanks = makeTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#8b5a34';
      ctx.fillRect(0, 0, s, s);
      const planks = 6;
      const h = s / planks;
      for (let i = 0; i < planks; i++) {
        const shade = (i % 2 === 0 ? 12 : -8) + Math.sin(i * 2.1) * 8;
        ctx.fillStyle = `rgb(${138 + shade}, ${90 + shade * 0.7}, ${52 + shade * 0.4})`;
        ctx.fillRect(0, i * h + 1, s, h - 2);
        ctx.strokeStyle = 'rgba(42, 22, 10, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, i * h);
        ctx.lineTo(s, i * h);
        ctx.stroke();
        // subtle wood grain
        ctx.strokeStyle = 'rgba(255, 224, 180, 0.08)';
        for (let g = 0; g < 4; g++) {
          ctx.beginPath();
          ctx.moveTo(0, i * h + 6 + g * 8);
          ctx.bezierCurveTo(s * 0.33, i * h + 3 + g * 8, s * 0.66, i * h + 9 + g * 8, s, i * h + 6 + g * 8);
          ctx.stroke();
        }
      }
    },
    2,
    2,
  );

  const islandGrass = makeTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#36743c';
      ctx.fillRect(0, 0, s, s);
      const hash = (n: number) => {
        const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
        return v - Math.floor(v);
      };
      // Soft organic moss & sunlit turf blotches (tileable via wrapped draws)
      for (let i = 0; i < 420; i++) {
        const x = hash(i * 3 + 1) * s;
        const y = hash(i * 3 + 2) * s;
        const r = 4 + hash(i * 3 + 3) * 14;
        const pick = i % 4;
        ctx.fillStyle =
          pick === 0
            ? 'rgba(72, 138, 66, 0.24)'
            : pick === 1
              ? 'rgba(38, 86, 44, 0.26)'
              : pick === 2
                ? 'rgba(104, 152, 68, 0.16)'
                : 'rgba(54, 108, 56, 0.22)';
        for (const ox of [-s, 0, s]) {
          for (const oy of [-s, 0, s]) {
            if (x + ox + r < 0 || x + ox - r > s || y + oy + r < 0 || y + oy - r > s) continue;
            ctx.beginPath();
            ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      // Fine organic grass blade strokes
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 650; i++) {
        const x = hash(i * 5 + 91) * s;
        const y = hash(i * 5 + 92) * s;
        const len = 3 + hash(i * 5 + 93) * 5;
        const tilt = (hash(i * 5 + 94) - 0.5) * 3;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(116, 168, 76, 0.26)' : 'rgba(28, 68, 34, 0.26)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + tilt, y - len);
        ctx.stroke();
      }
    },
    3,
    3,
  );

  const carvedStone = makeTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#6f7c74';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 120; i++) {
        const x = (i * 71) % s;
        const y = (i * 43) % s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(45, 58, 52, 0.25)' : 'rgba(210, 225, 210, 0.14)';
        ctx.fillRect(x, y, 16, 10);
      }
      // stylized marajoara / amazonian geometric carved band
      ctx.strokeStyle = 'rgba(229, 169, 60, 0.45)';
      ctx.lineWidth = 4;
      for (let y = 32; y < s; y += 64) {
        ctx.beginPath();
        for (let x = 0; x <= s; x += 32) {
          ctx.lineTo(x, y + (x % 64 === 0 ? -10 : 10));
        }
        ctx.stroke();
      }
    },
    2,
    2,
  );

  const thatchRoof = makeTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#b98b4d';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 6) {
        ctx.strokeStyle = y % 12 === 0 ? '#9e7238' : '#cfa362';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s, y + 2);
        ctx.stroke();
      }
    },
    3,
    3,
  );

  return {
    woodPlanks,
    islandGrass,
    carvedStone,
    thatchRoof,
    dispose: () => {
      woodPlanks.dispose();
      islandGrass.dispose();
      carvedStone.dispose();
      thatchRoof.dispose();
    },
  };
}

export function getIslandHeightAt(x: number, z: number): {
  height: number;
  municipality: MunicipalityId | null;
} {
  let bestHeight = 0;
  let bestMunicipality: MunicipalityId | null = null;

  for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
    const m = MUNICIPALITIES[id];
    const biome = MUNICIPALITY_BIOMES[id];

    // Port island disc
    const dx = x - m.islandCenter[0];
    const dz = z - m.islandCenter[1];
    const dist = Math.hypot(dx, dz);
    if (dist < m.islandRadius + 1.5) {
      const t = Math.max(0, 1 - dist / (m.islandRadius + 1.2));
      const smooth = t * t * (3 - 2 * t);
      const undulation = Math.sin(dx * 0.14) * Math.cos(dz * 0.14) * 0.35;
      const h = Math.max(0.22, 0.25 + smooth * 2.15 + undulation * smooth);
      if (h > bestHeight) {
        bestHeight = h;
        bestMunicipality = id;
      }
    }

    // Attached walkable rainforest hinterland lobe
    const forestCenter = WORLD_FOREST_CENTERS[id];
    const fdx = x - forestCenter[0];
    const fdz = z - forestCenter[1];
    const fdist = Math.hypot(fdx, fdz);
    if (fdist < biome.forestRadius + 1.5) {
      const t = Math.max(0, 1 - fdist / (biome.forestRadius + 1.2));
      const smooth = t * t * (3 - 2 * t);
      const undulation = Math.sin(fdx * 0.11) * Math.cos(fdz * 0.11) * 0.42;
      const h = Math.max(0.25, 0.28 + smooth * 1.95 + undulation * smooth);
      if (h > bestHeight) {
        bestHeight = h;
        bestMunicipality = id;
      }
    }
  }

  // Decorative river POI islets (comunidades/furos/pesqueiros entre os portos)
  for (const poi of WORLD_RIVER_POIS) {
    const dx = x - poi.pos[0];
    const dz = z - poi.pos[1];
    const dist = Math.hypot(dx, dz);
    if (dist < poi.radius + 1.5) {
      const t = Math.max(0, 1 - dist / (poi.radius + 1.2));
      const smooth = t * t * (3 - 2 * t);
      const h = Math.max(0.2, 0.22 + smooth * 1.35);
      if (h > bestHeight) bestHeight = h;
    }
  }

  return { height: bestHeight, municipality: bestMunicipality };
}

export function createDualRiverWater(isSoftwareGl: boolean): {
  mesh: THREE.Mesh;
  uniforms: { uTime: { value: number }; uSunDir: { value: THREE.Vector3 }; uSunColor: { value: THREE.Color } };
} {
  const geo = new THREE.PlaneGeometry(1150, 1150, isSoftwareGl ? 38 : 96, isSoftwareGl ? 38 : 96);
  geo.rotateX(-Math.PI / 2);

  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(-0.68, 0.28, -0.52).normalize() },
    uSunColor: { value: new THREE.Color(0xffcc7a) },
  };

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.38,
    metalness: 0.06,
    envMapIntensity: 0.14,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uSunDir = uniforms.uSunDir;
    shader.uniforms.uSunColor = uniforms.uSunColor;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        varying vec3 vWorldPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        transformed.y += ${WATER_HEIGHT_GLSL};
        vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec3 vWorldPos;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Geographic river color blend across Amazonas basin:
        // Rio Negro (deep dark amber-emerald), Rio Solimões (warm golden-ochre), Rio Amazonas (tropical teal)
        float boundaryWave = sin(vWorldPos.x * 0.068 + uTime * 0.55) * 6.5 + cos(vWorldPos.z * 0.058 - uTime * 0.35) * 4.0;
        float solimoesMask = smoothstep(20.0, 58.0, vWorldPos.z - vWorldPos.x * 0.35 + boundaryWave);
        float amazonasMask = smoothstep(30.0, 115.0, vWorldPos.x);

        vec3 rioNegro = vec3(0.03, 0.16, 0.22);
        vec3 rioSolimoes = vec3(0.58, 0.36, 0.13);
        vec3 rioAmazonas = vec3(0.05, 0.36, 0.42);

        vec3 waterCol = mix(rioNegro, rioSolimoes, solimoesMask);
        waterCol = mix(waterCol, rioAmazonas, amazonasMask * 0.8);

        // Organic non-grid directional wave bands (rotated domains eliminate polka-dot artifacts)
        vec2 p = vWorldPos.xz;
        float waveA = sin(dot(p, vec2(0.24, 0.11)) - uTime * 1.65);
        float waveB = sin(dot(p, vec2(-0.15, 0.27)) + uTime * 1.25);
        float waveC = sin(dot(p, vec2(0.36, -0.22)) - uTime * 2.1);
        float waveCrest = (waveA * 0.45 + waveB * 0.35 + waveC * 0.2) * 0.5 + 0.5;

        // Encontro das Águas swirling current seam
        float seam = 1.0 - abs(solimoesMask * 2.0 - 1.0);
        float swirl = sin(dot(p, vec2(0.19, 0.14)) + uTime * 1.9 + waveA * 1.6) * 0.5 + 0.5;
        waterCol += vec3(0.24, 0.19, 0.10) * seam * (0.3 + swirl * 0.44);

        // Subtle sunlit crest highlight & flowing river streaks
        float crestHighlight = smoothstep(0.66, 0.96, waveCrest);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, vec3(0.0, 1.0, 0.0)), 0.0), 3.6);
        vec3 reflDir = reflect(-viewDir, normalize(vec3((waveA - waveB) * 0.09, 1.0, (waveB + waveC) * 0.09)));
        float sunGlint = pow(max(dot(reflDir, normalize(uSunDir)), 0.0), 20.0);

        waterCol += vec3(0.05, 0.16, 0.18) * crestHighlight * 0.42;
        vec3 horizonSheen = mix(vec3(0.08, 0.28, 0.34), uSunColor * 0.85, 0.38);
        waterCol = mix(waterCol, horizonSheen, clamp(fresnel * 0.26, 0.0, 0.28));
        waterCol += uSunColor * sunGlint * 0.85;

        diffuseColor.rgb = waterCol;`,
      );
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.position.y = 0;
  return { mesh, uniforms };
}

export interface DenisRig {
  group: THREE.Group;
  upperBody: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  rightHandAnchor: THREE.Group;
  trophyAnchor: THREE.Group;
}

export function buildDenisModel(): DenisRig {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b58a, roughness: 0.65 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0x2a7b58, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3b4958, roughness: 0.8 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x7c4824, roughness: 0.55 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xd9a85b, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe5a93c, roughness: 0.28, metalness: 0.75 });

  // Legs (pivoted at hip)
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.82, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.68, 10), pantsMat);
    leg.position.y = -0.34;
    leg.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.3), leatherMat);
    boot.position.set(0, -0.72, 0.04);
    boot.castShadow = true;
    pivot.add(leg, boot);
    return pivot;
  };
  const leftLeg = makeLeg(-0.17);
  const rightLeg = makeLeg(0.17);

  // Upper body group pivoted at waist (y = 0.84) for realistic leaning back during fishing fights!
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.84, 0);

  // Torso + belt (local Y offset = worldY - 0.84)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.78, 12), tunicMat);
  torso.position.y = 0.38;
  torso.castShadow = true;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.325, 0.1, 12), leatherMat);
  belt.position.y = 0.08;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), goldMat);
  buckle.position.set(0, 0.08, 0.31);

  // Explorer backpack + rolled Atlas tube
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.24), leatherMat);
  pack.position.set(0, 0.42, -0.32);
  pack.castShadow = true;
  const atlasRoll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.56, 10),
    new THREE.MeshStandardMaterial({ color: 0xf2e3c0, roughness: 0.85 }),
  );
  atlasRoll.rotation.z = Math.PI / 2;
  atlasRoll.position.set(0, 0.72, -0.34);

  // Arms
  const makeArm = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.66, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.52, 8), tunicMat);
    sleeve.position.y = -0.26;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), skinMat);
    hand.position.y = -0.55;
    pivot.add(sleeve, hand);
    return pivot;
  };
  const leftArm = makeArm(-0.37);
  const rightArm = makeArm(0.37);

  // Hand anchor for holding the 3D fishing rod
  const rightHandAnchor = new THREE.Group();
  rightHandAnchor.position.set(0, -0.55, 0.06);
  rightArm.add(rightHandAnchor);

  // Trophy anchor centered in front of chest/raised hands for displaying caught 3D fish
  const trophyAnchor = new THREE.Group();
  trophyAnchor.position.set(0, 0.52, 0.76);
  upperBody.add(trophyAnchor);

  // Head + explorer hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), skinMat);
  head.position.y = 1.0;
  head.castShadow = true;
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1b1917, roughness: 0.2 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
  leftEye.position.set(-0.09, 1.02, 0.23);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.09;

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.06, 16), hatMat);
  hatBrim.position.y = 1.2;
  hatBrim.castShadow = true;
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.28, 0.24, 14), hatMat);
  hatCrown.position.y = 1.34;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.06, 14), goldMat);
  hatBand.position.y = 1.25;

  upperBody.add(
    torso,
    belt,
    buckle,
    pack,
    atlasRoll,
    leftArm,
    rightArm,
    head,
    leftEye,
    rightEye,
    hatBrim,
    hatCrown,
    hatBand,
  );

  // Soft contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 16),
    new THREE.MeshBasicMaterial({ color: 0x091612, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;

  group.add(shadowDisc, leftLeg, rightLeg, upperBody);

  return { group, upperBody, leftLeg, rightLeg, leftArm, rightArm, rightHandAnchor, trophyAnchor };
}

export interface BoatRig {
  group: THREE.Group;
  propeller: THREE.Object3D;
  cargoCrates: THREE.Object3D[];
  seatAnchor: THREE.Vector3;
  turboFlame: THREE.Mesh;
  armorTrim: THREE.Mesh;
  sonarDish: THREE.Mesh;
}

export function buildAmazonBoatModel(textures: ProceduralTexturePack): BoatRig {
  const group = new THREE.Group();
  // Heading first, so that pitch and roll stay on the hull's own axes.
  group.rotation.order = 'YXZ';

  const hullMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlanks,
    color: 0xd9a26a,
    roughness: 0.65,
    metalness: 0.05,
  });
  const trimTeal = new THREE.MeshStandardMaterial({ color: 0x1f8a80, roughness: 0.42, metalness: 0.1 });
  const trimGold = new THREE.MeshStandardMaterial({ color: 0xe5a93c, roughness: 0.3, metalness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.thatchRoof,
    color: 0xe5c487,
    roughness: 0.85,
  });

  // Curved regional boat hull using ExtrudeGeometry
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 3.1);
  hullShape.quadraticCurveTo(1.5, 1.5, 1.35, -2.5);
  hullShape.lineTo(-1.35, -2.5);
  hullShape.quadraticCurveTo(-1.5, 1.5, 0, 3.1);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.95,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 2,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 0.72;
  hull.castShadow = true;
  hull.receiveShadow = true;

  // Painted turquoise gunwale rim
  const railLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 4.4), trimTeal);
  railLeft.position.set(-1.26, 0.92, -0.2);
  const railRight = railLeft.clone();
  railRight.position.x = 1.26;
  const prowCap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 6), trimTeal);
  prowCap.rotation.x = Math.PI / 2;
  prowCap.position.set(0, 0.95, 2.75);

  // Bronze reinforced armor bumper (visible when hull upgraded)
  const armorTrim = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.1, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0xe5a93c, roughness: 0.28, metalness: 0.82 }),
  );
  armorTrim.rotation.x = Math.PI / 2;
  armorTrim.scale.set(0.95, 1.8, 1);
  armorTrim.position.set(0, 0.65, 0.15);
  armorTrim.visible = false;

  // Deck floor (offset cleanly to avoid z-fighting)
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.12, 4.5),
    new THREE.MeshStandardMaterial({ map: textures.woodPlanks, color: 0xba844f, roughness: 0.78 }),
  );
  deck.position.set(0, 0.79, -0.25);
  deck.receiveShadow = true;

  // 4 Canopy posts + tropical curved roof
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.75 });
  const posts: Array<[number, number]> = [
    [-1.12, 0.95],
    [1.12, 0.95],
    [-1.12, -1.75],
    [1.12, -1.75],
  ];
  for (const [px, pz] of posts) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.95, 8), postMat);
    post.position.set(px, 1.75, pz);
    post.castShadow = true;
    group.add(post);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 3.15), roofMat);
  roof.position.set(0, 2.74, -0.4);
  roof.castShadow = true;
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.08, 3.22), trimTeal);
  roofTrim.position.set(0, 2.66, -0.4);

  // Sonic pulse dish mounted on canopy roof
  const sonarDish = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 0.36, 12, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x38e2d3,
      emissive: 0x1ba398,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.6,
      side: THREE.DoubleSide,
    }),
  );
  sonarDish.rotation.x = -Math.PI / 2;
  sonarDish.position.set(0, 3.05, 0.5);

  // Helm pedestal + wooden wheel
  const helmBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.45), postMat);
  helmBase.position.set(0, 1.24, 1.15);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 16), trimGold);
  wheel.position.set(0, 1.56, 0.92);

  // Glowing bow lantern
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.65, 8), trimGold);
  lanternPost.position.set(0, 1.28, 2.45);
  const lanternBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xffdf7a,
      emissive: 0xffb833,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  lanternBulb.position.set(0, 1.62, 2.45);

  // Stern motor, propeller & glowing turbo boost jet cone
  const motor = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.55, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x384947, roughness: 0.4, metalness: 0.6 }),
  );
  motor.position.set(0, 0.9, -2.55);
  const propeller = new THREE.Group();
  propeller.position.set(0, 0.25, -2.85);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.06), trimGold);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.06), trimGold);
  propeller.add(blade1, blade2);

  const turboFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 2.4, 10),
    new THREE.MeshBasicMaterial({
      color: 0x5ff5e6,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  turboFlame.rotation.x = -Math.PI / 2;
  turboFlame.position.set(0, 0.65, -3.7);
  turboFlame.visible = false;

  // Cargo crates visually reflecting expedition load
  const cargoCrates: THREE.Object3D[] = [];
  const cratePositions: Array<[number, number, number]> = [
    [-0.65, 1.08, -1.05],
    [0.65, 1.08, -1.05],
    [0.0, 1.08, -1.55],
    [-0.62, 1.08, -0.35],
    [0.62, 1.08, -0.35],
  ];
  const crateColors = [0xc98945, 0x2d8d78, 0xd45b3e, 0x9b6633, 0xe5a93c];
  cratePositions.forEach(([cx, cy, cz], i) => {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.44, 0.5),
      new THREE.MeshStandardMaterial({ color: crateColors[i % crateColors.length], roughness: 0.72 }),
    );
    crate.position.set(cx, cy, cz);
    crate.castShadow = true;
    crate.visible = i === 0;
    group.add(crate);
    cargoCrates.push(crate);
  });

  group.add(
    hull,
    railLeft,
    railRight,
    prowCap,
    armorTrim,
    deck,
    roof,
    roofTrim,
    sonarDish,
    helmBase,
    wheel,
    lanternPost,
    lanternBulb,
    motor,
    propeller,
    turboFlame,
  );

  return {
    group,
    propeller,
    cargoCrates,
    seatAnchor: new THREE.Vector3(0, 0.85, 0.45),
    turboFlame,
    armorTrim,
    sonarDish,
  };
}

export function buildNpcModel(shirtHex: number, hatHex: number): THREE.Group {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xc98e62, roughness: 0.68 });
  const cloth = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.78 });
  const accent = new THREE.MeshStandardMaterial({ color: hatHex, roughness: 0.65 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.18, 12), cloth);
  base.position.y = 0.6;
  base.castShadow = true;

  const shawl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.25, 12), accent);
  shawl.position.y = 1.15;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 12), skin);
  head.position.y = 1.5;
  head.castShadow = true;

  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.14, 14), accent);
  hat.position.y = 1.72;

  const markerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.82, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe5a93c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  markerRing.rotation.x = -Math.PI / 2;
  markerRing.position.y = 0.05;

  g.add(base, shawl, head, hat, markerRing);
  return g;
}

export function buildAtlasPagePickup(): THREE.Group {
  const g = new THREE.Group();
  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.8, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0xf7ecd0,
      emissive: 0xe5a93c,
      emissiveIntensity: 0.45,
      roughness: 0.5,
    }),
  );
  paper.castShadow = true;
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.09, 12),
    new THREE.MeshStandardMaterial({
      color: 0x26c6b8,
      emissive: 0x26c6b8,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    }),
  );
  seal.rotation.x = Math.PI / 2;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.04, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0xe5a93c,
      emissive: 0xe5a93c,
      emissiveIntensity: 0.6,
      roughness: 0.3,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.5;
  g.add(paper, seal, ring);
  return g;
}

export function buildWoodenPier(
  textures: ProceduralTexturePack,
  length = 8.5,
  accentHex = 0xe5a93c,
): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: textures.woodPlanks, roughness: 0.82 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x56351c, roughness: 0.88 });
  const glow = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(PIER_WIDTH, 0.26, length), wood);
  deck.position.set(0, 0.85, 0);
  deck.receiveShadow = true;
  deck.castShadow = true;
  g.add(deck);

  for (let z = -length * 0.42; z <= length * 0.44; z += length * 0.42) {
    for (const x of [-1.85, 1.85]) {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.2, 8), darkWood);
      pile.position.set(x, 0.2, z);
      pile.castShadow = true;
      g.add(pile);
    }
  }

  // Mooring beacon lanterns at pier tip
  for (const x of [-1.85, 1.85]) {
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glow);
    lamp.position.set(x, 1.55, length * 0.42);
    g.add(lamp);
  }
  return g;
}

/** Pier of a municipality, placed relative to its island center. */
function buildMunicipalityPier(
  id: MunicipalityId,
  textures: ProceduralTexturePack,
  accentHex: number,
): THREE.Group {
  const { center, yaw, length } = WORLD_PIERS[id];
  const [ix, iz] = MUNICIPALITIES[id].islandCenter;
  const pier = buildWoodenPier(textures, length, accentHex);
  pier.position.set(center[0] - ix, 0, center[1] - iz);
  pier.rotation.y = yaw;
  return pier;
}

export function buildIslandMesh(
  id: MunicipalityId,
  textures: ProceduralTexturePack,
): THREE.Group {
  const m = MUNICIPALITIES[id];
  const group = new THREE.Group();
  group.position.set(m.islandCenter[0], 0, m.islandCenter[1]);

  const radius = m.islandRadius;
  const geo = new THREE.CylinderGeometry(radius * 0.88, radius * 1.18, 2.6, 36, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    if (vy > 0.5) {
      const dist = Math.hypot(vx, vz);
      const t = Math.max(0, 1 - dist / (radius + 1));
      const smooth = t * t * (3 - 2 * t);
      const bump = Math.sin(vx * 0.14) * Math.cos(vz * 0.14) * 0.35;
      pos.setY(i, 0.25 + smooth * 2.15 + bump * smooth);
    }
  }
  geo.computeVertexNormals();

  const sandEdge = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.03, radius * 1.24, 0.9, 32),
    new THREE.MeshStandardMaterial({ color: 0xd6ba85, roughness: 0.92 }),
  );
  sandEdge.position.y = -0.08;
  sandEdge.receiveShadow = true;

  const turfColor =
    id === 'careiro'
      ? 0x5d9d4e
      : id === 'novo_airao'
        ? 0x357d52
        : id === 'parintins'
          ? 0x4ca658
          : 0x49964e;
  const islandMesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      map: textures.islandGrass,
      color: turfColor,
      roughness: 0.88,
    }),
  );
  islandMesh.position.y = 0;
  islandMesh.receiveShadow = true;

  group.add(sandEdge, islandMesh);
  return group;
}

export interface MonumentHandles {
  cobraRings: THREE.Mesh[];
  curupiraFlame: THREE.Mesh;
  iaraCrystals: THREE.Mesh[];
  waterfallRibbons: THREE.Mesh[];
  heartMonument: THREE.Group;
  dolphins: THREE.Group[];
  /** Footprints of the landmarks that block walking, in world coordinates. */
  colliders: CircleCollider[];
}

export function buildMunicipalityLandmarks(
  scene: THREE.Scene,
  textures: ProceduralTexturePack,
): MonumentHandles {
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.carvedStone,
    roughness: 0.78,
  });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlanks, roughness: 0.76 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.thatchRoof,
    color: 0xd48e48,
    roughness: 0.84,
  });

  const colliders: CircleCollider[] = [];

  // ── 1. MANAUS: Professor Samuel's Palafita Atelier + Feira Flutuante + Teatro Dome Homage
  const manaus = new THREE.Group();
  manaus.position.set(MUNICIPALITIES.manaus.islandCenter[0], 0, MUNICIPALITIES.manaus.islandCenter[1]);
  const houseH = getIslandHeightAt(0, -6).height;

  const palafita = new THREE.Group();
  palafita.position.set(0, houseH, -6);
  for (const [sx, sz] of [
    [-3.2, -2.4],
    [3.2, -2.4],
    [-3.2, 2.4],
    [3.2, 2.4],
  ]) {
    const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.8, 8), woodMat);
    stilt.position.set(sx, 0.7, sz);
    stilt.castShadow = true;
    palafita.add(stilt);
  }
  const porch = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.28, 6.2), woodMat);
  porch.position.y = 1.65;
  porch.receiveShadow = true;
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 3.1, 4.6),
    new THREE.MeshStandardMaterial({ color: 0xf0e1c6, roughness: 0.8 }),
  );
  walls.position.y = 3.3;
  walls.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.5, 2.6, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 6.1;
  roof.castShadow = true;
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 2.2, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x1f8a80, roughness: 0.6 }),
  );
  door.position.set(0, 2.8, 2.34);
  palafita.add(porch, walls, roof, door);

  // Market stall for Dona Raimunda
  const stallH = getIslandHeightAt(6, 7).height;
  const stall = new THREE.Group();
  stall.position.set(6, stallH, 7);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.4), woodMat);
  counter.position.y = 0.55;
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.2, 2.2),
    new THREE.MeshStandardMaterial({ color: 0xd45b3e, roughness: 0.7 }),
  );
  awning.position.set(0, 2.55, 0);
  awning.rotation.x = 0.14;
  for (const sx of [-1.5, 1.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8), woodMat);
    p.position.set(sx, 1.25, -0.5);
    stall.add(p);
  }
  stall.add(counter, awning);

  // Iconic Teatro Amazonas golden-mosaic dome landmark on Manaus crest
  const domeBaseH = getIslandHeightAt(-9, -11).height;
  const teatroHomage = new THREE.Group();
  teatroHomage.position.set(-9, domeBaseH, -11);
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.6, 3.2, 16),
    new THREE.MeshStandardMaterial({ color: 0xe8b5a2, roughness: 0.65 }),
  );
  drum.position.y = 1.6;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xe5a93c, roughness: 0.3, metalness: 0.65 }),
  );
  dome.position.y = 3.2;
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(0.35, 1.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x2a7b58, roughness: 0.35, metalness: 0.4 }),
  );
  spire.position.y = 6.0;
  teatroHomage.add(drum, dome, spire);

  // Manaus Pier
  const manausPier = buildMunicipalityPier('manaus', textures, 0xe5a93c);
  manaus.add(palafita, stall, teatroHomage, manausPier);
  scene.add(manaus);
  // Manaus is centered on the origin, so local and world coordinates match.
  colliders.push(
    ...boxColliders(0, -6, 3.8, 3.1), // palafita porch
    ...boxColliders(6, 7, 1.6, 0.7), // stall counter
    { x: -9, z: -11, r: 2.6 }, // theater drum
  );

  // ── 2. CAREIRO DA VÁRZEA: Encontro das Águas & Cobra Grande (Boiúna)
  const careiro = new THREE.Group();
  const cCenter = MUNICIPALITIES.careiro.islandCenter;
  careiro.position.set(cCenter[0], 0, cCenter[1]);
  const careiroPier = buildMunicipalityPier('careiro', textures, 0x26c6b8);
  careiro.add(careiroPier);
  colliders.push(
    { x: cCenter[0] - 9, z: cCenter[1] + 4, r: 1.1 }, // tail end of the stone arch
    { x: cCenter[0] + 9, z: cCenter[1] + 2.1, r: 1.4 }, // serpent head
  );

  // Sinuous Cobra Grande stone arch + 3 glowing rings
  const cobraCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-9, 1.5, 4),
    new THREE.Vector3(-5, 6.2, -1),
    new THREE.Vector3(0, 8.2, -5),
    new THREE.Vector3(6, 5.4, -3),
    new THREE.Vector3(9, 1.6, 2),
  ]);
  const cobraBody = new THREE.Mesh(new THREE.TubeGeometry(cobraCurve, 32, 0.95, 10, false), stoneMat);
  cobraBody.castShadow = true;
  careiro.add(cobraBody);

  // Serpent head with glowing turquoise eyes
  const serpentHead = new THREE.Group();
  serpentHead.position.set(9, 2.4, 2.2);
  serpentHead.rotation.y = -0.6;
  const headMesh = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.8, 6), stoneMat);
  headMesh.rotation.x = Math.PI / 2;
  const eyeGlow = new THREE.MeshStandardMaterial({
    color: 0x26c6b8,
    emissive: 0x26c6b8,
    emissiveIntensity: 1.6,
  });
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), eyeGlow);
  e1.position.set(-0.48, 0.35, 0.4);
  const e2 = e1.clone();
  e2.position.x = 0.48;
  serpentHead.add(headMesh, e1, e2);
  careiro.add(serpentHead);

  const cobraRings: THREE.Mesh[] = [];
  const ringT = [0.22, 0.5, 0.78];
  ringT.forEach((t) => {
    const pt = cobraCurve.getPoint(t);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.22, 10, 24),
      new THREE.MeshStandardMaterial({
        color: 0x3f6e6b,
        emissive: 0x164a47,
        emissiveIntensity: 0.4,
        roughness: 0.32,
        metalness: 0.55,
      }),
    );
    ring.position.copy(pt);
    ring.lookAt(cobraCurve.getPoint(Math.min(1, t + 0.05)));
    careiro.add(ring);
    cobraRings.push(ring);
  });

  // Hydrographic buoys floating near the Encontro das Águas
  for (const [bx, bz, col] of [
    [-42, 34, 0x26c6b8],
    [-34, 42, 0xe5a93c],
  ]) {
    const buoy = new THREE.Group();
    buoy.position.set(bx, 0.35, bz);
    const floatBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.95, 0.65, 12),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }),
    );
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }),
    );
    mast.position.y = 1.0;
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 8),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.4 }),
    );
    beacon.position.y = 1.95;
    buoy.add(floatBase, mast, beacon);
    scene.add(buoy);
  }
  scene.add(careiro);

  // ── 3. NOVO AIRÃO: Anavilhanas Igapó, Curupira Altar & Pink Dolphins
  const novoAirao = new THREE.Group();
  const nCenter = MUNICIPALITIES.novo_airao.islandCenter;
  novoAirao.position.set(nCenter[0], 0, nCenter[1]);
  const novoPier = buildMunicipalityPier('novo_airao', textures, 0x4fa85d);
  novoAirao.add(novoPier);
  // Only the totem blocks: the low dais around it stays walkable.
  colliders.push({ x: nCenter[0] - 2, z: nCenter[1] - 3, r: 1.15 });

  // Curupira Totem Shrine
  const curupiraAltar = new THREE.Group();
  const cAltarH = getIslandHeightAt(nCenter[0] - 2, nCenter[1] - 3).height;
  curupiraAltar.position.set(-2, cAltarH, -3);
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, 0.6, 12), stoneMat);
  dais.position.y = 0.3;
  const totem = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 4.8, 8), woodMat);
  totem.position.y = 2.8;
  totem.castShadow = true;
  const curupiraFlame = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 2.3, 7),
    new THREE.MeshStandardMaterial({
      color: 0xe86a33,
      emissive: 0xd44b1f,
      emissiveIntensity: 1.0,
      roughness: 0.3,
    }),
  );
  curupiraFlame.position.y = 6.1;
  curupiraAltar.add(dais, totem, curupiraFlame);
  novoAirao.add(curupiraAltar);

  // Wooden Igapó walkway
  const walkway = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 12), woodMat);
  walkway.position.set(7, 1.5, 6);
  walkway.rotation.y = 0.78;
  novoAirao.add(walkway);
  scene.add(novoAirao);

  // Animated Pink River Dolphins (Botos-Cor-de-Rosa) near Novo Airão
  const dolphins: THREE.Group[] = [];
  const botoMat = new THREE.MeshStandardMaterial({ color: 0xf29cb8, roughness: 0.32, metalness: 0.08 });
  for (let i = 0; i < 3; i++) {
    const boto = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.35, 6, 12), botoMat);
    body.rotation.x = Math.PI / 2;
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 8), botoMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.z = 1.05;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.42), botoMat);
    tail.position.z = -1.0;
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 5), botoMat);
    fin.position.set(0, 0.34, -0.1);
    boto.add(body, snout, tail, fin);
    boto.userData = { angle: (i * Math.PI * 2) / 3, radius: 26 + i * 3.5 };
    scene.add(boto);
    dolphins.push(boto);
  }

  // ── 4. PARINTINS: Festive Pier, Iara Waterfall & Coração da Amazônia
  const parintins = new THREE.Group();
  const pCenter = MUNICIPALITIES.parintins.islandCenter;
  parintins.position.set(pCenter[0], 0, pCenter[1]);
  const parintinsPier = buildMunicipalityPier('parintins', textures, 0xd45b3e);
  parintins.add(parintinsPier);
  colliders.push(
    { x: pCenter[0] + 6, z: pCenter[1] - 5, r: 6.8 }, // waterfall cliff
    { x: pCenter[0] + 1, z: pCenter[1] + 9, r: 1.8 }, // heart samaúma trunk
  );

  // Festive folkloric blue & red Boi-Bumbá banner arches at Parintins pier entrance
  const archGroup = new THREE.Group();
  archGroup.position.set(-14, getIslandHeightAt(pCenter[0] - 14, pCenter[1] - 2).height, -2);
  archGroup.rotation.y = 1.45;
  const pLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 4.8, 8), woodMat);
  pLeft.position.set(-2.6, 2.4, 0);
  const pRight = pLeft.clone();
  pRight.position.x = 2.6;
  archGroup.add(pLeft, pRight);
  for (let i = 0; i < 7; i++) {
    const pennant = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.72, 3),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0x2268b8 : 0xd44034,
        roughness: 0.55,
      }),
    );
    pennant.rotation.x = Math.PI;
    pennant.position.set(-2.1 + i * 0.7, 4.35 - Math.abs(i - 3) * 0.12, 0);
    archGroup.add(pennant);
  }
  parintins.add(archGroup);

  // Terraced Waterfall Cliff of Iara
  const cliffH = getIslandHeightAt(pCenter[0] + 6, pCenter[1] - 5).height;
  const cliff = new THREE.Group();
  cliff.position.set(6, cliffH, -5);
  const rock1 = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7.2, 7.5, 10), stoneMat);
  rock1.position.y = 3.5;
  rock1.castShadow = true;
  const rock2 = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 5.2, 4.2, 9), stoneMat);
  rock2.position.set(1.2, 8.2, -1);
  cliff.add(rock1, rock2);

  const waterfallRibbons: THREE.Mesh[] = [];
  const waterRibbonMat = new THREE.MeshStandardMaterial({
    color: 0x5be7dc,
    emissive: 0x1a9d96,
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.85,
    roughness: 0.15,
  });
  for (const wx of [-1.8, 0, 1.8]) {
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 8.2), waterRibbonMat);
    ribbon.position.set(wx - 2.6, 4.2, 4.3);
    ribbon.rotation.y = -0.6;
    cliff.add(ribbon);
    waterfallRibbons.push(ribbon);
  }
  parintins.add(cliff);

  // Iara's 3 Harmonic Crystal Pillars
  const iaraCrystals: THREE.Mesh[] = [];
  const crystalPositions: Array<[number, number]> = [
    [-3, -5],
    [0, -1],
    [-2, 4],
  ];
  crystalPositions.forEach(([cx, cz], idx) => {
    const h = getIslandHeightAt(pCenter[0] + cx, pCenter[1] + cz).height;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 1.2, 8), stoneMat);
    ped.position.set(cx, h + 0.6, cz);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 0),
      new THREE.MeshStandardMaterial({
        color: idx === 0 ? 0x26c6b8 : idx === 1 ? 0xe5a93c : 0x62e39a,
        emissive: idx === 0 ? 0x188f84 : idx === 1 ? 0xa36e18 : 0x298752,
        emissiveIntensity: 0.7,
        roughness: 0.18,
        metalness: 0.35,
      }),
    );
    crystal.scale.set(0.8, 1.9, 0.8);
    crystal.position.set(cx, h + 2.5, cz);
    parintins.add(ped, crystal);
    iaraCrystals.push(crystal);
    colliders.push({ x: pCenter[0] + cx, z: pCenter[1] + cz, r: 1.1 });
  });

  // Coração da Amazônia — Monumental Crystal Samaúma (blooms when awakened!)
  const heartMonument = new THREE.Group();
  const hPosH = getIslandHeightAt(pCenter[0] + 1, pCenter[1] + 9).height;
  heartMonument.position.set(1, hPosH, 9);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 2.4, 7.5, 10),
    new THREE.MeshStandardMaterial({ color: 0x6e4a2b, roughness: 0.78 }),
  );
  trunk.position.y = 3.7;
  trunk.castShadow = true;
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x3ab575,
    emissive: 0x1a7547,
    emissiveIntensity: 0.35,
    roughness: 0.45,
  });
  const canopyMain = new THREE.Mesh(new THREE.DodecahedronGeometry(4.4, 1), canopyMat);
  canopyMain.scale.set(1.3, 0.65, 1.3);
  canopyMain.position.y = 8.2;
  const heartCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.5, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffdf7a,
      emissive: 0xe5a93c,
      emissiveIntensity: 1.8,
      roughness: 0.15,
      metalness: 0.7,
    }),
  );
  heartCore.position.y = 5.4;
  heartCore.name = 'heartCore';
  heartMonument.add(trunk, canopyMain, heartCore);
  heartMonument.scale.setScalar(0.75);
  parintins.add(heartMonument);

  scene.add(parintins);

  return {
    cobraRings,
    curupiraFlame,
    iaraCrystals,
    waterfallRibbons,
    heartMonument,
    dolphins,
    colliders: keepInteractivePointsClear(colliders),
  };
}

export function buildRainforestInstances(scene: THREE.Scene): {
  colliders: CircleCollider[];
  /** Footprints of the hills at the edge of the map, which stop boats. */
  riverbanks: CircleCollider[];
  dispose: () => void;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const colliders: CircleCollider[] = [];
  const riverbanks: CircleCollider[] = [];

  // Stylized Amazonian canopy trees (trunk + layered crown instanced)
  const treeCoords: Array<{ x: number; y: number; z: number; scale: number; tint: number }> = [];
  const seeded = (n: number) => {
    const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return s - Math.floor(s);
  };

  let idx = 1;
  for (const id of Object.keys(MUNICIPALITIES) as MunicipalityId[]) {
    const m = MUNICIPALITIES[id];
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + seeded(idx++) * 0.25;
      const r = m.islandRadius * (0.64 + seeded(idx++) * 0.27);
      const x = m.islandCenter[0] + Math.cos(ang) * r;
      const z = m.islandCenter[1] + Math.sin(ang) * r;
      // Keep pier approaches, NPC stalls, trail gateway, and Manaus spawn plaza completely open
      const dPier = Math.hypot(x - m.pierPosition[0], z - m.pierPosition[1]);
      if (dPier < 9.5) continue;
      const forestCenter = WORLD_FOREST_CENTERS[id];
      const gateX = (m.islandCenter[0] + forestCenter[0]) * 0.5;
      const gateZ = (m.islandCenter[1] + forestCenter[1]) * 0.5;
      if (Math.hypot(x - gateX, z - gateZ) < 7.5) continue;
      if (id === 'manaus') {
        if (Math.hypot(x - 0, z - 11.5) < 11.0) continue; // Spawn & camera sightline corridor
        if (Math.hypot(x - 6, z - 7) < 7.0) continue; // Dona Raimunda stall
        if (Math.hypot(x + 11, z - 10) < 6.0) continue; // Watchtower
        if (Math.hypot(x - 0, z + 6) < 8.0) continue; // Professor Samuel's palafita
        if (Math.hypot(x + 9, z + 11) < 6.0) continue; // Teatro Amazonas dome
      }
      const h = getIslandHeightAt(x, z).height;
      const scale = 0.8 + seeded(idx++) * 0.48;
      treeCoords.push({
        x,
        y: h - 0.15,
        z,
        scale,
        tint: seeded(idx++),
      });
      colliders.push({ x, z, r: 0.5 * scale }); // trunk at body height
    }
  }

  // Natural forested perimeter riverbanks & jungle hills (clustered on real land masses, not fence posts in water!)
  const bankGeo = new THREE.CylinderGeometry(16, 23, 3.8, 12);
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x265430, roughness: 0.92 });
  const bankCount = 14;
  const banks = new THREE.InstancedMesh(bankGeo, bankMat, bankCount);
  const dummy = new THREE.Object3D();

  for (let b = 0; b < bankCount; b++) {
    const ang = (b / bankCount) * Math.PI * 2 + seeded(idx++) * 0.16;
    const dist = 345 + seeded(idx++) * 45;
    const bx = Math.cos(ang) * dist;
    const bz = Math.sin(ang) * dist;
    const scaleX = 1.0 + seeded(idx++) * 0.8;
    const scaleZ = 0.8 + seeded(idx++) * 0.7;
    const scaleY = 0.85 + seeded(idx++) * 0.7;
    dummy.position.set(bx, 0.6, bz);
    dummy.rotation.set(0, ang, 0);
    dummy.scale.set(scaleX, scaleY, scaleZ);
    dummy.updateMatrix();
    banks.setMatrixAt(b, dummy.matrix);
    // Radius of the sloping cylinder 0.2 below the mean water level.
    const shore = 16 + 7 * (0.5 + 0.8 / (3.8 * scaleY));
    riverbanks.push(
      ...capsuleColliders(
        bx,
        bz,
        scaleX > scaleZ ? ang + Math.PI / 2 : ang,
        shore * Math.min(scaleX, scaleZ),
        shore * Math.max(scaleX, scaleZ),
      ),
    );

    // Dense overlapping rainforest cluster atop each perimeter riverbank
    for (let t = 0; t < 5; t++) {
      const ta = (t / 5) * Math.PI * 2 + seeded(idx++) * 0.8;
      const tr = 4 + seeded(idx++) * 11;
      treeCoords.push({
        x: bx + Math.cos(ta) * tr,
        y: 1.4,
        z: bz + Math.sin(ta) * tr,
        scale: 1.9 + seeded(idx++) * 1.4,
        tint: seeded(idx++),
      });
    }
  }
  banks.name = 'riverbanks';
  banks.instanceMatrix.needsUpdate = true;
  banks.computeBoundingSphere();
  scene.add(banks);
  disposables.push(bankGeo, bankMat);

  // Lush multi-tiered Amazonian rainforest trees (trunk + 3 overlapping irregular canopy clusters)
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.58, 4.5, 7);
  trunkGeo.translate(0, 2.25, 0);

  const crownMainGeo = new THREE.DodecahedronGeometry(2.3, 1);
  crownMainGeo.scale(1.22, 0.74, 1.18);
  crownMainGeo.translate(0, 4.65, 0);

  const crownUpperGeo = new THREE.DodecahedronGeometry(1.65, 1);
  crownUpperGeo.scale(1.15, 0.82, 1.1);
  crownUpperGeo.translate(0.75, 5.75, -0.45);

  const crownLowerGeo = new THREE.DodecahedronGeometry(1.55, 1);
  crownLowerGeo.scale(1.2, 0.72, 1.15);
  crownLowerGeo.translate(-0.95, 4.1, 0.65);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x573a22, roughness: 0.9 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.0 });
  const crownSunlitMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.0 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crownsMain = new THREE.InstancedMesh(crownMainGeo, crownMat, treeCoords.length);
  const crownsUpper = new THREE.InstancedMesh(crownUpperGeo, crownSunlitMat, treeCoords.length);
  const crownsLower = new THREE.InstancedMesh(crownLowerGeo, crownMat, treeCoords.length);
  trunks.castShadow = true;
  crownsMain.castShadow = true;
  crownsMain.receiveShadow = true;
  crownsUpper.castShadow = true;
  crownsLower.receiveShadow = true;

  const color = new THREE.Color();
  treeCoords.forEach((t, i) => {
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(0, t.tint * Math.PI * 2, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    crownsMain.setMatrixAt(i, dummy.matrix);
    crownsUpper.setMatrixAt(i, dummy.matrix);
    crownsLower.setMatrixAt(i, dummy.matrix);

    // Rich deep emerald & mossy rainforest palette (avoids washed-out pastels)
    color.setHSL(0.34 + (t.tint - 0.5) * 0.07, 0.58, 0.21 + t.tint * 0.09);
    crownsMain.setColorAt(i, color);
    color.setHSL(0.31 + (t.tint - 0.5) * 0.06, 0.62, 0.26 + t.tint * 0.1);
    crownsUpper.setColorAt(i, color);
    color.setHSL(0.36 + (t.tint - 0.5) * 0.05, 0.56, 0.16 + t.tint * 0.07);
    crownsLower.setColorAt(i, color);
  });
  trunks.instanceMatrix.needsUpdate = true;
  crownsMain.instanceMatrix.needsUpdate = true;
  crownsUpper.instanceMatrix.needsUpdate = true;
  crownsLower.instanceMatrix.needsUpdate = true;
  if (crownsMain.instanceColor) crownsMain.instanceColor.needsUpdate = true;
  if (crownsUpper.instanceColor) crownsUpper.instanceColor.needsUpdate = true;
  if (crownsLower.instanceColor) crownsLower.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crownsMain.computeBoundingSphere();
  crownsUpper.computeBoundingSphere();
  crownsLower.computeBoundingSphere();
  scene.add(trunks, crownsMain, crownsUpper, crownsLower);

  disposables.push(crownUpperGeo, crownLowerGeo, crownSunlitMat);

  // Floating Vitórias-Régias across Novo Airão (Anavilhanas) & river banks
  const lilyCount = 44;
  const padGeo = new THREE.CylinderGeometry(1.45, 1.35, 0.12, 16);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x3ea357, roughness: 0.65 });
  const flowerGeo = new THREE.ConeGeometry(0.36, 0.45, 7);
  flowerGeo.translate(0, 0.25, 0);
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xffd7e5,
    emissive: 0xd96b96,
    emissiveIntensity: 0.25,
    roughness: 0.5,
  });
  const pads = new THREE.InstancedMesh(padGeo, padMat, lilyCount);
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, lilyCount);

  for (let i = 0; i < lilyCount; i++) {
    const anchor =
      i < 28 ? MUNICIPALITIES.novo_airao.islandCenter : MUNICIPALITIES.careiro.islandCenter;
    const ang = seeded(i * 7 + 3) * Math.PI * 2;
    const r = 23 + seeded(i * 11 + 5) * 18;
    const lx = anchor[0] + Math.cos(ang) * r;
    const lz = anchor[1] + Math.sin(ang) * r;
    const sc = 0.72 + seeded(i * 13) * 0.58;
    dummy.position.set(lx, 0.08, lz);
    dummy.rotation.set(0, seeded(i * 19) * Math.PI * 2, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    pads.setMatrixAt(i, dummy.matrix);
    flowers.setMatrixAt(i, dummy.matrix);
  }
  pads.instanceMatrix.needsUpdate = true;
  flowers.instanceMatrix.needsUpdate = true;
  pads.computeBoundingSphere();
  flowers.computeBoundingSphere();
  scene.add(pads, flowers);

  disposables.push(trunkGeo, crownMainGeo, trunkMat, crownMat, padGeo, padMat, flowerGeo, flowerMat);

  return {
    colliders: keepInteractivePointsClear(colliders),
    riverbanks,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

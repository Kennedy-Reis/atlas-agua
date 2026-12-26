import * as THREE from 'three';
import type { TradeItemId } from '../types/game';
import { getFishVisualSpec } from './fishingFightLogic';

export interface FishingRodRig {
  root: THREE.Group;
  reelCrank: THREE.Group;
  segments: THREE.Group[];
  tipMarker: THREE.Object3D;
  shaftMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  setBend: (bend01: number, lateralBias: number) => void;
  setRodLevelVisual: (level: 1 | 2 | 3) => void;
}

export interface FishModelRig {
  group: THREE.Group;
  tailPivot: THREE.Group;
  mouthMarker: THREE.Object3D;
  lengthM: number;
}

export interface FishingRipple {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxRadius: number;
}

export interface FishingDroplet {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface FishingSceneRig {
  rod: FishingRodRig;
  line: THREE.Line;
  lineMat: THREE.LineBasicMaterial;
  linePositions: Float32Array;
  bobber: THREE.Group;
  underwaterShadow: THREE.Group;
  shadowTail: THREE.Mesh;
  fishModels: Partial<Record<TradeItemId, FishModelRig>>;
  ripples: FishingRipple[];
  droplets: FishingDroplet[];
  dropletMesh: THREE.InstancedMesh;
  spawnRipple: (x: number, z: number, maxRadius?: number, duration?: number) => void;
  spawnSplash: (x: number, y: number, z: number, count?: number, intensity?: number) => void;
  updateLineCurve: (start: THREE.Vector3, end: THREE.Vector3, sagY: number, tension01: number) => void;
  updateEffects: (dt: number) => void;
  hideAll: () => void;
  dispose: () => void;
}

const LINE_SEGMENTS = 22;
const _dropDummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

export function buildFishingRodRig(): FishingRodRig {
  const root = new THREE.Group();

  const corkMat = new THREE.MeshStandardMaterial({ color: 0xc2935b, roughness: 0.88 });
  const shaftMat = new THREE.MeshStandardMaterial({ color: 0x734926, roughness: 0.55, metalness: 0.12 });
  const reelBodyMat = new THREE.MeshStandardMaterial({ color: 0x2a3338, roughness: 0.32, metalness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd9a742, roughness: 0.25, metalness: 0.85 });

  // Cork handle + butt cap (extends forward along +Z from Denis's right hand)
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.44, 10), corkMat);
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0, 0, 0.06);
  root.add(handle);

  const buttCap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.04, 0.06, 10), trimMat);
  buttCap.rotation.x = Math.PI / 2;
  buttCap.position.set(0, 0, -0.17);
  root.add(buttCap);

  // Spinning Reel mounted beneath handle
  const reelSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.1, 10), reelBodyMat);
  reelSeat.rotation.x = Math.PI / 2;
  reelSeat.position.set(0, 0, 0.22);
  root.add(reelSeat);

  const reelStem = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.14, 0.05), reelBodyMat);
  reelStem.position.set(0, -0.08, 0.22);
  root.add(reelStem);

  const reelSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.1, 12), trimMat);
  reelSpool.rotation.x = Math.PI / 2;
  reelSpool.position.set(0, -0.15, 0.26);
  root.add(reelSpool);

  const reelHousing = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), reelBodyMat);
  reelHousing.position.set(0, -0.15, 0.17);
  root.add(reelHousing);

  // Rotating reel crank on the left side (-X) so Denis's left hand visibly turns it
  const reelCrank = new THREE.Group();
  reelCrank.position.set(-0.07, -0.15, 0.18);
  const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.13, 0.024), trimMat);
  crankArm.position.set(0, 0.055, 0);
  const crankKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 8), corkMat);
  crankKnob.rotation.z = Math.PI / 2;
  crankKnob.position.set(-0.035, 0.115, 0);
  reelCrank.add(crankArm, crankKnob);
  root.add(reelCrank);

  // 5 Articulated hierarchical bending rod segments (+Z forward)
  const segLengths = [0.58, 0.56, 0.52, 0.48, 0.44];
  const segRadiiTop = [0.028, 0.023, 0.018, 0.014, 0.009];
  const segRadiiBot = [0.034, 0.028, 0.023, 0.018, 0.014];

  const segments: THREE.Group[] = [];
  let parentObj: THREE.Object3D = root;
  let attachZ = 0.27;

  for (let i = 0; i < segLengths.length; i++) {
    const segGroup = new THREE.Group();
    segGroup.position.set(0, 0, attachZ);

    const len = segLengths[i];
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(segRadiiTop[i], segRadiiBot[i], len, 8),
      shaftMat,
    );
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0, len / 2);
    shaft.castShadow = true;
    segGroup.add(shaft);

    // Metallic line guide ring under each segment
    const guide = new THREE.Mesh(
      new THREE.TorusGeometry(Math.max(0.022, 0.044 - i * 0.005), 0.007, 6, 12),
      trimMat,
    );
    guide.position.set(0, -0.045 + i * 0.004, len * 0.88);
    segGroup.add(guide);

    parentObj.add(segGroup);
    segments.push(segGroup);
    parentObj = segGroup;
    attachZ = len;
  }

  const tipMarker = new THREE.Object3D();
  tipMarker.position.set(0, 0, segLengths[segLengths.length - 1]);
  segments[segments.length - 1].add(tipMarker);

  const bendWeights = [0.1, 0.17, 0.24, 0.33, 0.45];

  return {
    root,
    reelCrank,
    segments,
    tipMarker,
    shaftMat,
    trimMat,
    setBend: (bend01: number, lateralBias: number) => {
      const b = Math.max(-0.35, Math.min(1.25, bend01));
      const lat = Math.max(-1, Math.min(1, lateralBias));
      for (let i = 0; i < segments.length; i++) {
        // Positive X rotation bends the +Z rod downward toward the water!
        segments[i].rotation.x = b * bendWeights[i] * 1.15;
        segments[i].rotation.y = lat * bendWeights[i] * 0.42;
      }
    },
    setRodLevelVisual: (level: 1 | 2 | 3) => {
      if (level === 1) {
        shaftMat.color.setHex(0x8a5b2e); // Classic bamboo / wood rod
        trimMat.color.setHex(0xc99c42);
      } else if (level === 2) {
        shaftMat.color.setHex(0x1f5c4e); // Reinforced Amazonian carbon-emerald rod
        trimMat.color.setHex(0xe5b84b);
      } else {
        shaftMat.color.setHex(0x22262c); // Master obsidian-carbon rod with bright gold guides
        trimMat.color.setHex(0xffd24d);
      }
    },
  };
}

export function buildAmazonFishRig(fishId: TradeItemId): FishModelRig {
  const spec = getFishVisualSpec(fishId);
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: spec.bodyColor,
    roughness: 0.24,
    metalness: 0.32,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: spec.bellyColor,
    roughness: 0.32,
    metalness: 0.22,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: spec.finColor,
    roughness: 0.42,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: spec.accentColor,
    roughness: 0.35,
    metalness: 0.18,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f3e8, roughness: 0.15 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1 });

  const s = spec.scale;
  const hr = spec.heightRatio;
  const bodyLen = 0.72 * s;
  const bodyH = 0.24 * s * hr;
  const bodyW = 0.12 * s;

  // Primary sculpted body (nose points along +Z, tail at -Z)
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), bodyMat);
  body.scale.set(bodyW * 2, bodyH * 2, bodyLen);
  body.castShadow = true;
  group.add(body);

  // Contrasting lower belly ridge
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 10), bellyMat);
  belly.scale.set(bodyW * 1.78, bodyH * 1.35, bodyLen * 0.88);
  belly.position.set(0, -bodyH * 0.22, 0.02 * s);
  group.add(belly);

  // Dorsal fin ridge
  const dorsalGeo = new THREE.ConeGeometry(bodyH * 0.55, bodyLen * 0.52, 4);
  const dorsal = new THREE.Mesh(dorsalGeo, finMat);
  dorsal.rotation.x = -Math.PI / 2.2;
  dorsal.scale.set(0.28, 1, 0.85);
  dorsal.position.set(0, bodyH * 0.92, -0.05 * s);
  group.add(dorsal);

  // Pectoral fins (left & right)
  for (const side of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.ConeGeometry(bodyH * 0.32, bodyH * 0.85, 4), finMat);
    pec.position.set(side * bodyW * 0.95, -bodyH * 0.22, bodyLen * 0.12);
    pec.rotation.z = side * 1.15;
    pec.rotation.x = -0.5;
    pec.scale.set(0.35, 1, 0.8);
    group.add(pec);
  }

  // Species-specific iconic Amazon markings!
  if (fishId === 'fish_tucunare') {
    // 3 dark peacock-bass vertical stripes
    for (let i = 0; i < 3; i++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW * 2.08, bodyH * 1.45, 0.045 * s),
        accentMat,
      );
      bar.position.set(0, bodyH * 0.1, (0.14 - i * 0.14) * s);
      group.add(bar);
    }
  } else if (fishId === 'fish_pirarucu') {
    // Iconic red-rimmed rear scales on the giant Pirarucu!
    for (let i = 0; i < 3; i++) {
      const patch = new THREE.Mesh(
        new THREE.SphereGeometry(0.18 * s, 10, 8),
        accentMat,
      );
      patch.scale.set(bodyW * 4.4, bodyH * 3.1, 0.8);
      patch.position.set(0, 0, (-0.12 - i * 0.12) * s);
      group.add(patch);
    }
  } else if (fishId === 'fish_tambaqui') {
    // Golden-olive dorsal shoulder sheen
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), accentMat);
    crown.scale.set(bodyW * 1.9, bodyH * 1.1, bodyLen * 0.72);
    crown.position.set(0, bodyH * 0.34, 0.04 * s);
    group.add(crown);
  }

  // Glossy eyes (left & right)
  const eyeR = 0.036 * s;
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 8, 8), eyeWhiteMat);
    eye.position.set(side * bodyW * 0.72, bodyH * 0.2, bodyLen * 0.32);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.56, 8, 8), pupilMat);
    pupil.position.set(side * bodyW * 0.88, bodyH * 0.2, bodyLen * 0.335);
    group.add(eye, pupil);
  }

  // Articulated wagging tail fin
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -bodyLen * 0.44);

  const upperTail = new THREE.Mesh(new THREE.ConeGeometry(bodyH * 0.46, bodyLen * 0.44, 4), finMat);
  upperTail.rotation.x = -Math.PI / 2 - 0.38;
  upperTail.scale.set(0.24, 1, 1);
  upperTail.position.set(0, bodyH * 0.24, -bodyLen * 0.14);

  const lowerTail = new THREE.Mesh(new THREE.ConeGeometry(bodyH * 0.44, bodyLen * 0.42, 4), finMat);
  lowerTail.rotation.x = -Math.PI / 2 + 0.38;
  lowerTail.scale.set(0.24, 1, 1);
  lowerTail.position.set(0, -bodyH * 0.22, -bodyLen * 0.14);

  tailPivot.add(upperTail, lowerTail);

  if (fishId === 'fish_jaraqui') {
    // Iconic Jaraqui bright stripe on tail
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.03 * s, bodyH * 0.7, bodyLen * 0.24),
      accentMat,
    );
    stripe.position.set(0, 0, -bodyLen * 0.14);
    tailPivot.add(stripe);
  } else if (fishId === 'fish_tucunare') {
    // Peacock tail ocellus spot
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.055 * s, 8, 8), accentMat);
    spot.position.set(0, 0.02 * s, -0.06 * s);
    tailPivot.add(spot);
  }

  group.add(tailPivot);

  const mouthMarker = new THREE.Object3D();
  mouthMarker.position.set(0, 0, bodyLen * 0.48);
  group.add(mouthMarker);

  return {
    group,
    tailPivot,
    mouthMarker,
    lengthM: bodyLen * 1.35,
  };
}

export function buildFishingSceneRig(scene: THREE.Scene): FishingSceneRig {
  const disposables: Array<{ dispose: () => void }> = [];

  const rod = buildFishingRodRig();
  rod.root.visible = false;

  // Dynamic curved / taut fishing line
  const linePositions = new Float32Array((LINE_SEGMENTS + 1) * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0xeef7f5 });
  const line = new THREE.Line(lineGeo, lineMat);
  line.frustumCulled = false;
  line.visible = false;
  scene.add(line);
  disposables.push(lineGeo, lineMat);

  // Red-and-white composite bobber float
  const bobber = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xe33a2b,
    emissive: 0x6b140d,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e6, roughness: 0.3 });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xffdf59,
    emissive: 0xd49c1a,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  const topHalf = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    redMat,
  );
  const botHalf = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    whiteMat,
  );
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.26, 6), tipMat);
  antenna.position.y = 0.2;
  bobber.add(topHalf, botHalf, antenna);
  bobber.visible = false;
  scene.add(bobber);
  disposables.push(redMat, whiteMat, tipMat);

  // Dark underwater fish silhouette swimming just beneath the river surface!
  const underwaterShadow = new THREE.Group();
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x051412,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  const shadowBody = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), shadowMat);
  shadowBody.rotation.x = -Math.PI / 2;
  shadowBody.scale.set(0.36, 1.05, 1);
  const shadowTail = new THREE.Mesh(new THREE.CircleGeometry(0.28, 3), shadowMat);
  shadowTail.rotation.x = -Math.PI / 2;
  shadowTail.rotation.z = Math.PI / 2;
  shadowTail.position.set(0, 0, -0.56);
  underwaterShadow.add(shadowBody, shadowTail);
  underwaterShadow.visible = false;
  scene.add(underwaterShadow);
  disposables.push(shadowMat);

  // Pre-build all 5 Amazonian 3D fish species models once
  const fishIds: TradeItemId[] = [
    'fish_jaraqui',
    'fish_matrinxa',
    'fish_tucunare',
    'fish_tambaqui',
    'fish_pirarucu',
  ];
  const fishModels: Partial<Record<TradeItemId, FishModelRig>> = {};
  for (const id of fishIds) {
    const rig = buildAmazonFishRig(id);
    rig.group.visible = false;
    scene.add(rig.group);
    fishModels[id] = rig;
  }

  // Water ripple ring pool (4 expanding rings)
  const rippleGeo = new THREE.RingGeometry(0.38, 0.5, 28);
  disposables.push(rippleGeo);
  const ripples: FishingRipple[] = [];
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xdffaf7,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(rippleGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    scene.add(mesh);
    ripples.push({ mesh, mat, life: 0, maxLife: 0.9, maxRadius: 2.2 });
    disposables.push(mat);
  }

  // Water splash droplets instanced pool (28 droplets)
  const dropGeo = new THREE.SphereGeometry(0.075, 6, 6);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xe6faf8, transparent: true, opacity: 0.88 });
  const dropletMesh = new THREE.InstancedMesh(dropGeo, dropMat, 28);
  dropletMesh.frustumCulled = false;
  scene.add(dropletMesh);
  disposables.push(dropGeo, dropMat);

  const droplets: FishingDroplet[] = [];
  for (let i = 0; i < 28; i++) {
    droplets.push({
      pos: new THREE.Vector3(0, -40, 0),
      vel: new THREE.Vector3(),
      life: 0,
      maxLife: 0.65,
    });
    _dropDummy.position.set(0, -40, 0);
    _dropDummy.scale.setScalar(0.001);
    _dropDummy.updateMatrix();
    dropletMesh.setMatrixAt(i, _dropDummy.matrix);
  }
  dropletMesh.instanceMatrix.needsUpdate = true;

  const spawnRipple = (x: number, z: number, maxRadius = 2.4, duration = 0.85) => {
    const slot = ripples.find((r) => r.life <= 0) ?? ripples[0];
    slot.life = duration;
    slot.maxLife = duration;
    slot.maxRadius = maxRadius;
    slot.mesh.position.set(x, 0.09, z);
    slot.mesh.scale.setScalar(0.25);
    slot.mesh.visible = true;
    slot.mat.opacity = 0.82;
  };

  const spawnSplash = (x: number, y: number, z: number, count = 12, intensity = 1.0) => {
    let spawned = 0;
    for (let i = 0; i < droplets.length && spawned < count; i++) {
      const d = droplets[i];
      if (d.life <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.9 + Math.random() * 2.1) * intensity;
        d.pos.set(x, y + 0.1, z);
        d.vel.set(Math.cos(ang) * spd, (2.4 + Math.random() * 2.8) * intensity, Math.sin(ang) * spd);
        d.maxLife = 0.45 + Math.random() * 0.35;
        d.life = d.maxLife;
        spawned++;
      }
    }
  };

  const updateLineCurve = (
    start: THREE.Vector3,
    end: THREE.Vector3,
    sagY: number,
    tension01: number,
  ) => {
    for (let i = 0; i <= LINE_SEGMENTS; i++) {
      const t = i / LINE_SEGMENTS;
      const x = THREE.MathUtils.lerp(start.x, end.x, t);
      const z = THREE.MathUtils.lerp(start.z, end.z, t);
      const parabola = 4 * t * (1 - t);
      const y = THREE.MathUtils.lerp(start.y, end.y, t) + sagY * parabola;
      const idx = i * 3;
      linePositions[idx] = x;
      linePositions[idx + 1] = y;
      linePositions[idx + 2] = z;
    }
    const attr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
    attr.needsUpdate = true;

    // Color feedback on the 3D line: silvery white -> warm gold -> urgent red
    if (tension01 > 0.78) {
      _tmpColor.setHex(0xff5242);
    } else if (tension01 > 0.5) {
      _tmpColor.setHex(0xffd266);
    } else {
      _tmpColor.setHex(0xeaf7f5);
    }
    lineMat.color.copy(_tmpColor);
  };

  const updateEffects = (dt: number) => {
    for (const r of ripples) {
      if (r.life > 0) {
        r.life -= dt;
        const p = 1 - Math.max(0, r.life / r.maxLife);
        r.mesh.scale.setScalar(0.3 + p * r.maxRadius);
        r.mat.opacity = Math.max(0, (1 - p) * 0.8);
        if (r.life <= 0) r.mesh.visible = false;
      }
    }

    let anyDrop = false;
    for (let i = 0; i < droplets.length; i++) {
      const d = droplets[i];
      if (d.life > 0) {
        anyDrop = true;
        d.life -= dt;
        d.vel.y -= 10.5 * dt;
        d.pos.addScaledVector(d.vel, dt);
        const s = Math.max(0.001, (d.life / d.maxLife) * 1.15);
        _dropDummy.position.copy(d.pos);
        _dropDummy.scale.setScalar(s);
      } else {
        _dropDummy.position.set(0, -40, 0);
        _dropDummy.scale.setScalar(0.001);
      }
      _dropDummy.updateMatrix();
      dropletMesh.setMatrixAt(i, _dropDummy.matrix);
    }
    if (anyDrop) {
      dropletMesh.instanceMatrix.needsUpdate = true;
    }
  };

  const hideAll = () => {
    rod.root.visible = false;
    line.visible = false;
    bobber.visible = false;
    underwaterShadow.visible = false;
    for (const id of fishIds) {
      const rig = fishModels[id];
      if (rig) {
        if (rig.group.parent !== scene) {
          scene.add(rig.group);
        }
        rig.group.visible = false;
      }
    }
  };

  return {
    rod,
    line,
    lineMat,
    linePositions,
    bobber,
    underwaterShadow,
    shadowTail,
    fishModels,
    ripples,
    droplets,
    dropletMesh,
    spawnRipple,
    spawnSplash,
    updateLineCurve,
    updateEffects,
    hideAll,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

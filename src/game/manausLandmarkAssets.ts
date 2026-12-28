import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  MANAUS_LANDMARKS,
  type LandmarkId,
  type LandmarkRect,
  type LandmarkSpec,
} from '../data/manausLandmarks';
import type { CircleCollider } from './collisionLogic';
import { getLandmarkColliders, landmarkToWorld } from './landmarkLogic';
import { getIslandHeightAt } from './proceduralAssets';
import { keepInteractivePointsClear } from './worldCollision';

/** Top of the floating decks: the lowest height the player walks at. */
const DECK_TOP = 0.95;
const SIGN_WIDTH = 3.7;
const SIGN_CELL = { width: 512, height: 144 };
const SIGN_HEIGHT = (SIGN_WIDTH * SIGN_CELL.height) / SIGN_CELL.width;

const COLORS = {
  white: 0xf5efe2,
  stone: 0xc9bfae,
  wood: 0x8b5a34,
  darkWood: 0x56351c,
  glass: 0x2b4a55,
  theaterPink: 0xd98577,
  tileGreen: 0x1f8a4c,
  tileYellow: 0xf2c230,
  tileBlue: 0x2459a8,
  gold: 0xe5a93c,
  marketYellow: 0xe8bd62,
  ironGreen: 0x24594a,
  brickRed: 0xa8452f,
  steel: 0x8f9a9e,
  banana: 0xf4d03a,
  acai: 0x451a57,
  tomato: 0xd13d2b,
  leaf: 0x4c9a3f,
  fish: 0xaebfc7,
  skin: 0xc98a5b,
} as const;

interface PartTransform {
  rx?: number;
  ry?: number;
  rz?: number;
}

/**
 * Collects painted parts and merges them into one geometry, so that a whole
 * landmark costs a single draw call whatever its number of parts.
 */
class PartList {
  private parts: THREE.BufferGeometry[] = [];

  add(
    geo: THREE.BufferGeometry,
    hex: number,
    x: number,
    y: number,
    z: number,
    { rx = 0, ry = 0, rz = 0 }: PartTransform = {},
  ): void {
    geo.applyMatrix4(
      new THREE.Matrix4()
        .makeRotationFromEuler(new THREE.Euler(rx, ry, rz))
        .setPosition(x, y, z),
    );
    geo.deleteAttribute('uv');
    const color = new THREE.Color(hex);
    const count = geo.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.parts.push(geo);
  }

  box(hex: number, w: number, h: number, d: number, x: number, y: number, z: number): void {
    this.add(new THREE.BoxGeometry(w, h, d), hex, x, y, z);
  }

  /** Vertical post standing on `y`. */
  post(hex: number, r: number, h: number, x: number, y: number, z: number): void {
    this.add(new THREE.CylinderGeometry(r, r, h, 6), hex, x, y + h / 2, z);
  }

  /** Triangular prism with the ridge along z, or along x when `ridgeX`. */
  gable(
    hex: number,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    ridgeX = false,
  ): void {
    const geo = new THREE.BoxGeometry(w, h, d);
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) pos.setX(i, 0);
    geo.computeVertexNormals();
    this.add(geo, hex, x, y + h / 2, z, { ry: ridgeX ? Math.PI / 2 : 0 });
  }

  merge(): THREE.BufferGeometry {
    const merged = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    return merged;
  }
}

/** Ground height at a local point, relative to the origin of the landmark. */
type LocalGround = (x: number, z: number) => number;

function buildTheater(p: PartList): void {
  // The plinth goes below the ground, which slopes under it.
  p.box(COLORS.stone, 7, 1.6, 5, 0, -0.2, -0.1);
  p.box(COLORS.stone, 3.6, 1.1, 0.7, 0, -0.2, 2.45);
  p.box(COLORS.theaterPink, 6.4, 3, 4.3, 0, 2.1, -0.3);
  p.box(COLORS.white, 6.8, 0.22, 4.7, 0, 3.65, -0.3);
  // Arched windows, three on each side of the portico and along the walls
  for (const y of [1.4, 2.8]) {
    for (const x of [-2.7, 2.7]) {
      p.box(COLORS.white, 0.62, 1.05, 0.08, x, y, 1.87);
      p.box(COLORS.glass, 0.42, 0.85, 0.08, x, y, 1.91);
    }
    for (const side of [-1, 1]) {
      for (const z of [-1.6, -0.3, 1]) {
        p.box(COLORS.white, 0.08, 1.05, 0.62, side * 3.22, y, z);
        p.box(COLORS.glass, 0.08, 0.85, 0.42, side * 3.26, y, z);
      }
    }
  }
  // White portico with columns and pediment
  for (const x of [-1.95, -1.2, 1.2, 1.95]) p.post(COLORS.white, 0.16, 2.8, x, 0.5, 2.3);
  p.box(COLORS.white, 4.5, 0.35, 1, 0, 3.45, 2.2);
  p.gable(COLORS.white, 4.7, 1, 1, 0, 3.62, 2.2);
  p.box(COLORS.glass, 1.1, 2, 0.08, 0, 1.6, 1.9);
  // Upper tier and the tiled dome
  p.box(COLORS.theaterPink, 4.4, 1.1, 3.4, 0, 4.3, -0.5);
  p.box(COLORS.white, 4.7, 0.18, 3.7, 0, 4.9, -0.5);
  p.add(new THREE.CylinderGeometry(1.65, 1.75, 0.8, 16), COLORS.white, 0, 5.35, -0.5);
  const bands = [COLORS.tileGreen, COLORS.tileYellow, COLORS.tileBlue, COLORS.tileGreen];
  const step = Math.PI / 2 / bands.length;
  bands.forEach((hex, i) => {
    p.add(
      new THREE.SphereGeometry(1.75, 16, 2, 0, Math.PI * 2, i * step, step),
      hex,
      0,
      5.75,
      -0.5,
    );
  });
  p.post(COLORS.white, 0.32, 0.6, 0, 7.4, -0.5);
  p.add(new THREE.ConeGeometry(0.42, 0.8, 8), COLORS.gold, 0, 8.4, -0.5);
}

function buildMarket(p: PartList): void {
  p.box(COLORS.stone, 7, 1.4, 4.8, 0, -0.4, 0);
  // Two lower aisles beside a tall central hall
  for (const side of [-1, 1]) {
    const x = side * 2.5;
    p.box(COLORS.marketYellow, 1.8, 1.9, 4.2, x, 1.25, 0);
    p.gable(COLORS.brickRed, 2.1, 0.8, 4.7, x, 2.2, 0);
    for (const z of [-1.4, 0, 1.4]) p.box(COLORS.ironGreen, 0.08, 1.1, 0.8, side * 3.42, 1.3, z);
    p.box(COLORS.ironGreen, 0.9, 1.3, 0.08, x, 1, 2.12);
  }
  p.box(COLORS.marketYellow, 3.2, 3, 4.4, 0, 1.8, 0);
  p.gable(COLORS.brickRed, 3.7, 1.3, 4.8, 0, 3.5, 0);
  // Raised skylight along the ridge
  p.box(COLORS.ironGreen, 0.9, 0.5, 3.4, 0, 4.7, 0);
  p.gable(COLORS.brickRed, 1.3, 0.4, 3.7, 0, 4.95, 0);
  // Iron front: columns, open gate and the fan of colored glass
  for (const x of [-1.7, -0.75, 0.75, 1.7]) p.post(COLORS.ironGreen, 0.1, 3.1, x, 0.3, 2.45);
  p.box(COLORS.darkWood, 1.3, 1.8, 0.08, 0, 1.2, 2.22);
  p.box(COLORS.ironGreen, 3.6, 0.14, 0.3, 0, 3.4, 2.45);
  const glass = [COLORS.tomato, COLORS.tileYellow, COLORS.tileBlue, COLORS.tileYellow, COLORS.tomato];
  const wedge = Math.PI / glass.length;
  glass.forEach((hex, i) => {
    // Flat wedges of a half disc standing on the beam.
    p.add(new THREE.CircleGeometry(0.98, 3, i * wedge, wedge), hex, 0, 3.5, 2.52);
  });
}

function buildFair(p: PartList, spec: LandmarkSpec, ground: LocalGround): void {
  const awnings = [COLORS.tomato, COLORS.tileBlue, COLORS.leaf, COLORS.gold];
  const goods = [
    [COLORS.banana, COLORS.banana, COLORS.leaf],
    [COLORS.fish, COLORS.fish, COLORS.steel],
    [COLORS.acai, COLORS.tomato, COLORS.gold],
    [COLORS.tomato, COLORS.leaf, COLORS.banana],
  ];
  spec.solids.slice(0, 4).forEach(({ x, z, halfX, halfZ }, s) => {
    const y = ground(x, z);
    p.box(COLORS.wood, halfX * 2, 1.2, halfZ * 2, x, y + 0.35, z);
    for (const side of [-1, 1]) p.post(COLORS.darkWood, 0.06, 2.4, x + side * 1.15, y, z);
    // Striped awning
    for (let i = 0; i < 5; i++) {
      p.gable(i % 2 === 0 ? awnings[s] : COLORS.white, 1.9, 0.5, 0.56, x + (i - 2) * 0.56, y + 2.35, z, true);
    }
    goods[s].forEach((hex, g) => {
      const gx = x + (g - 1) * 0.78;
      p.box(COLORS.darkWood, 0.66, 0.14, 0.8, gx, y + 1, z);
      for (const [ox, oz] of [[-0.16, -0.2], [0.16, -0.2], [-0.16, 0.2], [0.16, 0.2]]) {
        p.add(new THREE.SphereGeometry(0.17, 6, 4), hex, gx + ox, y + 1.16, z + oz);
      }
    });
    // Seller on the outer side, facing the aisle
    const sellerZ = z + Math.sign(z) * 0.85;
    p.add(new THREE.CylinderGeometry(0.22, 0.3, 1.1, 7), awnings[(s + 1) % 4], x, y + 0.55, sellerZ);
    p.add(new THREE.SphereGeometry(0.2, 7, 5), COLORS.skin, x, y + 1.3, sellerZ);
  });
}

function buildFloatingPort(p: PartList, spec: LandmarkSpec): void {
  const [gangway, pontoon] = spec.decks;
  const plank = (hex: number, r: LandmarkRect, h: number, top: number, grow = 0) =>
    p.box(hex, (r.halfX + grow) * 2, h, (r.halfZ + grow) * 2, r.x, top - h / 2, r.z);
  plank(COLORS.wood, gangway, 0.2, DECK_TOP);
  plank(COLORS.wood, pontoon, 0.2, DECK_TOP);
  // The steel floats that make the pier rise and fall with the river
  for (const x of [-4, -1.35, 1.35, 4]) {
    p.add(new THREE.CylinderGeometry(0.55, 0.55, 3.8, 10), COLORS.steel, x, 0.25, 0, {
      rx: Math.PI / 2,
    });
  }
  for (const side of [-1, 1]) {
    p.box(COLORS.gold, 0.08, 0.1, 6, side * 1.06, DECK_TOP + 0.75, -5);
    for (const z of [-7.6, -5, -2.2]) p.post(COLORS.gold, 0.05, 0.75, side * 1.06, DECK_TOP, z);
    p.post(COLORS.steel, 0.16, 0.45, side * 4.9, DECK_TOP, 1.6);
  }
  // Ticket office
  const office = spec.solids[2];
  plank(COLORS.marketYellow, office, 1.8, DECK_TOP + 1.8);
  p.box(COLORS.glass, 1.2, 0.7, 0.06, office.x, DECK_TOP + 1.15, office.z - office.halfZ - 0.02);
  p.gable(COLORS.brickRed, 2, 0.6, 2.6, office.x, DECK_TOP + 1.8, office.z, true);

  // Two-deck river boat, the kind that carries passengers in hammocks
  const { x, z, halfX } = spec.moorings[0];
  p.box(COLORS.white, halfX * 2 - 1.2, 1, 2.1, x - 0.6, 0.5, z);
  p.add(new THREE.ConeGeometry(1.45, 1.6, 4), COLORS.white, x + halfX - 1, 0.5, z, {
    rx: Math.PI / 4,
    rz: -Math.PI / 2,
  });
  p.box(COLORS.tileGreen, halfX * 2 - 1.1, 0.18, 2.16, x - 0.6, 0.8, z);
  for (const deck of [0, 1]) {
    const y = 1 + deck * 1.3;
    for (const px of [-3.2, -1.2, 0.8, 2.2]) {
      for (const pz of [-0.95, 0.95]) p.post(COLORS.white, 0.05, 1.3, x + px, y, z + pz);
    }
    p.box(COLORS.white, 6.2, 0.12, 2.3, x - 0.6, y + 1.3, z);
    // Hammocks, seen from the side as colored slings
    [COLORS.tomato, COLORS.tileYellow, COLORS.tileBlue].forEach((hex, i) => {
      p.box(hex, 0.5, 0.28, 1.5, x - 2.6 + i * 1.3, y + 0.55, z);
    });
  }
  p.box(COLORS.tileBlue, 1.3, 0.9, 1.6, x + 1.4, 4.15, z);
}

function buildCreekHouses(p: PartList, spec: LandmarkSpec, ground: LocalGround): void {
  const walls = [COLORS.tileBlue, COLORS.tomato];
  spec.solids.slice(0, 2).forEach(({ x, z, halfX, halfZ }, i) => {
    const y = ground(x, z);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        p.post(COLORS.darkWood, 0.1, 1.9, x + sx * (halfX - 0.15), y - 0.4, z + sz * (halfZ - 0.15));
      }
    }
    p.box(COLORS.wood, halfX * 2 + 0.2, 0.16, halfZ * 2 + 0.5, x, y + 1.5, z + 0.1);
    p.box(walls[i], halfX * 2 - 0.2, 1.7, halfZ * 2 - 0.5, x, y + 2.4, z - 0.15);
    p.gable(COLORS.steel, halfZ * 2 + 0.6, 0.8, halfX * 2 + 0.4, x, y + 3.25, z, true);
    p.box(COLORS.darkWood, 0.6, 1.2, 0.08, x - 0.6, y + 2.2, z + halfZ - 0.4);
    p.box(COLORS.white, 0.6, 0.55, 0.08, x + 0.55, y + 2.5, z + halfZ - 0.4);
    // Ladder down to the creek
    for (const side of [-1, 1]) {
      p.add(new THREE.BoxGeometry(0.07, 1.9, 0.07), COLORS.wood, x - 0.6 + side * 0.25, y + 0.75, z + halfZ + 0.45, {
        rx: -0.35,
      });
    }
    for (let step = 0; step < 4; step++) {
      p.box(COLORS.wood, 0.5, 0.06, 0.1, x - 0.6, y + 0.2 + step * 0.36, z + halfZ + 0.65 - step * 0.13);
    }
  });
  // Canoe resting on the creek, with its paddle
  const canoe = spec.solids[2];
  const cy = ground(canoe.x, canoe.z) + 0.3;
  p.box(COLORS.darkWood, 1.9, 0.12, 0.56, canoe.x, cy - 0.08, canoe.z);
  for (const side of [-1, 1]) {
    p.box(COLORS.wood, 2, 0.3, 0.07, canoe.x, cy + 0.05, canoe.z + side * 0.28);
    p.add(new THREE.ConeGeometry(0.3, 0.6, 4), COLORS.wood, canoe.x + side * 1.2, cy, canoe.z, {
      rz: (-side * Math.PI) / 2,
    });
  }
  p.box(COLORS.gold, 0.14, 0.06, 0.6, canoe.x - 0.3, cy + 0.12, canoe.z);
  p.add(new THREE.BoxGeometry(1.5, 0.05, 0.09), COLORS.gold, canoe.x + 0.2, cy + 0.24, canoe.z, {
    ry: 0.25,
  });
}

/** Posts from the ground to the top of a freestanding sign. */
function buildSignPosts(p: PartList, spec: LandmarkSpec, posts: LandmarkRect[], ground: LocalGround): void {
  const top = spec.signOffset[1] + SIGN_HEIGHT / 2;
  for (const { x, z, halfX } of posts) {
    const y = ground(x, z) - 0.3;
    p.post(COLORS.darkWood, halfX, top - y, x, y, z);
  }
}

const BUILDERS: Record<LandmarkId, (p: PartList, spec: LandmarkSpec, ground: LocalGround) => void> = {
  porto_flutuante: (p, spec, ground) => {
    buildFloatingPort(p, spec);
    buildSignPosts(p, spec, spec.solids.slice(0, 2), ground);
  },
  mercado_adolpho_lisboa: buildMarket,
  teatro_amazonas: buildTheater,
  feira_manaus_moderna: (p, spec, ground) => {
    buildFair(p, spec, ground);
    buildSignPosts(p, spec, spec.solids.slice(4), ground);
  },
  igarape: (p, spec, ground) => {
    buildCreekHouses(p, spec, ground);
    buildSignPosts(p, spec, spec.solids.slice(3), ground);
  },
};

/** One texture for every sign: a row per landmark, in the order of MANAUS_LANDMARKS. */
export function createLandmarkSignTexture(): THREE.CanvasTexture {
  const { width, height } = SIGN_CELL;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height * MANAUS_LANDMARKS.length;
  const ctx = canvas.getContext('2d')!;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  MANAUS_LANDMARKS.forEach(({ signLines }, row) => {
    const top = row * height;
    ctx.fillStyle = '#143329';
    ctx.fillRect(0, top, width, height);
    ctx.strokeStyle = '#e5a93c';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, top + 8, width - 16, height - 16);
    ctx.fillStyle = '#fff6df';
    signLines.forEach((line, i) => {
      let size = 58;
      do {
        ctx.font = `bold ${size}px sans-serif`;
        size -= 2;
      } while (ctx.measureText(line).width > width - 48 && size > 20);
      ctx.fillText(line, width / 2, top + height * (i === 0 ? 0.31 : 0.71));
    });
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Both faces of a sign, readable from either side, on its row of the shared texture. */
function buildSignFaces(spec: LandmarkSpec, row: number, baseY: number): THREE.BufferGeometry[] {
  const [sx, sy, sz] = spec.signOffset;
  const rows = MANAUS_LANDMARKS.length;
  return [1, -1].map((side) => {
    const geo = new THREE.PlaneGeometry(SIGN_WIDTH, SIGN_HEIGHT);
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, (rows - 1 - row + uv.getY(i)) / rows);
    const { x, z } = landmarkToWorld(spec, sx, sz + side * 0.03);
    geo.rotateY(spec.yaw + (side === 1 ? 0 : Math.PI));
    geo.translate(x, baseY + sy, z);
    return geo;
  });
}

export interface ManausLandmarkHandles {
  /** Holds every landmark, so that an area loader can hide or drop them together. */
  group: THREE.Group;
  colliders: CircleCollider[];
  dispose: () => void;
}

/** Costs one draw call per landmark plus one for all the signs. */
export function buildManausLandmarks(
  scene: THREE.Scene,
  signTexture: THREE.Texture,
): ManausLandmarkHandles {
  const group = new THREE.Group();
  group.name = 'manaus_landmarks';
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const signMaterial = new THREE.MeshBasicMaterial({ map: signTexture });
  const signFaces: THREE.BufferGeometry[] = [];

  MANAUS_LANDMARKS.forEach((spec, row) => {
    // The floating port is measured from the water, everything else from the ground.
    const baseY = spec.decks.length > 0 ? 0 : getIslandHeightAt(...spec.pos).height;
    const ground: LocalGround = (x, z) => {
      const p = landmarkToWorld(spec, x, z);
      return getIslandHeightAt(p.x, p.z).height - baseY;
    };
    const parts = new PartList();
    BUILDERS[spec.id](parts, spec, ground);
    const mesh = new THREE.Mesh(parts.merge(), paint);
    mesh.name = `landmark_${spec.id}`;
    mesh.position.set(spec.pos[0], baseY, spec.pos[1]);
    mesh.rotation.y = spec.yaw;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    signFaces.push(...buildSignFaces(spec, row, baseY));
  });

  const signs = new THREE.Mesh(mergeGeometries(signFaces), signMaterial);
  signs.name = 'landmark_signs';
  signFaces.forEach((g) => g.dispose());
  group.add(signs);
  scene.add(group);

  return {
    group,
    colliders: keepInteractivePointsClear(MANAUS_LANDMARKS.flatMap(getLandmarkColliders)),
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      paint.dispose();
      signMaterial.dispose();
      signTexture.dispose();
    },
  };
}

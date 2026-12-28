import {
  BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, type Vector3,
} from 'three';
import {MeshBuilder, PAINT} from '../meshBuilder.ts';
import {CLOTHES, DARK_WOOD, MOSAIC_BLUE, MOSAIC_RED, SKINS, WHITE} from '../palette.ts';

const STRIDE_RATE = 5.2;
const STRAW = 0xe3c98a;

export interface Look {
  readonly shirt: number;
  readonly trousers: number;
  readonly skin: number;
  readonly hair?: number;
  readonly hasHat?: boolean;
  readonly hasApron?: boolean;
  readonly hasBackpack?: boolean;
}

export const PLAYER_LOOK: Look = {
  shirt: 0xf2a541, trousers: 0x2f6f63, skin: SKINS[1], hasBackpack: true, hasHat: true,
};
export const VENDOR_LOOK: Look = {
  shirt: MOSAIC_BLUE, trousers: 0x5b4636, skin: SKINS[4], hasApron: true, hasHat: true,
};

/** A person dressed from a number, always the same for the same number. */
export function variedLook(index: number): Look {
  return {
    shirt: CLOTHES[index % CLOTHES.length],
    trousers: [0x3b4a63, 0x5b4636, 0x42504a][index % 3],
    skin: SKINS[(index * 2) % SKINS.length],
    hair: [0x2a1c14, 0x16100d, 0x8c8781][index % 3],
    hasHat: index % 4 === 1,
  };
}

/** Torso, arms, head and accessories. Legs are apart so that they can swing. */
function bodyGeometry(look: Look): BufferGeometry {
  const {shirt, skin, hair = 0x2a1c14} = look;
  const builder = new MeshBuilder();
  builder.prism([0, 0.72, 0], 0.21, 0.26, 0.55, 8, shirt);
  builder.prism([0, 1.27, 0], 0.26, 0.09, 0.08, 8, shirt);
  for (const x of [-0.31, 0.31]) {
    builder.prism([x, 0.98, 0], 0.075, 0.09, 0.3, 6, shirt);
    builder.prism([x, 0.7, 0], 0.055, 0.065, 0.3, 6, skin);
  }
  builder.prism([0, 1.32, 0], 0.07, 0.07, 0.08, 6, skin);
  builder.prism([0, 1.38, 0], 0.13, 0.17, 0.12, 8, skin);
  builder.prism([0, 1.5, 0], 0.17, 0.14, 0.12, 8, skin);
  builder.dome([0, 1.53, -0.025], 0.18, 0.15, 3, 8, () => hair);
  for (const x of [-0.065, 0.065]) {
    builder.box([x, 1.49, 0.155], [0.035, 0.05, 0.02], hair);
  }
  if (look.hasHat) {
    builder.prism([0, 1.58, 0], 0.34, 0.32, 0.03, 10, STRAW);
    builder.prism([0, 1.61, 0], 0.19, 0.15, 0.13, 10, STRAW);
  }
  if (look.hasApron) builder.box([0, 0.55, 0.2], [0.36, 0.62, 0.06], WHITE);
  if (look.hasBackpack) builder.box([0, 0.82, -0.27], [0.34, 0.42, 0.2], MOSAIC_RED);
  return builder.geometry();
}

/** One leg hanging from the hip at the origin. */
function legGeometry(look: Look): BufferGeometry {
  const builder = new MeshBuilder();
  builder.prism([0, -0.72, 0], 0.075, 0.1, 0.74, 6, look.trousers);
  builder.box([0, -0.76, 0.05], [0.13, 0.08, 0.26], DARK_WOOD);
  return builder.geometry();
}

/** Dark disc that fades toward the rim, shared by everybody. */
const SHADOW_GEOMETRY = shadowGeometry();
const SHADOW_MATERIAL = new MeshBasicMaterial({
  color: new Color(0), vertexColors: true, transparent: true, depthWrite: false,
});

function shadowGeometry(): BufferGeometry {
  const steps = 14;
  const positions: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < steps; i++) {
    const [a, b] = [(Math.PI * 2 * i) / steps, (Math.PI * 2 * (i + 1)) / steps];
    positions.push(0, 0, 0, Math.cos(b) / 2, 0, Math.sin(b) / 2, Math.cos(a) / 2, 0, Math.sin(a) / 2);
    colors.push(0, 0, 0, 0.42, 0, 0, 0, 0, 0, 0, 0, 0);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 4));
  return geometry;
}

/** A person on screen: body, two legs that swing with the speed, and a soft shadow. */
export class Figure extends Group {
  private readonly body: Mesh;
  private readonly legs: readonly Mesh[];
  private phase = 0;
  private swing = 0;

  constructor(look: Look) {
    super();
    this.body = new Mesh(bodyGeometry(look), PAINT);
    const leg = legGeometry(look);
    this.legs = [-0.11, 0.11].map((x) => {
      const mesh = new Mesh(leg, PAINT);
      mesh.position.set(x, 0.78, 0);
      return mesh;
    });
    const shadow = new Mesh(SHADOW_GEOMETRY, SHADOW_MATERIAL);
    shadow.userData.isShared = true;
    shadow.position.y = 0.06;
    this.add(this.body, ...this.legs, shadow);
  }

  animate(delta: number, speed: number): void {
    this.phase = (this.phase + delta * speed * STRIDE_RATE) % (Math.PI * 2);
    const wanted = Math.min(0.75, speed * 0.35);
    this.swing += (wanted - this.swing) * Math.min(1, delta * 10);
    const angle = Math.sin(this.phase) * this.swing;
    this.legs[0].rotation.x = angle;
    this.legs[1].rotation.x = -angle;
    this.body.position.y = Math.abs(Math.cos(this.phase)) * this.swing * 0.05;
  }

  showWithin(distance: number, camera: Vector3): void {
    this.visible = this.position.distanceTo(camera) < distance;
  }
}

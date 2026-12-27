import * as THREE from 'three';
import {
  WORLD_BLOCKED_TRAILS,
  WORLD_FISHING_SPOTS,
  WORLD_FORAGE_SPOTS,
  WORLD_MARKET_STALLS,
} from '../data/worldData';
import type {
  BlockedTrailSpec,
  FishingSpotSpec,
  ForageSpotSpec,
  MarketStallSpec,
} from '../types/game';
import { boxColliders, type CircleCollider } from './collisionLogic';
import { getIslandHeightAt, type ProceduralTexturePack } from './proceduralAssets';
import { keepInteractivePointsClear } from './worldCollision';

export interface FishingSpotHandle {
  spec: FishingSpotSpec;
  group: THREE.Group;
  propRod: THREE.Mesh;
  rippleRing: THREE.Mesh;
  jumpingFish: THREE.Mesh;
  pos: THREE.Vector3;
}

export interface MarketStallHandle {
  spec: MarketStallSpec;
  group: THREE.Group;
  signLantern: THREE.Mesh;
  pos: THREE.Vector3;
}

export interface ForageSpotHandle {
  spec: ForageSpotSpec;
  group: THREE.Group;
  glowRing: THREE.Mesh;
  pos: THREE.Vector3;
  collected: boolean;
}

export interface BlockedTrailHandle {
  spec: BlockedTrailSpec;
  group: THREE.Group;
  pos: THREE.Vector3;
  cleared: boolean;
}

export interface TradeWorldHandles {
  fishingSpots: Map<string, FishingSpotHandle>;
  marketStalls: Map<string, MarketStallHandle>;
  forageSpots: Map<string, ForageSpotHandle>;
  blockedTrails: Map<string, BlockedTrailHandle>;
  /** Market stall counters, in world coordinates. */
  colliders: CircleCollider[];
  dispose: () => void;
}

export function buildTradeAndFishingWorld(
  scene: THREE.Scene,
  textures: ProceduralTexturePack,
): TradeWorldHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const fishingSpots = new Map<string, FishingSpotHandle>();
  const marketStalls = new Map<string, MarketStallHandle>();
  const forageSpots = new Map<string, ForageSpotHandle>();
  const blockedTrails = new Map<string, BlockedTrailHandle>();

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlanks,
    color: 0xc9965e,
    roughness: 0.8,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x56351c, roughness: 0.88 });
  const aquaMat = new THREE.MeshBasicMaterial({
    color: 0x5ff5e6,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const fishMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    metalness: 0.35,
    roughness: 0.35,
  });
  const goldGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffdf7a,
    emissive: 0xffb338,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });
  const awningColors = [0xc94d32, 0x267d6e, 0xd4962c, 0x29598a];
  const awningMats = awningColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }),
  );
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4e8d1, roughness: 0.82 });
  const acaiMat = new THREE.MeshStandardMaterial({ color: 0x451a57, roughness: 0.55 });
  const cupuacuMat = new THREE.MeshStandardMaterial({ color: 0x8a5828, roughness: 0.72 });
  const castanhaMat = new THREE.MeshStandardMaterial({ color: 0x6b3f1e, roughness: 0.78 });
  const orchidMat = new THREE.MeshStandardMaterial({
    color: 0xdf64c4,
    emissive: 0x8a2273,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });
  const resinMat = new THREE.MeshStandardMaterial({
    color: 0xf5cc62,
    emissive: 0xc48b1b,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xc26338,
    emissive: 0x662712,
    emissiveIntensity: 0.35,
    roughness: 0.5,
  });
  const thornVineMat = new THREE.MeshStandardMaterial({ color: 0x2a4f23, roughness: 0.9 });
  const thornTipMat = new THREE.MeshStandardMaterial({ color: 0x8c2e24, roughness: 0.7 });

  disposables.push(
    woodMat,
    darkWoodMat,
    aquaMat,
    fishMat,
    goldGlowMat,
    ...awningMats,
    creamMat,
    acaiMat,
    cupuacuMat,
    castanhaMat,
    orchidMat,
    resinMat,
    ceramicMat,
    thornVineMat,
    thornTipMat,
  );

  // ── 1. 8 Fishing Spots (Wooden fishing deck + fishing rod pole + water ripple + jumping fish) ──
  WORLD_FISHING_SPOTS.forEach((spec) => {
    const [fx, fz] = spec.pos;
    const h = Math.max(0.55, getIslandHeightAt(fx, fz).height);
    const group = new THREE.Group();
    group.position.set(fx, h, fz);

    // Small wooden fishing platform
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 2.2), woodMat);
    deck.position.y = 0.12;
    deck.receiveShadow = true;
    deck.castShadow = true;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.5, 6), darkWoodMat);
    post.position.set(-1.05, 0.75, -0.8);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), goldGlowMat);
    lantern.position.set(-1.05, 1.58, -0.8);

    // Leaning fishing rod visual cue
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 2.6, 6), darkWoodMat);
    rod.position.set(0.65, 1.15, 0.55);
    rod.rotation.z = -0.58;
    rod.rotation.x = 0.25;

    // Animated aqua water-ripple ring
    const rippleRing = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.45, 24), aquaMat);
    rippleRing.rotation.x = -Math.PI / 2;
    rippleRing.position.set(0.8, 0.06, 0.9);

    // Jumping miniature fish arc
    const jumpingFish = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 6), fishMat);
    jumpingFish.rotation.z = Math.PI / 2;
    jumpingFish.position.set(0.9, 0.25, 0.9);

    group.add(deck, post, lantern, rod, rippleRing, jumpingFish);
    scene.add(group);

    fishingSpots.set(spec.id, {
      spec,
      group,
      propRod: rod,
      rippleRing,
      jumpingFish,
      pos: new THREE.Vector3(fx, h, fz),
    });
  });

  // ── 2. 4 Port Feira Market Stalls (Colorful awnings + fruit/fish crates + lantern sign) ──
  WORLD_MARKET_STALLS.forEach((spec, idx) => {
    const [mx, mz] = spec.pos;
    const h = Math.max(0.7, getIslandHeightAt(mx, mz).height);
    const group = new THREE.Group();
    group.position.set(mx, h, mz);

    // Counter base
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 1.45), woodMat);
    counter.position.y = 0.52;
    counter.castShadow = true;
    counter.receiveShadow = true;

    // Four corner posts
    for (const px of [-1.55, 1.55]) {
      for (const pz of [-0.62, 0.62]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.55, 6), darkWoodMat);
        p.position.set(px, 1.28, pz);
        p.castShadow = true;
        group.add(p);
      }
    }

    // Striped canopy awning
    const awningPrimary = awningMats[idx % awningMats.length];
    for (let s = 0; s < 5; s++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.12, 2.05),
        s % 2 === 0 ? awningPrimary : creamMat,
      );
      strip.position.set(-1.52 + s * 0.76, 2.58, 0.05);
      strip.rotation.x = 0.12;
      strip.castShadow = true;
      group.add(strip);
    }

    // Display baskets on counter (fish crate + açaí + cupuaçu)
    const fishBasket = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.28, 10), fishMat);
    fishBasket.position.set(-0.95, 1.18, 0.15);
    const fruitBasket1 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), acaiMat);
    fruitBasket1.position.set(0.0, 1.18, 0.12);
    const fruitBasket2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), cupuacuMat);
    fruitBasket2.position.set(0.95, 1.18, 0.15);

    // Vendor silhouette behind stall
    const vendorBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.05, 10), awningPrimary);
    vendorBody.position.set(0, 0.58, -0.58);
    const vendorHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xc98a5b, roughness: 0.7 }),
    );
    vendorHead.position.set(0, 1.32, -0.58);

    // Warm golden beacon lantern hanging above stall
    const signLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goldGlowMat);
    signLantern.position.set(0, 3.05, 0.7);

    // Ground highlight ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.7, 2.05, 24),
      new THREE.MeshBasicMaterial({
        color: 0xe5a93c,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.05, 0.9);

    group.add(
      counter,
      fishBasket,
      fruitBasket1,
      fruitBasket2,
      vendorBody,
      vendorHead,
      signLantern,
      ring,
    );
    scene.add(group);

    marketStalls.set(spec.id, {
      spec,
      group,
      signLantern,
      pos: new THREE.Vector3(mx, h, mz),
    });
  });

  // ── 3. 8 Collectible Wild Fruits & Forest Relics ──
  WORLD_FORAGE_SPOTS.forEach((spec) => {
    const [fx, fz] = spec.pos;
    const h = Math.max(0.45, getIslandHeightAt(fx, fz).height);
    const group = new THREE.Group();
    group.position.set(fx, h, fz);

    const mat =
      spec.itemId === 'fruit_acai'
        ? acaiMat
        : spec.itemId === 'fruit_cupuacu'
          ? cupuacuMat
          : spec.itemId === 'fruit_castanha'
            ? castanhaMat
            : spec.itemId === 'forest_resina'
              ? resinMat
              : spec.itemId === 'forest_ceramica'
                ? ceramicMat
                : orchidMat;

    // 3 clustered items resting on a small leafy patch
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const orb = new THREE.Mesh(
        spec.itemId === 'forest_ceramica'
          ? new THREE.CylinderGeometry(0.22, 0.28, 0.48, 10)
          : new THREE.DodecahedronGeometry(0.26, 0),
        mat,
      );
      orb.position.set(Math.cos(ang) * 0.34, 0.34 + (i % 2) * 0.08, Math.sin(ang) * 0.34);
      orb.castShadow = true;
      group.add(orb);
    }

    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.95, 20),
      new THREE.MeshBasicMaterial({
        color: 0x7df0a2,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      }),
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = 0.05;
    group.add(glowRing);
    scene.add(group);

    forageSpots.set(spec.id, {
      spec,
      group,
      glowRing,
      pos: new THREE.Vector3(fx, h, fz),
      collected: false,
    });
  });

  // ── 4. 4 Blocked Thorny-Vine Trails (Cut open with Facão da Mata!) ──
  WORLD_BLOCKED_TRAILS.forEach((spec) => {
    const [tx, tz] = spec.pos;
    const h = Math.max(0.45, getIslandHeightAt(tx, tz).height);
    const group = new THREE.Group();
    group.position.set(tx, h, tz);

    // Dense arched wall of tangled vines + crimson thorns blocking a secret cache
    for (let i = 0; i < 7; i++) {
      const xOff = -1.6 + i * 0.54;
      const vine = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.16, 2.7 + (i % 2) * 0.5, 6),
        thornVineMat,
      );
      vine.position.set(xOff, 1.3, (i % 2 === 0 ? 1 : -1) * 0.18);
      vine.rotation.z = (i - 3) * 0.14;
      vine.castShadow = true;
      group.add(vine);

      const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 5), thornTipMat);
      thorn.position.set(xOff, 0.9 + (i % 3) * 0.45, 0.25);
      thorn.rotation.x = Math.PI / 2.2;
      group.add(thorn);
    }

    // Glowing rare orchid/ceramic treasure peeking right behind the vines!
    const rewardGlow = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      spec.rewardItemId === 'forest_orquidea' ? orchidMat : ceramicMat,
    );
    rewardGlow.position.set(0, 1.15, -0.55);
    group.add(rewardGlow);

    scene.add(group);

    blockedTrails.set(spec.id, {
      spec,
      group,
      pos: new THREE.Vector3(tx, h, tz),
      cleared: false,
    });
  });

  return {
    fishingSpots,
    marketStalls,
    forageSpots,
    blockedTrails,
    colliders: keepInteractivePointsClear(
      WORLD_MARKET_STALLS.flatMap(({ pos }) => boxColliders(pos[0], pos[1], 1.7, 0.75)),
    ),
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/** Pure 2D (x/z plane) collision helpers. No three.js, no engine state. */

export interface Point2 {
  x: number;
  z: number;
}

/** Solid vertical cylinder seen from above. */
export interface CircleCollider extends Point2 {
  r: number;
}

/** Area a body is allowed to stand on. `yaw` follows the three.js rotation.y convention. */
export type WalkZone =
  | { kind: 'circle'; x: number; z: number; r: number }
  | { kind: 'rect'; x: number; z: number; yaw: number; halfWidth: number; halfLength: number };

export interface CollisionWorld {
  colliders: readonly CircleCollider[];
  /** When present, the body must stay inside the union of these zones. */
  zones?: readonly WalkZone[];
  /** When present, the body must stay inside this axis-aligned box. */
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
}

/** Tolerance that keeps a body resting exactly on an edge from being pushed again. */
const CONTACT_EPSILON = 1e-6;
const MAX_ITERATIONS = 8;

/** Speed decay rate (1/s) while a surface blocks the whole intended movement. */
export const CONTACT_DRAG = 8;

/**
 * Covers an axis-aligned box with a row of circles along its longer side.
 * Corners stay slightly rounded, which helps bodies slide around them.
 */
export function boxColliders(x: number, z: number, halfX: number, halfZ: number): CircleCollider[] {
  const r = Math.min(halfX, halfZ);
  const reach = Math.max(halfX, halfZ) - r;
  const count = 1 + Math.ceil((2 * reach) / r);
  return Array.from({ length: count }, (_, i) => {
    const offset = count === 1 ? 0 : -reach + (2 * reach * i) / (count - 1);
    return halfX >= halfZ ? { x: x + offset, z, r } : { x, z: z + offset, r };
  });
}

/**
 * Covers a capsule with closely spaced circles. The long side is the local Z
 * axis turned by `yaw`; `halfLength` includes the round ends. An ellipse with
 * the same half axes fits inside.
 */
export function capsuleColliders(
  x: number,
  z: number,
  yaw: number,
  r: number,
  halfLength: number,
): CircleCollider[] {
  const reach = Math.max(0, halfLength - r);
  const count = 1 + Math.ceil((8 * reach) / r);
  return Array.from({ length: count }, (_, i) => {
    const along = count === 1 ? 0 : -reach + (2 * reach * i) / (count - 1);
    return { x: x + Math.sin(yaw) * along, z: z + Math.cos(yaw) * along, r };
  });
}

/** Covers a turned rectangle, such as a pier deck: a capsule plus its four corners. */
export function deckColliders(
  x: number,
  z: number,
  yaw: number,
  halfWidth: number,
  halfLength: number,
): CircleCollider[] {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const r = halfWidth * 0.3;
  const colliders = capsuleColliders(x, z, yaw, halfWidth, halfLength);
  for (const across of [r - halfWidth, halfWidth - r]) {
    for (const along of [r - halfLength, halfLength - r]) {
      colliders.push({ x: x + across * cos + along * sin, z: z - across * sin + along * cos, r });
    }
  }
  return colliders;
}

/** Closest point of the zone to `p` (returns `p` itself when already inside). */
function closestPointInZone(p: Point2, zone: WalkZone): Point2 {
  const dx = p.x - zone.x;
  const dz = p.z - zone.z;
  if (zone.kind === 'circle') {
    const dist = Math.hypot(dx, dz);
    if (dist <= zone.r + CONTACT_EPSILON) return p;
    return { x: zone.x + (dx / dist) * zone.r, z: zone.z + (dz / dist) * zone.r };
  }
  const sin = Math.sin(zone.yaw);
  const cos = Math.cos(zone.yaw);
  const across = dx * cos - dz * sin;
  const along = dx * sin + dz * cos;
  const a = Math.max(-zone.halfWidth, Math.min(zone.halfWidth, across));
  const l = Math.max(-zone.halfLength, Math.min(zone.halfLength, along));
  if (Math.abs(a - across) <= CONTACT_EPSILON && Math.abs(l - along) <= CONTACT_EPSILON) return p;
  return { x: zone.x + a * cos + l * sin, z: zone.z - a * sin + l * cos };
}

function confineToZones(p: Point2, zones: readonly WalkZone[]): Point2 {
  let best = p;
  let bestDist = Infinity;
  for (const zone of zones) {
    const q = closestPointInZone(p, zone);
    if (q === p) return p;
    const dist = Math.hypot(q.x - p.x, q.z - p.z);
    if (dist < bestDist) {
      bestDist = dist;
      best = q;
    }
  }
  return best;
}

/**
 * Moves a point to the nearest free spot. Only the penetrating component is
 * removed, so movement along a surface survives. `settled` is false when the
 * constraints contradict each other (e.g. a gap narrower than the body).
 */
export function resolvePoint(
  point: Point2,
  radius: number,
  world: CollisionWorld,
): Point2 & { settled: boolean } {
  let p: Point2 = { x: point.x, z: point.z };
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const before = p;
    for (const c of world.colliders) {
      const min = c.r + radius;
      const dx = p.x - c.x;
      const dz = p.z - c.z;
      if (Math.abs(dx) >= min || Math.abs(dz) >= min) continue;
      const dist = Math.hypot(dx, dz);
      if (dist >= min - CONTACT_EPSILON) continue;
      // Dead center has no outward direction: any fixed one works.
      const nx = dist > CONTACT_EPSILON ? dx / dist : 1;
      const nz = dist > CONTACT_EPSILON ? dz / dist : 0;
      p = { x: c.x + nx * min, z: c.z + nz * min };
    }
    if (world.zones) p = confineToZones(p, world.zones);
    if (world.bounds) {
      const x = Math.max(world.bounds.minX, Math.min(world.bounds.maxX, p.x));
      const z = Math.max(world.bounds.minZ, Math.min(world.bounds.maxZ, p.z));
      if (x !== p.x || z !== p.z) p = { x, z };
    }
    if (p === before) return { x: p.x, z: p.z, settled: true };
  }
  return { x: p.x, z: p.z, settled: false };
}

/** True when a body can stand at `point` without being pushed. */
export function isPointFree(point: Point2, radius: number, world: CollisionWorld): boolean {
  const res = resolvePoint(point, radius, world);
  return res.settled && res.x === point.x && res.z === point.z;
}

/**
 * Moves a body from `from` toward `to`, sliding along whatever it touches.
 * The path is split into steps of at most `maxStep`, so a long frame cannot
 * jump over a collider wider than that.
 */
export function moveWithCollisions(
  from: Point2,
  to: Point2,
  radius: number,
  world: CollisionWorld,
  maxStep: number,
): Point2 {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / maxStep));
  let cur: Point2 = { x: from.x, z: from.z };
  for (let i = 0; i < steps; i++) {
    const next = resolvePoint({ x: cur.x + dx / steps, z: cur.z + dz / steps }, radius, world);
    // Wedged in a gap that is too narrow: stay on the last free spot.
    if (!next.settled && isPointFree(cur, radius, world)) break;
    cur = { x: next.x, z: next.z };
  }
  return cur;
}

/** Share (0..1) of the intended movement that obstacles removed. */
export function blockedFraction(from: Point2, intended: Point2, actual: Point2): number {
  const ix = intended.x - from.x;
  const iz = intended.z - from.z;
  const lenSq = ix * ix + iz * iz;
  if (lenSq < 1e-10) return 0;
  const progress = ((actual.x - from.x) * ix + (actual.z - from.z) * iz) / lenSq;
  return Math.max(0, Math.min(1, 1 - progress));
}

/** Frame-rate independent speed loss: grazing barely slows, head-on nearly stops. */
export function applyContactDrag(speed: number, blocked: number, dt: number): number {
  return speed * Math.exp(-CONTACT_DRAG * blocked * dt);
}

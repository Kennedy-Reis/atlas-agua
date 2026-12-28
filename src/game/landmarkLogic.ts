import {
  MANAUS_LANDMARKS,
  type LandmarkId,
  type LandmarkRect,
  type LandmarkSpec,
} from '../data/manausLandmarks';
import { deckColliders, type CircleCollider, type Point2, type WalkZone } from './collisionLogic';

/** Turns a point of a landmark's local frame into world coordinates. */
export function landmarkToWorld({ pos, yaw }: LandmarkSpec, x: number, z: number): Point2 {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return { x: pos[0] + x * cos + z * sin, z: pos[1] - x * sin + z * cos };
}

export function getLandmark(id: LandmarkId): LandmarkSpec {
  return MANAUS_LANDMARKS.find((l) => l.id === id)!;
}

export function getLandmarkInteractPoint(landmark: LandmarkSpec): Point2 {
  return landmarkToWorld(landmark, landmark.interact.x, landmark.interact.z);
}

/** Nearest landmark that offers its visit at this point. */
export function findLandmarkInReach(p: Point2): LandmarkSpec | null {
  let best: LandmarkSpec | null = null;
  let bestDist = Infinity;
  for (const landmark of MANAUS_LANDMARKS) {
    const spot = getLandmarkInteractPoint(landmark);
    const dist = Math.hypot(p.x - spot.x, p.z - spot.z);
    if (dist < landmark.interact.range && dist < bestDist) {
      best = landmark;
      bestDist = dist;
    }
  }
  return best;
}

function rectColliders(landmark: LandmarkSpec, rect: LandmarkRect): CircleCollider[] {
  const { x, z } = landmarkToWorld(landmark, rect.x, rect.z);
  // deckColliders expects the long side along its own z axis.
  return rect.halfX > rect.halfZ
    ? deckColliders(x, z, landmark.yaw + Math.PI / 2, rect.halfZ, rect.halfX)
    : deckColliders(x, z, landmark.yaw, rect.halfX, rect.halfZ);
}

/** What stops the player on foot. */
export function getLandmarkColliders(landmark: LandmarkSpec): CircleCollider[] {
  return landmark.solids.flatMap((rect) => rectColliders(landmark, rect));
}

/** What stops the boat: everything standing in the water. */
export function getLandmarkBoatColliders(): CircleCollider[] {
  return MANAUS_LANDMARKS.flatMap((l) =>
    [...l.decks, ...l.moorings].flatMap((rect) => rectColliders(l, rect)),
  );
}

/** Decks over the water, shrunk so that the whole body stays on them. */
export function getLandmarkWalkZones(bodyRadius: number): WalkZone[] {
  return MANAUS_LANDMARKS.flatMap((l) =>
    l.decks.map((rect): WalkZone => ({
      kind: 'rect',
      ...landmarkToWorld(l, rect.x, rect.z),
      yaw: l.yaw,
      halfWidth: rect.halfX - bodyRadius,
      halfLength: rect.halfZ - bodyRadius,
    })),
  );
}

/** True where scattered trees and boulders would grow into a landmark or its entrance. */
export function isNearLandmark(x: number, z: number, margin: number): boolean {
  return MANAUS_LANDMARKS.some((l) => {
    const spot = getLandmarkInteractPoint(l);
    if (Math.hypot(x - spot.x, z - spot.z) < margin) return true;
    const sin = Math.sin(l.yaw);
    const cos = Math.cos(l.yaw);
    const dx = x - l.pos[0];
    const dz = z - l.pos[1];
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;
    return [...l.solids, ...l.decks].some(
      (r) =>
        Math.hypot(
          Math.max(0, Math.abs(localX - r.x) - r.halfX),
          Math.max(0, Math.abs(localZ - r.z) - r.halfZ),
        ) < margin,
    );
  });
}

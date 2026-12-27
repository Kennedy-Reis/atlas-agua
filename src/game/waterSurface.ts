/** River surface shared by the water shader and everything that floats on it. No three.js. */

interface Wave {
  amplitude: number;
  /** Wave vector and angular speed, in radians per world unit and per second. */
  kx: number;
  kz: number;
  speed: number;
  phase: number;
}

const WAVES: readonly Wave[] = [
  { amplitude: 0.14, kx: 0.075, kz: 0.03, speed: 1.5, phase: 0 },
  { amplitude: 0.11, kx: -0.04, kz: 0.095, speed: -1.2, phase: Math.PI / 2 },
  { amplitude: 0.08, kx: 0.05, kz: -0.06, speed: 0.85, phase: 0 },
];

/** Height of the visible water at a world position; `time` is the shader's uTime. */
export function waterHeightAt(x: number, z: number, time: number): number {
  let height = 0;
  for (const w of WAVES) {
    height += w.amplitude * Math.sin(x * w.kx + z * w.kz + time * w.speed + w.phase);
  }
  return height;
}

/** The same sum as a GLSL expression over `wp` (world position) and `uTime`. */
export const WATER_HEIGHT_GLSL = WAVES.map(
  (w) =>
    `${w.amplitude.toFixed(4)} * sin(wp.x * ${w.kx.toFixed(4)} + wp.z * ${w.kz.toFixed(4)}` +
    ` + uTime * ${w.speed.toFixed(4)} + ${w.phase.toFixed(4)})`,
).join(' + ');

/** How far the boat model sinks so that the propeller works under water. */
const BOAT_SINK = 0.15;
/** Distances from the boat center at which the hull rests on the water. */
const HALF_LENGTH = 2.4;
const HALF_WIDTH = 1.3;
/** Speed at which the bow trim and the planing lift are complete. */
const PLANING_SPEED = 28;

export interface FloatingPose {
  y: number;
  /** Rotation about the boat's own X axis; negative lifts the bow (+Z). */
  pitch: number;
  /** Rotation about the boat's own Z axis; positive lifts the +X side. */
  roll: number;
}

/**
 * Pose of the boat on the waves: it follows the water under bow, stern and
 * sides, plus a light chop and the bow lift that comes with speed. The angles
 * are local to the hull, so they need the 'YXZ' rotation order.
 */
export function getBoatPose(
  boat: { x: number; z: number; yaw: number; speed: number; turnTilt: number },
  time: number,
): FloatingPose {
  const { x, z } = boat;
  const sin = Math.sin(boat.yaw);
  const cos = Math.cos(boat.yaw);
  const bow = waterHeightAt(x + sin * HALF_LENGTH, z + cos * HALF_LENGTH, time);
  const stern = waterHeightAt(x - sin * HALF_LENGTH, z - cos * HALF_LENGTH, time);
  const plusX = waterHeightAt(x + cos * HALF_WIDTH, z - sin * HALF_WIDTH, time);
  const minusX = waterHeightAt(x - cos * HALF_WIDTH, z + sin * HALF_WIDTH, time);
  const planing = Math.max(-0.5, Math.min(1.2, boat.speed / PLANING_SPEED));
  const chop = 1 + Math.abs(planing) * 0.5;
  return {
    y:
      (bow + stern + plusX + minusX) / 4 -
      BOAT_SINK +
      Math.sin(time * 2.1) * 0.03 * chop +
      Math.max(0, planing) * 0.06,
    pitch:
      Math.atan2(stern - bow, 2 * HALF_LENGTH) +
      Math.cos(time * 1.7) * 0.015 * chop -
      planing * 0.09,
    roll:
      Math.atan2(plusX - minusX, 2 * HALF_WIDTH) + Math.sin(time * 1.3) * 0.02 * chop + boat.turnTilt,
  };
}

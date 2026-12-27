/** Pure follow-camera math. No three.js, no engine state. */

export interface Point3 {
  x: number;
  y: number;
  z: number;
}

/** What the camera follows this frame. */
export interface FollowTarget {
  /** Point the camera orbits around and looks at. */
  focus: Point3;
  /** Direction (rotation.y convention) the camera looks toward by default. */
  baseYaw: number;
  /** Default elevation above the horizon, in radians. */
  basePitch: number;
  distance: number;
}

/** Low enough to see the canopy, high enough to stay above the ground and water. */
export const MIN_PITCH = 0.08;
/** Stops well before straight down, where "forward" would lose its meaning. */
export const MAX_PITCH = 1.15;

export const YAW_PER_PIXEL = 0.0055;
export const PITCH_PER_PIXEL = 0.004;

/** Smoothing rates (1/s). */
const FOCUS_RATE = 7.5;
const DISTANCE_RATE = 6;
/** How fast the camera swings behind a turning boat. */
const BASE_RATE = 4.8;
/** The player's own drag must feel direct: 90% in about 0.16 s. */
const ORBIT_RATE = 14;

/** Wraps an angle to [-PI, PI). */
export function wrapAngle(angle: number): number {
  const turn = Math.PI * 2;
  return ((((angle + Math.PI) % turn) + turn) % turn) - Math.PI;
}

export function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/** Like `damp`, but always turns through the shortest arc. */
export function dampAngle(current: number, target: number, rate: number, dt: number): number {
  return current + wrapAngle(target - current) * (1 - Math.exp(-rate * dt));
}

export function clampPitch(pitch: number): number {
  return Math.max(MIN_PITCH, Math.min(MAX_PITCH, pitch));
}

/**
 * Orbit camera that smooths angles and distance instead of the final position,
 * so it keeps its distance during large turns.
 *
 * The view chosen by the player is an offset from the default one and is never
 * undone automatically: on foot it is absolute, on the boat it turns with the
 * hull. Only `resetView` (boarding, docking, retrying, loading a save) clears it.
 */
export class FollowCameraRig {
  readonly position: Point3 = { x: 0, y: 0, z: 0 };
  readonly focus: Point3 = { x: 0, y: 0, z: 0 };

  private orbitYawGoal = 0;
  private orbitPitchGoal = 0;
  private orbitYaw = 0;
  private orbitPitch = 0;
  private baseYaw = 0;
  private basePitch = 0;
  private distance = 1;

  /** Direction the camera currently looks toward. */
  get yaw(): number {
    return this.baseYaw + this.orbitYaw;
  }

  get pitch(): number {
    return this.basePitch + this.orbitPitch;
  }

  rotate(deltaYaw: number, deltaPitch: number): void {
    this.orbitYawGoal += deltaYaw;
    this.orbitPitchGoal += deltaPitch;
  }

  /** Applies a drag in pixels: right turns the view right, down raises the camera. */
  drag(dx: number, dy: number): void {
    this.rotate(-dx * YAW_PER_PIXEL, dy * PITCH_PER_PIXEL);
  }

  resetView(): void {
    this.orbitYawGoal = 0;
    this.orbitPitchGoal = 0;
    // Drop full turns so the camera does not unwind them on the way back.
    this.orbitYaw = wrapAngle(this.orbitYaw);
  }

  /** Adopts a camera placed by someone else (title screen, fishing) without a jump. */
  syncFrom(position: Point3, focus: Point3): void {
    const dx = focus.x - position.x;
    const dz = focus.z - position.z;
    const drop = position.y - focus.y;
    const flat = Math.hypot(dx, dz);
    Object.assign(this.focus, { x: focus.x, y: focus.y, z: focus.z });
    Object.assign(this.position, { x: position.x, y: position.y, z: position.z });
    this.distance = Math.hypot(flat, drop);
    this.baseYaw = Math.atan2(dx, dz) - this.orbitYaw;
    this.basePitch = Math.atan2(drop, flat) - this.orbitPitch;
  }

  update(target: FollowTarget, dt: number): void {
    // Clamping the goal itself means dragging past a limit leaves no slack to undo.
    this.orbitPitchGoal = clampPitch(target.basePitch + this.orbitPitchGoal) - target.basePitch;

    this.baseYaw = dampAngle(this.baseYaw, target.baseYaw, BASE_RATE, dt);
    this.basePitch = damp(this.basePitch, target.basePitch, BASE_RATE, dt);
    this.orbitYaw = damp(this.orbitYaw, this.orbitYawGoal, ORBIT_RATE, dt);
    this.orbitPitch = damp(this.orbitPitch, this.orbitPitchGoal, ORBIT_RATE, dt);
    this.distance = damp(this.distance, target.distance, DISTANCE_RATE, dt);
    this.focus.x = damp(this.focus.x, target.focus.x, FOCUS_RATE, dt);
    this.focus.y = damp(this.focus.y, target.focus.y, FOCUS_RATE, dt);
    this.focus.z = damp(this.focus.z, target.focus.z, FOCUS_RATE, dt);

    const flat = Math.cos(this.pitch) * this.distance;
    this.position.x = this.focus.x - Math.sin(this.yaw) * flat;
    this.position.y = this.focus.y + Math.sin(this.pitch) * this.distance;
    this.position.z = this.focus.z - Math.cos(this.yaw) * flat;
  }
}

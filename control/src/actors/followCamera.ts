import {PerspectiveCamera, type Vector3} from 'three';
import {VIEW_DISTANCE} from '../world/baseWorld.ts';
import {wrapAngle} from './angles.ts';
import {clearDistance} from './walking.ts';

const MIN_PITCH = -1.05;
const MAX_PITCH = 0.12;
const DEFAULT_PITCH = -0.22;
const EYE_HEIGHT = 1.55;
const DISTANCE = 6.2;
const DISTANCE_ABOARD = 7.5;
const DRAG_RATE = 0.0052;
/** Walking does not turn the camera for this many seconds after a drag. */
const HOLD_AFTER_DRAG = 1.6;

/** Orbits the player. Dragging turns it; walking brings it slowly behind. */
export class FollowCamera extends PerspectiveCamera {
  yaw = 0;
  pitch = DEFAULT_PITCH;
  private hold = 0;

  constructor() {
    super(62, 1, 0.15, VIEW_DISTANCE + 40);
    this.rotation.order = 'YXZ';
  }

  drag(dx: number, dy: number): void {
    this.yaw = wrapAngle(this.yaw - dx * DRAG_RATE);
    this.pitch = Math.min(MAX_PITCH, Math.max(MIN_PITCH, this.pitch - dy * DRAG_RATE));
    this.hold = HOLD_AFTER_DRAG;
  }

  /** Turns toward the back of a player who walks sideways, never toward the camera. */
  followHeading(heading: number, amount: number): void {
    const difference = wrapAngle(heading + Math.PI - this.yaw);
    if (this.hold > 0 || Math.abs(difference) > 2.4) return;
    this.yaw = wrapAngle(this.yaw + difference * Math.min(1, amount * 0.9));
  }

  snapBehind(heading: number, pitch = DEFAULT_PITCH): void {
    this.yaw = wrapAngle(heading + Math.PI);
    this.pitch = pitch;
  }

  follow(player: Vector3, aboard: boolean, delta: number): void {
    this.hold = Math.max(0, this.hold - delta);
    const flat = Math.cos(this.pitch);
    const back = [
      Math.sin(this.yaw) * flat, -Math.sin(this.pitch), Math.cos(this.yaw) * flat,
    ] as const;
    const eyeY = player.y + EYE_HEIGHT;
    const wanted = aboard ? DISTANCE_ABOARD : DISTANCE;
    const distance = clearDistance([player.x, eyeY, player.z], back, wanted);
    this.position.set(
      player.x + back[0] * distance, eyeY + back[1] * distance, player.z + back[2] * distance,
    );
    this.rotation.set(this.pitch, this.yaw, 0);
  }
}

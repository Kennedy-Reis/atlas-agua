import {
  DECK_SPOT, DECK_Y, EMBARK_RANGE, PIER_SPOT, SPAWN, SPAWN_YAW, heightAt, type Point, type Spot,
} from '../layout.ts';
import {turnToward} from './angles.ts';
import {Figure, PLAYER_LOOK} from './figure.ts';
import type {FollowCamera} from './followCamera.ts';
import {slide} from './walking.ts';

const SPEED = 5.2;
const ACCELERATION = 26;
const TURN_RATE = 11;

/** The explorer: walks relative to the camera with the keyboard or the joystick. */
export class Player extends Figure {
  aboard = false;
  private velocity: Spot = [0, 0];

  constructor(private readonly camera: FollowCamera) {
    super(PLAYER_LOOK);
    this.teleport(SPAWN, SPAWN_YAW);
  }

  get spot(): Spot {
    return [this.position.x, this.position.z];
  }

  get canEmbark(): boolean {
    const [x, , z] = PIER_SPOT;
    return !this.aboard && Math.hypot(this.position.x - x, this.position.z - z) <= EMBARK_RANGE;
  }

  /** `wanted`: x to the right, y toward the camera, length up to 1. */
  step(delta: number, [wantedX, wantedY]: Spot): void {
    const [sin, cos] = [Math.sin(this.camera.yaw), Math.cos(this.camera.yaw)];
    const direction: Spot = [wantedX * cos + wantedY * sin, wantedY * cos - wantedX * sin];
    this.velocity = approach(
      this.velocity, [direction[0] * SPEED, direction[1] * SPEED], ACCELERATION * delta,
    );
    const from = this.spot;
    const [x, z] = slide(from, this.velocity[0] * delta, this.velocity[1] * delta, this.aboard);
    this.position.set(x, this.aboard ? DECK_Y : heightAt([x, z]), z);
    // Walls take away the speed toward them.
    this.velocity = [(x - from[0]) / delta, (z - from[1]) / delta];
    const speed = Math.hypot(...this.velocity);
    if (speed > 0.3 && Math.hypot(wantedX, wantedY) > 0) {
      const heading = Math.atan2(direction[0], direction[1]);
      this.rotation.y = turnToward(this.rotation.y, heading, Math.min(1, delta * TURN_RATE));
      this.camera.followHeading(heading, delta * Math.hypot(wantedX, wantedY));
    }
    this.animate(delta, speed * 0.6);
  }

  setAboard(aboard: boolean): void {
    this.aboard = aboard;
    if (aboard) this.teleport(DECK_SPOT, Math.PI / 2);
    else this.teleport(PIER_SPOT, Math.PI);
  }

  teleport(to: Point, yaw: number, pitch?: number): void {
    this.position.set(...to);
    this.velocity = [0, 0];
    this.rotation.y = yaw;
    this.camera.snapBehind(yaw, pitch);
  }
}

function approach(from: Spot, to: Spot, step: number): Spot {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
  const distance = Math.hypot(dx, dz);
  if (distance <= step) return to;
  return [from[0] + (dx / distance) * step, from[1] + (dz / distance) * step];
}

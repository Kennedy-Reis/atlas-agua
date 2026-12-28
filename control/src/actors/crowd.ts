import {Group, type Vector3} from 'three';
import {WAYPOINTS, type Spot} from '../layout.ts';
import {DETAIL_DISTANCE} from '../world/chunks.ts';
import {Figure, variedLook} from './figure.ts';
import {Walker, distanceBetween, openNodes} from './walker.ts';

export const PEOPLE = 10;

/** People walking on the streets of the open chunks. */
export class Crowd extends Group {
  private walkers: Walker[] = [];
  private figures: Figure[] = [];
  private speeds: number[] = [];

  setOpenChunks(openChunks: readonly number[], player: Spot): void {
    if (openChunks.length === 0) return;
    if (this.walkers.length === 0) {
      for (let i = 0; i < PEOPLE; i++) {
        this.walkers.push(new Walker(100 + i, farNode(openChunks, player, i, 6), openChunks));
        this.figures.push(new Figure(variedLook(i)));
        this.speeds.push(0);
      }
      this.add(...this.figures);
      return;
    }
    this.walkers.forEach((walker, i) => {
      if (!walker.setOpenChunks(openChunks)) {
        walker.place(farNode(openChunks, player, i, 24), openChunks);
      }
    });
  }

  step(delta: number, player: Spot, camera: Vector3): void {
    const places = [player, ...this.walkers.map((walker) => walker.position)];
    this.walkers.forEach((walker, i) => {
      const before = walker.position;
      walker.step(delta, places);
      const speed = distanceBetween(before, walker.position) / Math.max(delta, 0.001);
      this.speeds[i] += (speed - this.speeds[i]) * Math.min(1, delta * 8);
      const figure = this.figures[i];
      figure.position.set(walker.position[0], 0.03, walker.position[1]);
      figure.rotation.y = walker.yaw;
      figure.animate(delta, this.speeds[i]);
      figure.showWithin(DETAIL_DISTANCE, camera);
    });
  }
}

/** A node away from the player, so that nobody appears in plain sight. */
function farNode(
  openChunks: readonly number[], player: Spot, index: number, minimum: number,
): number {
  const nodes = openNodes(openChunks);
  const turned = nodes.map((_, offset) => nodes[(index * 3 + offset) % nodes.length]);
  return turned.find((node) => distanceBetween(WAYPOINTS[node], player) >= minimum) ?? nodes[0];
}

/**
 * People on the streets: a waypoint graph and the movement of one person, with
 * the numbers of godot/src/rules/npc_walker.gd. No scene objects here.
 */
import {STOPS, STREETS, WAYPOINTS, chunkAt, type Spot} from '../layout.ts';
import {turnToward} from './angles.ts';

const REACH = 0.25;
const KEEP_RIGHT = 0.55;
const DODGE = 0.75;
/** Distance from the middle of the street that is never exceeded. */
const MAX_SIDESTEP = 1.3;
const PERSONAL_SPACE = 1.7;
const TURN_RATE = 7;

const NEIGHBOURS: readonly number[][] = WAYPOINTS.map((_, node) =>
  STREETS.filter((street) => street.includes(node)).map(([a, b]) => (a === node ? b : a)),
);

export function openNodes(openChunks: readonly number[]): number[] {
  return WAYPOINTS.map((_, node) => node).filter((node) => isOpen(node, openChunks));
}

function isOpen(node: number, openChunks: readonly number[]): boolean {
  return openChunks.includes(chunkAt(WAYPOINTS[node][1]));
}

export function distanceBetween(a: Spot, b: Spot): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** Shortest walk between two nodes, both included; empty when unreachable. */
export function route(from: number, to: number, openChunks: readonly number[]): number[] {
  const best = new Map<number, {length: number; path: number[]}>([[from, {length: 0, path: [from]}]]);
  const waiting = new Set([from]);
  while (waiting.size > 0) {
    const node = [...waiting].reduce((a, b) => (best.get(a)!.length <= best.get(b)!.length ? a : b));
    waiting.delete(node);
    const {length, path} = best.get(node)!;
    if (node === to) return path;
    for (const next of NEIGHBOURS[node]) {
      const total = length + distanceBetween(WAYPOINTS[node], WAYPOINTS[next]);
      if (!isOpen(next, openChunks) || total >= (best.get(next)?.length ?? Infinity)) continue;
      best.set(next, {length: total, path: [...path, next]});
      waiting.add(next);
    }
  }
  return [];
}

/** Small seeded generator (mulberry32), so that every visit has the same people. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export class Walker {
  position: Spot = [0, 0];
  yaw = 0;
  private readonly random: () => number;
  private readonly speed: number;
  private openChunks: readonly number[] = [];
  private path: number[] = [];
  private from = 0;
  private restLeft = 0;
  private side = KEEP_RIGHT;
  /** Point on the line between two nodes, without the sidestep. */
  private onLine: Spot = [0, 0];

  constructor(seed: number, node: number, openChunks: readonly number[]) {
    this.random = seeded(seed);
    this.speed = 1.1 + this.random() * 0.6;
    this.place(node, openChunks);
  }

  /** Puts the person on a node and forgets the old route. */
  place(node: number, openChunks: readonly number[]): void {
    this.openChunks = openChunks;
    this.from = node;
    this.onLine = WAYPOINTS[node];
    this.position = this.onLine;
    this.path = [];
    this.restLeft = 0;
  }

  /** Chunks changed. Returns false when this person stood on ground that is gone. */
  setOpenChunks(openChunks: readonly number[]): boolean {
    this.openChunks = openChunks;
    if (!openChunks.includes(chunkAt(this.position[1])) || !isOpen(this.from, openChunks)) {
      return false;
    }
    if (this.path.some((node) => !isOpen(node, openChunks))) this.path = [this.from];
    return true;
  }

  step(delta: number, others: readonly Spot[]): void {
    if (this.restLeft > 0) {
      this.restLeft -= delta;
      return;
    }
    if (this.path.length === 0) this.chooseRoute();
    if (this.path.length === 0) return;
    const target = WAYPOINTS[this.path[0]];
    const left = distanceBetween(this.onLine, target);
    const direction: Spot =
      left > 0 ? [(target[0] - this.onLine[0]) / left, (target[1] - this.onLine[1]) / left] : [0, 0];
    const right: Spot = [-direction[1], direction[0]];
    const [side, pace] = this.crowdAhead(direction, right, others);
    this.side += Math.max(-delta * 1.5, Math.min(delta * 1.5, side - this.side));
    this.onLine = moveToward(this.onLine, target, this.speed * pace * delta);
    const goal: Spot = [
      this.onLine[0] + right[0] * this.side, this.onLine[1] + right[1] * this.side,
    ];
    // A little faster than the lane point, to catch up with it after a corner.
    const before = this.position;
    this.position = moveToward(before, goal, this.speed * 1.4 * delta);
    const [dx, dz] = [this.position[0] - before[0], this.position[1] - before[1]];
    if (Math.hypot(dx, dz) > 0.0005) {
      this.yaw = turnToward(this.yaw, Math.atan2(dx, dz), Math.min(1, delta * TURN_RATE));
    }
    if (distanceBetween(this.onLine, target) < REACH) this.arrive();
  }

  /** Wanted sidestep and speed factor. */
  private crowdAhead(direction: Spot, right: Spot, others: readonly Spot[]): Spot {
    for (const other of others) {
      const offset: Spot = [other[0] - this.position[0], other[1] - this.position[1]];
      const distance = Math.hypot(...offset);
      const ahead = offset[0] * direction[0] + offset[1] * direction[1];
      if (distance > PERSONAL_SPACE || distance < 0.001 || ahead <= 0) continue;
      const isOnRight = offset[0] * right[0] + offset[1] * right[1] > 0;
      return [isOnRight ? -DODGE : Math.min(MAX_SIDESTEP, DODGE + KEEP_RIGHT), 0.6];
    }
    return [KEEP_RIGHT, 1];
  }

  private arrive(): void {
    this.from = this.path.shift()!;
    if (this.path.length === 0 && STOPS.includes(this.from)) {
      this.restLeft = 2.5 + this.random() * 3.5;
    }
  }

  private chooseRoute(): void {
    const nodes = openNodes(this.openChunks);
    for (let attempt = 0; attempt < 4; attempt++) {
      const goal = nodes[Math.floor(this.random() * nodes.length)];
      // Half of the walks end at a stall or landmark.
      if (!STOPS.includes(goal) && this.random() < 0.5) continue;
      const found = route(this.from, goal, this.openChunks);
      if (found.length > 1) {
        this.path = found.slice(1);
        return;
      }
    }
  }
}

function moveToward(from: Spot, to: Spot, step: number): Spot {
  const distance = distanceBetween(from, to);
  if (distance <= step) return to;
  const share = step / distance;
  return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

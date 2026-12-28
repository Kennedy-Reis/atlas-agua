import {Group, Mesh, type Scene, type Vector3} from 'three';
import {Figure, VENDOR_LOOK} from '../actors/figure.ts';
import {
  BLOCKS_INLAND, BLOCKS_WATERFRONT, CHUNK_NAMES, CHUNK_WATERFRONT, VENDOR, chunkAt, wantsChunk,
  type Rect,
} from '../layout.ts';
import {MeshBuilder} from '../meshBuilder.ts';
import type {BaseWorld} from './baseWorld.ts';
import {fairSteps} from './fair.ts';
import {marketSteps} from './market.ts';
import {addBoatName, paintHull, paintPier, paintSuperstructure} from './port.ts';
import {SignLabel} from './signs.ts';
import {houseSteps, paintCustomsHouse, paintMonument, propSteps, signSteps} from './streets.ts';
import {theatreSteps} from './theatre.ts';

/** Building time allowed per frame. A 60 fps frame has about 16.7 ms. */
const FRAME_BUDGET_MS = 4;
/** Signs disappear beyond this distance, as in the "Alta" level of the Godot scene. */
export const DETAIL_DISTANCE = 130;

type Steps = (() => void)[];

/** One part of the map, built a few steps per frame. */
class MapChunk {
  readonly group = new Group();
  readonly total: number;
  private readonly steps: Steps = [];
  private boatUpper: Mesh | null = null;

  constructor(readonly id: number) {
    if (id === CHUNK_WATERFRONT) this.planWaterfront();
    else this.planInland();
    this.total = this.steps.length;
  }

  get isReady(): boolean {
    return this.steps.length === 0;
  }

  get progress(): number {
    return 1 - this.steps.length / this.total;
  }

  /** Runs steps for about `budget` milliseconds. */
  work(budget: number): void {
    const started = performance.now();
    do {
      this.steps.shift()?.();
    } while (!this.isReady && performance.now() - started < budget);
  }

  /** Shows the lower deck from above while the player is aboard. */
  setBoatOpen(open: boolean): void {
    if (this.boatUpper !== null) this.boatUpper.visible = !open;
  }

  updateDetail(camera: Vector3): void {
    for (const child of this.group.children) {
      if (child instanceof SignLabel) {
        child.visible = child.position.distanceTo(camera) < DETAIL_DISTANCE;
      }
    }
  }

  /** The browser never frees geometry and textures of the graphics card by itself. */
  dispose(): void {
    this.group.traverse((node) => {
      if (node instanceof SignLabel) node.dispose();
      else if (node instanceof Mesh && !node.userData.isShared) node.geometry.dispose();
    });
    this.group.removeFromParent();
  }

  private planWaterfront(): void {
    this.planMesh('Market', (builder) => marketSteps(builder, this.group));
    this.planMesh('Fair', (builder) => fairSteps(builder, this.group));
    this.planMesh('Pier', (builder) => [() => paintPier(builder, this.group)]);
    this.planMesh('BoatHull', (builder) => [() => paintHull(builder)]);
    this.planMesh('BoatUpper', (builder) => [() => paintSuperstructure(builder)], (mesh) => {
      this.boatUpper = mesh;
    });
    this.steps.push(() => addBoatName(this.group));
    this.steps.push(() => {
      const vendor = new Figure(VENDOR_LOOK);
      vendor.position.set(VENDOR[0], 0, VENDOR[1]);
      this.group.add(vendor);
    });
    this.planMesh('CustomsHouse', (builder) => [() => paintCustomsHouse(builder)]);
    this.planStreets(BLOCKS_WATERFRONT);
  }

  private planInland(): void {
    this.planMesh('Theatre', (builder) => theatreSteps(builder, this.group));
    this.planMesh('Monument', (builder) => [() => paintMonument(builder)]);
    this.planStreets(BLOCKS_INLAND);
  }

  private planStreets(blocks: readonly Rect[]): void {
    blocks.forEach((rect, i) => {
      this.planMesh(`Houses${i}`, (builder) => houseSteps(builder, rect, true));
    });
    this.planMesh('Signs', (builder) => signSteps(builder, this.group, this.id));
    this.planMesh('Props', (builder) => propSteps(builder, this.id));
  }

  private planMesh(
    name: string, plan: (builder: MeshBuilder) => Steps, onMesh?: (mesh: Mesh) => void,
  ): void {
    const builder = new MeshBuilder();
    this.steps.push(...plan(builder), () => {
      const mesh = builder.mesh(name);
      this.group.add(mesh);
      onMesh?.(mesh);
    });
  }
}

/** Opens and frees the two chunks as the player crosses the boundary. */
export class ChunkStreamer {
  /** Longest time spent building in one frame, for the diagnostics. */
  worstSliceMs = 0;
  private readonly chunks = new Map<number, MapChunk>();
  private isBoatOpen = false;

  constructor(
    private readonly scene: Scene,
    private readonly base: BaseWorld,
    private readonly onChange: (openChunks: number[]) => void,
  ) {}

  /** Opens and closes chunks for a player at z, and builds for one frame's budget. */
  update(z: number): void {
    CHUNK_NAMES.forEach((_, id) => {
      const chunk = this.chunks.get(id);
      const isWanted = wantsChunk(id, z, chunk !== undefined);
      if (isWanted && chunk === undefined) {
        const opened = new MapChunk(id);
        this.chunks.set(id, opened);
        this.scene.add(opened.group);
      } else if (!isWanted && chunk !== undefined) {
        this.chunks.delete(id);
        this.base.showBackdrop(id, true);
        chunk.dispose();
        this.onChange(this.readyChunks());
      }
    });
    this.build(z);
  }

  updateDetail(camera: Vector3): void {
    for (const chunk of this.chunks.values()) chunk.updateDetail(camera);
  }

  setBoatOpen(open: boolean): void {
    this.isBoatOpen = open;
    this.chunks.get(CHUNK_WATERFRONT)?.setBoatOpen(open);
  }

  readyChunks(): number[] {
    return [...this.chunks.values()].filter((chunk) => chunk.isReady).map((chunk) => chunk.id).sort();
  }

  get isBuilding(): boolean {
    return this.readyChunks().length < this.chunks.size;
  }

  /** "Orla: aberto · Centro: montando 40%", in the words of the Godot overlay. */
  describe(): string {
    return CHUNK_NAMES.map((name, id) => {
      const chunk = this.chunks.get(id);
      if (chunk === undefined) return `${name}: fechado`;
      if (chunk.isReady) return `${name}: aberto`;
      return `${name}: montando ${Math.round(chunk.progress * 100)}%`;
    }).join(' · ');
  }

  /** Only one chunk is built per frame, starting with the one under the player. */
  private build(z: number): void {
    const here = chunkAt(z);
    const chunk = [here, 1 - here]
      .map((id) => this.chunks.get(id))
      .find((candidate) => candidate !== undefined && !candidate.isReady);
    if (chunk === undefined) return;
    const started = performance.now();
    chunk.work(FRAME_BUDGET_MS);
    this.worstSliceMs = Math.max(this.worstSliceMs, performance.now() - started);
    if (!chunk.isReady) return;
    chunk.setBoatOpen(this.isBoatOpen);
    this.base.showBackdrop(chunk.id, false);
    this.onChange(this.readyChunks());
  }
}

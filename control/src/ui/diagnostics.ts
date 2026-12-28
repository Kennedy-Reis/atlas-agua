import type {WebGLRenderer} from 'three';
import type {ChunkStreamer} from '../world/chunks.ts';

const REFRESH_SECONDS = 0.25;

const whole = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 0});
const tenths = new Intl.NumberFormat('pt-BR', {minimumFractionDigits: 1, maximumFractionDigits: 1});

/** Only Chromium browsers have it. */
interface MemoryInfo {
  readonly usedJSHeapSize: number;
}

/**
 * Live numbers with the names, order and refresh time of the Godot overlay.
 * Draw calls and triangles cover the 3D scene; this text is HTML, outside of it.
 */
export class Diagnostics {
  private elapsed = 0;
  private frames = 0;
  private worstMs = 0;
  private firstAccess = 'n/d';

  constructor(
    private readonly element: HTMLElement,
    private readonly renderer: WebGLRenderer,
  ) {}

  get isShown(): boolean {
    return !this.element.hidden;
  }

  toggle(): void {
    this.element.hidden = !this.element.hidden;
  }

  /** Call once, after the first frame with the finished chunk. */
  markReady(): void {
    const resources = [
      ...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource'),
    ] as PerformanceResourceTiming[];
    const bytes = resources.reduce((sum, resource) => sum + resource.transferSize, 0);
    this.firstAccess =
      `${whole.format(performance.now())} ms · ${tenths.format(bytes / 1000)} kB transferidos`;
  }

  /** Call after rendering, with the time since the previous frame. */
  measure(delta: number, streamer: ChunkStreamer, people: number): void {
    this.elapsed += delta;
    this.frames += 1;
    this.worstMs = Math.max(this.worstMs, delta * 1000);
    if (this.elapsed < REFRESH_SECONDS) return;
    if (this.isShown) this.write(streamer, people);
    this.elapsed = 0;
    this.frames = 0;
    this.worstMs = 0;
  }

  private write(streamer: ChunkStreamer, people: number): void {
    const {render, memory} = this.renderer.info;
    const average = (this.elapsed * 1000) / this.frames;
    this.element.textContent = [
      `FPS: ${Math.round(this.frames / this.elapsed)}`,
      `Quadro: ${tenths.format(average)} ms (pior ${tenths.format(this.worstMs)} ms)`,
      `Chamadas de desenho: ${render.calls}`,
      `Triângulos: ${whole.format(render.triangles)}`,
      `Memória JavaScript: ${heapSize()}`,
      `Geometrias: ${memory.geometries} · Texturas: ${memory.textures}`,
      `Partes do mapa: ${streamer.describe()}`,
      `Pior fatia de montagem: ${tenths.format(streamer.worstSliceMs)} ms`,
      `Primeiro acesso: ${this.firstAccess}`,
      `Pessoas: ${people}`,
    ].join('\n');
  }
}

function heapSize(): string {
  const {memory} = performance as Performance & {memory?: MemoryInfo};
  return memory === undefined ? 'n/d' : `${tenths.format(memory.usedJSHeapSize / 1048576)} MB`;
}

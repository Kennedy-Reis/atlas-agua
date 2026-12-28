import type {Spot} from '../layout.ts';

const RADIUS = 60;
const KNOB_REACH = 44;
const DEAD_ZONE = 0.14;

const KEYS: Readonly<Record<string, Spot>> = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

interface Handlers {
  onDrag(dx: number, dy: number): void;
  onAction(): void;
  onDiagnostics(): void;
}

/** Keyboard, joystick under the left thumb and camera drag anywhere else. */
export class Controls {
  private readonly held = new Set<string>();
  private stick: Spot = [0, 0];
  private stickPointer: number | null = null;
  private stickCenter: Spot = [0, 0];
  private readonly drags = new Map<number, Spot>();

  constructor(
    private readonly surface: HTMLElement,
    private readonly joystick: HTMLElement,
    private readonly handlers: Handlers,
  ) {
    window.addEventListener('keydown', (event) => this.onKey(event));
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('blur', () => this.releaseAll());
    surface.addEventListener('pointerdown', (event) => this.onDown(event));
    surface.addEventListener('pointermove', (event) => this.onMove(event));
    for (const name of ['pointerup', 'pointercancel'] as const) {
      surface.addEventListener(name, (event) => this.onUp(event));
    }
    surface.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** x to the right, y toward the camera, length up to 1. */
  get direction(): Spot {
    let [x, y] = this.stick;
    for (const code of this.held) {
      x += KEYS[code][0];
      y += KEYS[code][1];
    }
    const length = Math.max(1, Math.hypot(x, y));
    return [x / length, y / length];
  }

  private onKey(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code in KEYS) {
      this.held.add(event.code);
      event.preventDefault();
    } else if (event.code === 'F3') {
      event.preventDefault();
      if (!event.repeat) this.handlers.onDiagnostics();
    } else if (event.code === 'KeyE' && !event.repeat) {
      this.handlers.onAction();
    }
  }

  private onDown(event: PointerEvent): void {
    this.surface.setPointerCapture(event.pointerId);
    const isStickArea =
      event.clientX < window.innerWidth * 0.45 && event.clientY > window.innerHeight * 0.35;
    if (event.pointerType !== 'mouse') this.joystick.hidden = false;
    if (event.pointerType !== 'mouse' && isStickArea && this.stickPointer === null) {
      this.stickPointer = event.pointerId;
      this.stickCenter = [event.clientX, event.clientY];
      this.joystick.style.left = `${event.clientX}px`;
      this.joystick.style.top = `${event.clientY}px`;
      this.joystick.classList.add('held');
    } else {
      this.drags.set(event.pointerId, [event.clientX, event.clientY]);
    }
  }

  private onMove(event: PointerEvent): void {
    if (event.pointerId === this.stickPointer) {
      const pullX = (event.clientX - this.stickCenter[0]) / RADIUS;
      const pullY = (event.clientY - this.stickCenter[1]) / RADIUS;
      const length = Math.hypot(pullX, pullY);
      const limit = Math.max(1, length);
      this.setStick(length > DEAD_ZONE ? [pullX / limit, pullY / limit] : [0, 0]);
      return;
    }
    const last = this.drags.get(event.pointerId);
    if (last === undefined) return;
    this.handlers.onDrag(event.clientX - last[0], event.clientY - last[1]);
    this.drags.set(event.pointerId, [event.clientX, event.clientY]);
  }

  private onUp(event: PointerEvent): void {
    this.drags.delete(event.pointerId);
    if (event.pointerId === this.stickPointer) this.releaseStick();
  }

  private releaseAll(): void {
    this.held.clear();
    this.drags.clear();
    this.releaseStick();
  }

  /** The joystick goes back to its resting place, which is in the style sheet. */
  private releaseStick(): void {
    this.stickPointer = null;
    this.joystick.classList.remove('held');
    this.joystick.style.removeProperty('left');
    this.joystick.style.removeProperty('top');
    this.setStick([0, 0]);
  }

  private setStick(stick: Spot): void {
    this.stick = stick;
    this.joystick.style.setProperty('--x', `${stick[0] * KNOB_REACH}px`);
    this.joystick.style.setProperty('--y', `${stick[1] * KNOB_REACH}px`);
  }
}

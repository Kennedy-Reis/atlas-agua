/** Accumulated travel (px) below which a press still counts as a tap. */
export const TAP_MAX_DISTANCE_PX = 6;

/**
 * Follows a single pointer from press to release, ignoring every other pointer.
 * This keeps the camera independent of fingers on the joystick or the buttons.
 */
export class PointerDragTracker {
  private pointerId: number | null = null;
  private lastX = 0;
  private lastY = 0;
  private travel = 0;

  get active(): boolean {
    return this.pointerId !== null;
  }

  /** Starts a drag, unless another pointer already owns one. */
  start(pointerId: number, x: number, y: number): void {
    if (this.pointerId !== null && this.pointerId !== pointerId) return;
    this.pointerId = pointerId;
    this.lastX = x;
    this.lastY = y;
    this.travel = 0;
  }

  /** Returns the travel (px) to apply to the camera (zero for other pointers). */
  move(pointerId: number, x: number, y: number): { dx: number; dy: number } {
    if (this.pointerId !== pointerId) return { dx: 0, dy: 0 };
    const dx = x - this.lastX;
    const dy = y - this.lastY;
    this.lastX = x;
    this.lastY = y;
    this.travel += Math.hypot(dx, dy);
    return { dx, dy };
  }

  /** Ends the drag. Returns true only when the tracked pointer made a tap. */
  end(pointerId: number): boolean {
    if (this.pointerId !== pointerId) return false;
    this.pointerId = null;
    return this.travel < TAP_MAX_DISTANCE_PX;
  }

  /** Drops the drag without a tap. Without an id, drops whichever is active. */
  cancel(pointerId?: number): void {
    if (pointerId !== undefined && this.pointerId !== pointerId) return;
    this.pointerId = null;
  }
}

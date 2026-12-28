/** The same angle between -pi and pi. */
export function wrapAngle(angle: number): number {
  const turn = Math.PI * 2;
  return ((((angle + Math.PI) % turn) + turn) % turn) - Math.PI;
}

/** Turns from one angle toward another by the shorter way. */
export function turnToward(from: number, to: number, share: number): number {
  return from + wrapAngle(to - from) * share;
}

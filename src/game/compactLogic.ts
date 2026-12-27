/** Below this smaller-side size (px) the screen is a phone in either orientation. */
export const COMPACT_MAX_SMALL_SIDE_PX = 500;

export interface CompactInput {
  coarsePointer: boolean;
  width: number;
  height: number;
}

/**
 * Single rule for the compact HUD: a touch-first device or a small viewport.
 * It uses the smaller side, so rotating a phone never changes the answer.
 */
export function isCompactViewport({ coarsePointer, width, height }: CompactInput): boolean {
  return coarsePointer || Math.min(width, height) < COMPACT_MAX_SMALL_SIDE_PX;
}

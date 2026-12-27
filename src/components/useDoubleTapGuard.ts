import { useRef } from 'react';

const DOUBLE_TAP_GUARD_MS = 500;

/**
 * Pinned buttons replace each other in place, so the second tap of a double tap
 * could press the next one and skip what the player should read.
 * Call `arm` when the buttons change and wrap the new actions in `guarded`.
 */
export function useDoubleTapGuard() {
  const armedAtRef = useRef(Number.NEGATIVE_INFINITY);
  return {
    arm: () => {
      armedAtRef.current = performance.now();
    },
    guarded: (action: () => void) => () => {
      if (performance.now() - armedAtRef.current >= DOUBLE_TAP_GUARD_MS) action();
    },
  };
}

import { useSyncExternalStore } from 'react';
import { isCompactViewport } from '../game/compactLogic';

const COARSE_POINTER_QUERY = '(pointer: coarse)';

function subscribe(onChange: () => void): () => void {
  const mq = window.matchMedia(COARSE_POINTER_QUERY);
  mq.addEventListener?.('change', onChange);
  window.addEventListener('resize', onChange);
  return () => {
    mq.removeEventListener?.('change', onChange);
    window.removeEventListener('resize', onChange);
  };
}

function getSnapshot(): boolean {
  return isCompactViewport({
    coarsePointer: window.matchMedia(COARSE_POINTER_QUERY).matches,
    width: window.innerWidth,
    height: window.innerHeight,
  });
}

/** Shared compact flag. Re-renders on resize, rotation and pointer changes. */
export function useCompactMode(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

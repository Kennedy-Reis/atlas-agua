import { useEffect, useRef } from 'react';

const GUARD_STATE_KEY = 'atlasBackGuard';

function isGuardState(state: unknown): boolean {
  return typeof state === 'object' && state !== null && GUARD_STATE_KEY in state;
}

/**
 * Turns the browser back button into an in-game action with one extra history
 * entry. The entry is consumed by each back and only restored after another
 * touch or click, so two backs in a row always leave the page.
 */
export function useBackGuard(enabled: boolean, onBack: () => 'handled' | 'leave'): void {
  const latest = useRef({ enabled, onBack });
  useEffect(() => {
    latest.current = { enabled, onBack };
  });

  useEffect(() => {
    // Reloading keeps the history entry, so the guard may already be in place.
    let armed = isGuardState(window.history.state);

    const arm = () => {
      if (armed || !latest.current.enabled) return;
      window.history.pushState({ [GUARD_STATE_KEY]: true }, '');
      armed = true;
    };
    // Deferred so a tap that starts the game is judged after the screen changed.
    const onTouch = () => window.setTimeout(arm, 0);

    const onPopState = (e: PopStateEvent) => {
      if (isGuardState(e.state)) {
        // The player went forward onto the guard entry again.
        armed = true;
        return;
      }
      armed = false;
      if (latest.current.onBack() === 'leave') window.history.back();
    };

    window.addEventListener('pointerup', onTouch, true);
    window.addEventListener('click', onTouch, true);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('pointerup', onTouch, true);
      window.removeEventListener('click', onTouch, true);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);
}

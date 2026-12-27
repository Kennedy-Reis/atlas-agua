import { useCallback, useEffect, useState } from 'react';
import { isDifferentBuild } from '../game/versionLogic';

const CHECK_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Tells when a build other than the running one is published. Checks on load,
 * every five minutes and whenever the tab becomes visible again. A dismissed
 * notice comes back on the next check.
 */
export function useVersionCheck(): { updateAvailable: boolean; dismiss: () => void } {
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    // The dev server publishes no version.json.
    if (!import.meta.env.PROD) return;
    let cancelled = false;

    const check = async () => {
      if (document.hidden) return;
      try {
        // Relative to the page, so it also works under a GitHub Pages subpath.
        const response = await fetch(`${import.meta.env.BASE_URL}version.json`, {
          cache: 'no-store',
        });
        if (!response.ok) return;
        const payload: unknown = await response.json();
        if (!cancelled) setUpdateAvailable(isDifferentBuild(__BUILD_ID__, payload));
      } catch {
        // Offline or a bad response: the next check tries again.
      }
    };

    void check();
    const id = window.setInterval(() => void check(), CHECK_INTERVAL_MS);
    const onVisibilityChange = () => void check();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const dismiss = useCallback(() => setUpdateAvailable(false), []);
  return { updateAvailable, dismiss };
}

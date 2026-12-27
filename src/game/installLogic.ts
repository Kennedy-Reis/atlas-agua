export interface DisplaySignals {
  /** The page matches (display-mode: standalone). */
  standaloneDisplay: boolean;
  /** The page matches (display-mode: fullscreen), true for the installed game and for browser fullscreen. */
  fullscreenDisplay: boolean;
  /** Fullscreen was entered from the page, so the page can also leave it. */
  elementFullscreen: boolean;
  /** navigator.standalone, set by iOS for Home Screen apps. */
  iosStandalone: boolean;
}

export interface InstallSignals extends DisplaySignals {
  /** The browser offered its install dialog and it was not used yet. */
  promptReady: boolean;
  /** The game was installed during this visit. */
  justInstalled: boolean;
  userAgent: string;
  maxTouchPoints: number;
}

export type InstallOffer = 'prompt' | 'ios_hint' | 'hidden';
export type FullscreenAction = 'enter' | 'exit' | 'hidden';

/** Safari on iPhone and iPad, where installing is only possible from the share menu. */
export function isIosSafari(userAgent: string, maxTouchPoints: number): boolean {
  // iPadOS identifies itself as a Mac; no Mac has a touch screen.
  const ios =
    /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  // Other iOS browsers and in-app web views lack Version/ or add their own token.
  return (
    ios &&
    /Version\/\S+ .*Safari\//.test(userAgent) &&
    !/CriOS|FxiOS|EdgiOS|OPT\/|OPiOS|DuckDuckGo/.test(userAgent)
  );
}

export function resolveInstallOffer(signals: InstallSignals): InstallOffer {
  // Fullscreen display alone does not mean installed: desktop F11 matches it
  // too, and an installed game is never offered the install prompt again.
  const runningInstalled = signals.standaloneDisplay || signals.iosStandalone;
  if (runningInstalled || signals.justInstalled) return 'hidden';
  if (signals.promptReady) return 'prompt';
  return isIosSafari(signals.userAgent, signals.maxTouchPoints) ? 'ios_hint' : 'hidden';
}

export function resolveFullscreenAction(
  signals: Pick<DisplaySignals, 'fullscreenDisplay' | 'elementFullscreen'> & {
    fullscreenEnabled: boolean;
  },
): FullscreenAction {
  if (signals.elementFullscreen) return 'exit';
  // Fullscreen not entered from the page (installed game, F11) cannot be left from it.
  if (!signals.fullscreenEnabled || signals.fullscreenDisplay) return 'hidden';
  return 'enter';
}

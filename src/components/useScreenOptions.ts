import { useSyncExternalStore } from 'react';
import {
  resolveFullscreenAction,
  resolveInstallOffer,
  type DisplaySignals,
  type FullscreenAction,
  type InstallOffer,
} from '../game/installLogic';

/** Chromium-only event, missing from the TypeScript DOM types. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

const STANDALONE_QUERY = '(display-mode: standalone)';
const FULLSCREEN_QUERY = '(display-mode: fullscreen)';

let installPrompt: BeforeInstallPromptEvent | null = null;
let justInstalled = false;
const installListeners = new Set<() => void>();

function setInstallStatus(prompt: BeforeInstallPromptEvent | null, installed: boolean): void {
  installPrompt = prompt;
  justInstalled = installed;
  installListeners.forEach((notify) => notify());
}

// Registered on load: the browser may offer the install before the title screen renders.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    // The title screen shows its own button instead of the browser banner.
    e.preventDefault();
    setInstallStatus(e as BeforeInstallPromptEvent, false);
  });
  window.addEventListener('appinstalled', () => setInstallStatus(null, true));
}

function subscribe(onChange: () => void): () => void {
  const queries = [STANDALONE_QUERY, FULLSCREEN_QUERY].map((q) => window.matchMedia(q));
  queries.forEach((mq) => mq.addEventListener?.('change', onChange));
  document.addEventListener('fullscreenchange', onChange);
  installListeners.add(onChange);
  return () => {
    queries.forEach((mq) => mq.removeEventListener?.('change', onChange));
    document.removeEventListener('fullscreenchange', onChange);
    installListeners.delete(onChange);
  };
}

function readDisplay(): DisplaySignals {
  return {
    standaloneDisplay: window.matchMedia(STANDALONE_QUERY).matches,
    fullscreenDisplay: window.matchMedia(FULLSCREEN_QUERY).matches,
    elementFullscreen: Boolean(document.fullscreenElement),
    iosStandalone: (navigator as Navigator & { standalone?: boolean }).standalone === true,
  };
}

function getInstallOffer(): InstallOffer {
  return resolveInstallOffer({
    ...readDisplay(),
    promptReady: installPrompt !== null,
    justInstalled,
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
  });
}

function getFullscreenAction(): FullscreenAction {
  return resolveFullscreenAction({
    ...readDisplay(),
    fullscreenEnabled: Boolean(document.fullscreenEnabled),
  });
}

export function useInstallOffer(): InstallOffer {
  return useSyncExternalStore<InstallOffer>(subscribe, getInstallOffer, () => 'hidden');
}

export function useFullscreenAction(): FullscreenAction {
  return useSyncExternalStore<FullscreenAction>(subscribe, getFullscreenAction, () => 'hidden');
}

/** Opens the browser install dialog. Each captured event can be used only once. */
export async function promptInstall(): Promise<void> {
  const prompt = installPrompt;
  if (!prompt) return;
  setInstallStatus(null, false);
  try {
    await prompt.prompt();
  } catch {
    // The browser withdrew the offer; it sends a new event if it is available again.
  }
}

export async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    // Refused by the browser: the game stays playable as it is.
  }
}

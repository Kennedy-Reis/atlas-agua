import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isIosSafari,
  resolveFullscreenAction,
  resolveInstallOffer,
  type InstallSignals,
} from './installLogic';

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const IPHONE_CHROME =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/137.0.0.0 Mobile/15E148 Safari/604.1';
const IPHONE_EDGE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 EdgiOS/137.0.0.0 Mobile/15E148 Safari/604.1';
const IPHONE_WEB_VIEW =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const MAC_SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';
const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Mobile Safari/537.36';

const BROWSER_TAB: InstallSignals = {
  standaloneDisplay: false,
  fullscreenDisplay: false,
  elementFullscreen: false,
  iosStandalone: false,
  promptReady: false,
  justInstalled: false,
  userAgent: ANDROID_CHROME,
  maxTouchPoints: 5,
};

test('the share-menu instruction is only for Safari on iPhone and iPad', () => {
  assert.equal(isIosSafari(IPHONE_SAFARI, 5), true);
  assert.equal(isIosSafari(MAC_SAFARI, 5), true, 'iPadOS poses as a Mac');
  assert.equal(isIosSafari(MAC_SAFARI, 0), false);
  assert.equal(isIosSafari(IPHONE_CHROME, 5), false);
  assert.equal(isIosSafari(IPHONE_EDGE, 5), false);
  assert.equal(isIosSafari(IPHONE_WEB_VIEW, 5), false);
  assert.equal(isIosSafari(ANDROID_CHROME, 5), false);
});

test('a browser tab offers the prompt when available and the iOS hint otherwise', () => {
  assert.equal(resolveInstallOffer(BROWSER_TAB), 'hidden');
  assert.equal(resolveInstallOffer({ ...BROWSER_TAB, promptReady: true }), 'prompt');
  assert.equal(resolveInstallOffer({ ...BROWSER_TAB, userAgent: IPHONE_SAFARI }), 'ios_hint');
});

test('the installed game never offers to install again', () => {
  const ready = { ...BROWSER_TAB, promptReady: true };
  assert.equal(resolveInstallOffer({ ...ready, standaloneDisplay: true }), 'hidden');
  assert.equal(resolveInstallOffer({ ...ready, justInstalled: true }), 'hidden');
  assert.equal(
    resolveInstallOffer({ ...BROWSER_TAB, userAgent: IPHONE_SAFARI, iosStandalone: true }),
    'hidden',
  );
});

test('fullscreen display alone, button or F11, is not taken for the installed game', () => {
  const signals = {
    ...BROWSER_TAB,
    promptReady: true,
    fullscreenDisplay: true,
    elementFullscreen: true,
  };
  assert.equal(resolveInstallOffer(signals), 'prompt');
  assert.equal(resolveInstallOffer({ ...signals, elementFullscreen: false }), 'prompt');
});

test('the fullscreen button enters, leaves or stays out of the way', () => {
  const tab = { fullscreenEnabled: true, fullscreenDisplay: false, elementFullscreen: false };
  assert.equal(resolveFullscreenAction(tab), 'enter');
  assert.equal(
    resolveFullscreenAction({ ...tab, fullscreenDisplay: true, elementFullscreen: true }),
    'exit',
  );
  assert.equal(resolveFullscreenAction({ ...tab, fullscreenDisplay: true }), 'hidden');
  assert.equal(resolveFullscreenAction({ ...tab, fullscreenEnabled: false }), 'hidden');
});

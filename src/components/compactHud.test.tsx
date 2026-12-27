import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { LiveTelemetry } from '../types/game';
import { GameHUD } from './GameHUD';

const noop = () => {};

const TELEMETRY: LiveTelemetry = {
  playerMode: 'foot',
  currentMunicipality: 'manaus',
  nearestMunicipality: 'manaus',
  playerX: 0,
  playerZ: 10,
  headingRad: 0,
  speedKnots: 0,
  targetBearingDeg: 0,
  targetDistanceM: 40,
  interactable: { id: 'pier', kind: 'pier_board', label: 'Embarcar', sublabel: 'Cais' } as LiveTelemetry['interactable'],
  hullHp: 100,
  maxHullHp: 100,
  turboCharge: 100,
  sonarCooldownPct: 100,
  wantedStars: 0,
  missionProgressCurrent: 0,
  missionProgressTotal: 1,
  missionTimerSec: null,
  activeObjectivePos: null,
  radarBlips: [],
  isBoosting: false,
  playerHealth: 100,
  playerHunger: 100,
  playerEnergy: 100,
  isPoisoned: false,
  flashlightOn: false,
  grappleActive: false,
  grappleProgress: 0,
  wildlifeAlert: null,
  inForestZone: false,
  inFloodedWater: false,
  fishing: null,
};

function renderHud(compact: boolean, telemetry: Partial<LiveTelemetry> = {}): string {
  const props: ComponentProps<typeof GameHUD> = {
    compact,
    telemetry: { ...TELEMETRY, ...telemetry },
    missionPhase: 'livre',
    coins: 1240,
    respect: 0,
    seals: { manaus: false, careiro: false, novo_airao: false, itacoatiara: false, parintins: false } as ComponentProps<typeof GameHUD>['seals'],
    collectedPagesCount: 0,
    totalPagesCount: 6,
    cargoKg: 0,
    maxCargoKg: 100,
    fuel: 100,
    maxFuel: 100,
    foodCount: 3,
    antidoteCount: 1,
    timeOfDay: 'manha',
    trackedMunicipality: 'manaus',
    dockCollapsed: compact,
    detailsOpen: false,
    muted: false,
    toastMessage: null,
    missionBanner: null,
    onToggleDock: noop,
    onSetDetailsOpen: noop,
    onToggleMute: noop,
    onCycleTimeOfDay: noop,
    onOpenAtlas: noop,
    onOpenWorkshop: noop,
    onOpenInventory: noop,
    onOpenPause: noop,
    onInteractClick: noop,
    onSonicPulseClick: noop,
    onToggleFlashlight: noop,
    onUseFood: noop,
    onUseAntidote: noop,
    onTapGrappleEscape: noop,
    onSelectTracked: noop,
  };
  return renderToStaticMarkup(<GameHUD {...props} />);
}

const KEY_CHIP = />\s*E\s*<\/span>/;

test('only the full HUD renders its own interact button and key chip', () => {
  const desktop = renderHud(false);
  assert.match(desktop, KEY_CHIP);
  assert.match(desktop, /Embarcar/);

  const compact = renderHud(true);
  assert.doesNotMatch(compact, KEY_CHIP);
  assert.doesNotMatch(compact, /Embarcar/);
});

test('compact HUD shows life on foot and life plus hull in the boat, details closed', () => {
  const foot = renderHud(true, { playerHealth: 22 });
  assert.match(foot, /role="meter" aria-label="Vida"[^>]*aria-valuenow="22"/);
  assert.doesNotMatch(foot, /aria-label="Casco"/);

  const boat = renderHud(true, { playerMode: 'boat', hullHp: 30, maxHullHp: 120 });
  assert.match(boat, /role="meter" aria-label="Vida"[^>]*aria-valuenow="100"/);
  assert.match(boat, /role="meter" aria-label="Casco"[^>]*aria-valuenow="25"/);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialExpeditionState } from '../data/worldData';
import type { PersistedExpeditionState, StoryState } from '../types/game';
import {
  deleteSlot,
  hasRealProgress,
  LEGACY_STORAGE_KEY,
  listSlots,
  migrateLegacySave,
  readActiveSlotId,
  readSlot,
  slotKey,
  suggestSlotId,
  writeActiveSlotId,
  writeSlot,
  type SaveStorage,
} from './saveSlots';
import { DEFAULT_STORY_STATE, restoreStoryState } from './storyLogic';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const storage: SaveStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
  return { data, storage };
}

const fullStorage = (initial: Record<string, string> = {}): SaveStorage => ({
  ...memoryStorage(initial).storage,
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
});

function expeditionWith(patch: Partial<PersistedExpeditionState>): PersistedExpeditionState {
  return { ...createInitialExpeditionState(), ...patch };
}

const PLAYED = expeditionWith({ boatPrepared: true, coins: 170, respect: 50 });

test('a save created just by opening the page is not progress', () => {
  assert.equal(hasRealProgress(createInitialExpeditionState()), false);
  const onlyLooked = expeditionWith({
    coins: 500,
    inventory: { fruit_acai: 4 },
    tutorialSeen: true,
    playerPosition: { x: 4, z: 9, mode: 'foot', yaw: 0 },
    story: { ...DEFAULT_STORY_STATE, introSeen: true, atlasReceived: true },
  });
  assert.equal(hasRealProgress(onlyLooked), false);
});

test('anything earned counts as progress, even before the first lighthouse', () => {
  const initial = createInitialExpeditionState();
  const cases: Array<Partial<PersistedExpeditionState>> = [
    { boatPrepared: true },
    { respect: 15 },
    { openedChestIds: ['chest'] },
    { collectedForageIds: ['forage'] },
    { visitedMunicipalities: ['manaus', 'careiro'] },
    { upgrades: { ...initial.upgrades, hullLevel: 2 } },
    { gear: { ...initial.gear, hasMachete: true } },
    { adaptive: { ...initial.adaptive, solvedCount: 1 } },
    { story: { ...DEFAULT_STORY_STATE, manausHoldSolved: true } },
  ];
  for (const patch of cases) {
    assert.equal(hasRealProgress(expeditionWith(patch)), true, JSON.stringify(patch));
  }
});

test('migration copies real progress to slot 1 and keeps the old save untouched', () => {
  const legacy = JSON.stringify(PLAYED);
  const { data, storage } = memoryStorage({ [LEGACY_STORAGE_KEY]: legacy });
  assert.equal(migrateLegacySave(storage, 1000), 'migrated');
  const slot = readSlot(storage, 1);
  assert.ok(slot.status === 'ready');
  assert.equal(slot.save.schemaVersion, 3);
  assert.equal(slot.save.updatedAt, 1000);
  assert.equal(slot.save.expedition.coins, 170);
  assert.equal(readActiveSlotId(storage), 1);
  assert.equal(data.get(LEGACY_STORAGE_KEY), legacy);
});

test('a migrated story deleted by the player does not come back', () => {
  const { data, storage } = memoryStorage({ [LEGACY_STORAGE_KEY]: JSON.stringify(PLAYED) });
  migrateLegacySave(storage, 1000);
  assert.equal(deleteSlot(storage, 1), true);
  assert.equal(readActiveSlotId(storage), null);
  assert.equal(migrateLegacySave(storage, 2000), 'nothing_to_migrate');
  assert.equal(readSlot(storage, 1).status, 'empty');
  assert.ok(data.has(LEGACY_STORAGE_KEY));
});

test('migration ignores empty or broken saves and never replaces slot 1', () => {
  for (const legacy of [JSON.stringify(createInitialExpeditionState()), '{broken', 'null', '{}']) {
    const { storage } = memoryStorage({ [LEGACY_STORAGE_KEY]: legacy });
    assert.equal(migrateLegacySave(storage, 1), 'nothing_to_migrate');
    assert.equal(readSlot(storage, 1).status, 'empty');
  }
  const { storage } = memoryStorage({ [LEGACY_STORAGE_KEY]: JSON.stringify(PLAYED) });
  writeSlot(storage, 1, expeditionWith({ coins: 7 }), 1);
  assert.equal(migrateLegacySave(storage, 2), 'nothing_to_migrate');
  const slot = readSlot(storage, 1);
  assert.ok(slot.status === 'ready' && slot.save.expedition.coins === 7);
});

test('full or blocked storage is reported instead of ignored', () => {
  const legacy = { [LEGACY_STORAGE_KEY]: JSON.stringify(PLAYED) };
  assert.equal(migrateLegacySave(fullStorage(legacy), 1), 'failed');
  assert.equal(writeSlot(fullStorage(), 2, PLAYED, 1), false);
  assert.equal(writeSlot(null, 2, PLAYED, 1), false);
  assert.deepEqual(listSlots(null).map((slot) => slot.status), ['empty', 'empty', 'empty']);
});

test('slots are independent and damaged or newer ones are not shown as empty', () => {
  const { data, storage } = memoryStorage();
  writeSlot(storage, 1, expeditionWith({ coins: 1 }), 10);
  writeSlot(storage, 2, expeditionWith({ coins: 2 }), 20);
  deleteSlot(storage, 1);
  assert.deepEqual(listSlots(storage).map((slot) => slot.status), ['empty', 'ready', 'empty']);
  data.set(slotKey(1), '{broken');
  data.set(slotKey(3), JSON.stringify({ schemaVersion: 4, expedition: PLAYED }));
  assert.deepEqual(
    listSlots(storage).map((slot) => slot.status),
    ['unreadable', 'ready', 'unreadable'],
  );
});

test('the suggested slot is the last played, then the most recent, then the first empty', () => {
  const { storage } = memoryStorage();
  assert.equal(suggestSlotId(listSlots(storage), null), 1);
  writeSlot(storage, 2, PLAYED, 20);
  writeSlot(storage, 3, PLAYED, 30);
  assert.equal(suggestSlotId(listSlots(storage), null), 3);
  writeActiveSlotId(storage, 2);
  assert.equal(suggestSlotId(listSlots(storage), readActiveSlotId(storage)), 2);
  assert.equal(suggestSlotId(listSlots(storage), 1), 3);
});

test('a pending choice survives saving and loading', () => {
  const { storage } = memoryStorage();
  const story: StoryState = { ...DEFAULT_STORY_STATE, pendingStep: 'acelino_careiro' };
  writeSlot(storage, 1, { ...PLAYED, story }, 1);
  const slot = readSlot(storage, 1);
  assert.ok(slot.status === 'ready');
  assert.equal(slot.save.expedition.story?.pendingStep, 'acelino_careiro');
});

test('older saves that skipped the Manaus choice or the ending get them back', () => {
  const { pendingStep: _absent, ...oldStory } = DEFAULT_STORY_STATE;
  const restore = (
    story: Partial<StoryState>,
    missionPhase: PersistedExpeditionState['missionPhase'],
  ) =>
    restoreStoryState(JSON.parse(JSON.stringify({ story: { ...oldStory, ...story }, missionPhase })))
      .pendingStep;

  assert.equal(restore({ farolManausAceso: true }, 'fase2_santuario'), 'acelino');
  assert.equal(
    restore({ farolManausAceso: true, acelinoChoice: 'atalho' }, 'fase2_santuario'),
    null,
  );
  const allLit: Partial<StoryState> = {
    farolManausAceso: true,
    farolEncontroAceso: true,
    farolCareiroAceso: true,
    farolNovoAiraoAceso: true,
    farolItacoatiaraAceso: true,
    farolParintinsAceso: true,
  };
  assert.equal(restore(allLit, 'livre'), 'farol_parintins');
  assert.equal(restore({ ...allLit, historiaCompleta: true }, 'livre'), null);
  // Saves from before the story never had these screens.
  assert.equal(restoreStoryState({ missionPhase: 'fase2_santuario' }).pendingStep, null);
});

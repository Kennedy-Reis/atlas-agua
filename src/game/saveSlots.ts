import { createInitialExpeditionState } from '../data/worldData';
import type { PersistedExpeditionState } from '../types/game';
import { DEFAULT_GEAR } from './economyLogic';
import { normalizeGradeBand } from './gradeBand';
import { faroisAcesos, restoreStoryState } from './storyLogic';

/**
 * Three save slots in localStorage, one key per slot.
 *
 * Two tabs on the same slot are not coordinated: each one writes its whole
 * expedition, so the last write wins and the other tab's progress since then is
 * lost. That is accepted on purpose; different slots never affect each other.
 */

export const SAVE_SCHEMA_VERSION = 3;
/** Single save used before the slots. Read once and kept as a backup: never written or deleted. */
export const LEGACY_STORAGE_KEY = 'atlas_das_aguas_expedition_v2';
export const LEGACY_MIGRATED_KEY = 'atlas_das_aguas_legacy_migrated';
export const ACTIVE_SLOT_KEY = 'atlas_das_aguas_active_slot';

export type SlotId = 1 | 2 | 3;
export const SLOT_IDS: readonly SlotId[] = [1, 2, 3];

export interface SaveSlot {
  schemaVersion: typeof SAVE_SCHEMA_VERSION;
  slotId: SlotId;
  /** Epoch milliseconds. */
  updatedAt: number;
  expedition: PersistedExpeditionState;
}

export type SlotView =
  | { slotId: SlotId; status: 'empty' }
  /** Damaged, or written by a newer version: shown to the player, never overwritten silently. */
  | { slotId: SlotId; status: 'unreadable' }
  | { slotId: SlotId; status: 'ready'; save: SaveSlot };

/** The subset of Storage in use; null when the browser blocks storage. */
export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function slotKey(slotId: SlotId): string {
  return `atlas_das_aguas_slot_${slotId}`;
}

function readRaw(storage: SaveStorage | null, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** False when the browser refused the write (storage full or blocked). */
function writeRaw(storage: SaveStorage | null, key: string, value: string): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Saved expedition with every field missing in older saves filled in. */
export function restoreExpedition(value: unknown): PersistedExpeditionState | null {
  if (typeof value !== 'object' || value === null) return null;
  const parsed = value as Partial<PersistedExpeditionState>;
  if (!parsed.seals || !parsed.adaptive) return null;
  const gradeBand = normalizeGradeBand(parsed.ageProfile);
  const base = createInitialExpeditionState(gradeBand);
  return {
    ...base,
    ...parsed,
    adaptive: { ...parsed.adaptive, profile: gradeBand },
    upgrades: { ...base.upgrades, ...(parsed.upgrades ?? {}) },
    seals: { ...base.seals, ...parsed.seals },
    collectedPageIds: parsed.collectedPageIds ?? [],
    completedPhases: parsed.completedPhases ?? [],
    collectedCrateIds: parsed.collectedCrateIds ?? [],
    openedChestIds: parsed.openedChestIds ?? [],
    clearedTrailIds: parsed.clearedTrailIds ?? [],
    collectedForageIds: parsed.collectedForageIds ?? [],
    foodCount: typeof parsed.foodCount === 'number' ? parsed.foodCount : base.foodCount,
    antidoteCount:
      typeof parsed.antidoteCount === 'number' ? parsed.antidoteCount : base.antidoteCount,
    baitCount: typeof parsed.baitCount === 'number' ? parsed.baitCount : base.baitCount,
    inventory: { ...base.inventory, ...(parsed.inventory ?? {}) },
    gear: { ...DEFAULT_GEAR, ...(parsed.gear ?? {}) },
    ageProfile: gradeBand,
    story: restoreStoryState(parsed),
  };
}

/**
 * True when the player achieved something. The old version saved on page open,
 * so starting coins, starting inventory, position and having seen the intro or
 * the tutorial prove nothing.
 */
export function hasRealProgress(expedition: PersistedExpeditionState): boolean {
  const { story, gear, upgrades } = expedition;
  return (
    expedition.boatPrepared ||
    expedition.missionPhase !== 'fase1_porto' ||
    expedition.respect > 0 ||
    expedition.adaptive.solvedCount > 0 ||
    expedition.completedPhases.length > 0 ||
    expedition.collectedPageIds.length > 0 ||
    expedition.collectedCrateIds.length > 0 ||
    expedition.openedChestIds.length > 0 ||
    expedition.clearedTrailIds.length > 0 ||
    expedition.collectedForageIds.length > 0 ||
    expedition.visitedMunicipalities.length > 1 ||
    Object.values(expedition.seals).some(Boolean) ||
    Object.values(upgrades).some((level) => level > 1) ||
    (Object.keys(DEFAULT_GEAR) as Array<keyof typeof DEFAULT_GEAR>).some(
      (key) => gear[key] !== DEFAULT_GEAR[key],
    ) ||
    (story !== undefined &&
      (faroisAcesos(story) > 0 || story.acelinoChoice !== null || story.manausHoldSolved))
  );
}

export function readSlot(storage: SaveStorage | null, slotId: SlotId): SlotView {
  const raw = readRaw(storage, slotKey(slotId));
  if (raw === null) return { slotId, status: 'empty' };
  const parsed = parseJson(raw) as Partial<SaveSlot> | null;
  const expedition =
    parsed?.schemaVersion === SAVE_SCHEMA_VERSION ? restoreExpedition(parsed.expedition) : null;
  if (!parsed || !expedition) return { slotId, status: 'unreadable' };
  return {
    slotId,
    status: 'ready',
    save: {
      schemaVersion: SAVE_SCHEMA_VERSION,
      slotId,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      expedition,
    },
  };
}

export function listSlots(storage: SaveStorage | null): SlotView[] {
  return SLOT_IDS.map((slotId) => readSlot(storage, slotId));
}

export function writeSlot(
  storage: SaveStorage | null,
  slotId: SlotId,
  expedition: PersistedExpeditionState,
  now: number,
): boolean {
  const save: SaveSlot = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    slotId,
    updatedAt: now,
    expedition,
  };
  return writeRaw(storage, slotKey(slotId), JSON.stringify(save));
}

export function deleteSlot(storage: SaveStorage | null, slotId: SlotId): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(slotKey(slotId));
    if (readActiveSlotId(storage) === slotId) storage.removeItem(ACTIVE_SLOT_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Last slot played, used only to suggest where to continue. */
export function readActiveSlotId(storage: SaveStorage | null): SlotId | null {
  const raw = readRaw(storage, ACTIVE_SLOT_KEY);
  return SLOT_IDS.find((id) => String(id) === raw) ?? null;
}

export function writeActiveSlotId(storage: SaveStorage | null, slotId: SlotId): boolean {
  return writeRaw(storage, ACTIVE_SLOT_KEY, String(slotId));
}

export type MigrationResult = 'migrated' | 'nothing_to_migrate' | 'failed';

/**
 * Copies the pre-slot save into slot 1, once. The marker keeps a slot deleted
 * by the player from coming back on the next visit.
 */
export function migrateLegacySave(storage: SaveStorage | null, now: number): MigrationResult {
  if (readRaw(storage, LEGACY_MIGRATED_KEY) !== null) return 'nothing_to_migrate';
  const raw = readRaw(storage, LEGACY_STORAGE_KEY);
  const expedition = raw === null ? null : restoreExpedition(parseJson(raw));
  if (!expedition || !hasRealProgress(expedition)) return 'nothing_to_migrate';
  if (readSlot(storage, 1).status !== 'empty') return 'nothing_to_migrate';
  if (!writeSlot(storage, 1, expedition, now)) return 'failed';
  if (!writeRaw(storage, LEGACY_MIGRATED_KEY, '1')) return 'failed';
  writeActiveSlotId(storage, 1);
  return 'migrated';
}

/** Slot offered by default: the last one played, else the most recent, else the first empty. */
export function suggestSlotId(slots: SlotView[], lastPlayed: SlotId | null): SlotId | null {
  const ready = slots.filter((slot) => slot.status === 'ready');
  if (ready.some((slot) => slot.slotId === lastPlayed)) return lastPlayed;
  if (ready.length > 0) {
    return ready.reduce((a, b) => (b.save.updatedAt > a.save.updatedAt ? b : a)).slotId;
  }
  return slots.find((slot) => slot.status === 'empty')?.slotId ?? null;
}

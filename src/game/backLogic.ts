import type { GameScreen, ModalType } from '../types/game';

/**
 * Single rule for "go back", shared by the browser/phone back button and Esc.
 * Only one dialog exists at a time, so there is no stack to unwind.
 */
export type BackAction =
  | 'leave'
  | 'close_tutorial'
  | 'close_modal'
  | 'warn_mandatory'
  | 'exit_fishing'
  | 'close_details'
  | 'open_pause';

export interface BackContext {
  screen: GameScreen;
  modalType: ModalType | null;
  tutorialOpen: boolean;
  fishingActive: boolean;
  detailsOpen: boolean;
}

/** Closing one of these would skip a decision, the ending or a phase restart. */
const MANDATORY_MODALS: ReadonlySet<ModalType> = new Set<ModalType>([
  'story_intro',
  'acelino',
  'acelino_careiro',
  'chase_briefing',
  'chase_lost',
  'acelino_parintins',
  'farol_parintins',
  'final_atlas',
  'gameover',
]);

/** Dialogs with a calculation in progress. */
const CALCULATION_MODALS: ReadonlySet<ModalType> = new Set<ModalType>([
  'hold_challenge',
  'boat_prep',
  'guardian_puzzle',
  'feira_justa',
  'iara_defeso',
  'rota_curupira',
  'festa_parintins',
  'final_lock',
  'market',
]);

export function isMandatoryModal(type: ModalType | null): boolean {
  return type !== null && MANDATORY_MODALS.has(type);
}

export function resolveBackAction(ctx: BackContext): BackAction {
  if (ctx.screen === 'title') return 'leave';
  if (ctx.modalType !== null) {
    return isMandatoryModal(ctx.modalType) ? 'warn_mandatory' : 'close_modal';
  }
  if (ctx.tutorialOpen) return 'close_tutorial';
  if (ctx.fishingActive) return 'exit_fishing';
  if (ctx.detailsOpen) return 'close_details';
  return 'open_pause';
}

/**
 * Leaving fullscreen during play pauses the game, as Esc would have.
 * Browsers use Esc (and Android its back button) to leave fullscreen without
 * telling the page, so the game would keep running. Only a free game pauses:
 * an open dialog, the tutorial, fishing or the details panel already hold the
 * player's attention, and the pause's own "Sair da tela cheia" must not close it.
 */
export function shouldPauseOnFullscreenExit(ctx: BackContext): boolean {
  return resolveBackAction(ctx) === 'open_pause';
}

/** The M, U and I shortcuts may swap these panels, never a choice or a calculation. */
export function canOpenPanelByShortcut(type: ModalType | null): boolean {
  return type === null || type === 'atlas' || type === 'workshop' || type === 'inventory';
}

/** Non-urgent notices wait while the player is deciding, calculating or under pressure. */
export function canShowUpdateNotice(ctx: {
  modalType: ModalType | null;
  fishingActive: boolean;
  grappleActive: boolean;
}): boolean {
  if (ctx.fishingActive || ctx.grappleActive) return false;
  return (
    ctx.modalType === null ||
    !(MANDATORY_MODALS.has(ctx.modalType) || CALCULATION_MODALS.has(ctx.modalType))
  );
}

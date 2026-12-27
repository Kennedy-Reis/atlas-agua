import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ModalType } from '../types/game';
import {
  canOpenPanelByShortcut,
  canShowUpdateNotice,
  resolveBackAction,
  shouldPauseOnFullscreenExit,
  type BackAction,
  type BackContext,
} from './backLogic';

const FREE_GAME: BackContext = {
  screen: 'playing',
  modalType: null,
  tutorialOpen: false,
  fishingActive: false,
  detailsOpen: false,
};

test('back action decision table', () => {
  const table: Array<[string, Partial<BackContext>, BackAction]> = [
    ['title screen leaves the page', { screen: 'title' }, 'leave'],
    ['free game pauses', {}, 'open_pause'],
    ['pause resumes', { modalType: 'pause' }, 'close_modal'],
    ['atlas closes', { modalType: 'atlas' }, 'close_modal'],
    ['a calculation can be left, as with its own exit button', { modalType: 'feira_justa' }, 'close_modal'],
    ['the final lock can be left for later', { modalType: 'final_lock' }, 'close_modal'],
    ['fishing ends', { fishingActive: true }, 'exit_fishing'],
    ['a dialog wins over fishing', { modalType: 'inventory', fishingActive: true }, 'close_modal'],
    ['tutorial closes before pausing', { tutorialOpen: true }, 'close_tutorial'],
    ['a dialog wins over the tutorial', { modalType: 'story_intro', tutorialOpen: true }, 'warn_mandatory'],
    ['details panel closes before pausing', { detailsOpen: true }, 'close_details'],
  ];
  for (const [name, patch, expected] of table) {
    assert.equal(resolveBackAction({ ...FREE_GAME, ...patch }), expected, name);
  }
});

test('mandatory choices and the ending stay open', () => {
  const mandatory: ModalType[] = [
    'story_intro',
    'acelino',
    'acelino_careiro',
    'chase_briefing',
    'chase_lost',
    'acelino_parintins',
    'farol_parintins',
    'final_atlas',
    'gameover',
  ];
  for (const modalType of mandatory) {
    assert.equal(resolveBackAction({ ...FREE_GAME, modalType }), 'warn_mandatory', modalType);
    assert.equal(canOpenPanelByShortcut(modalType), false, modalType);
  }
});

test('shortcuts swap panels but never replace a calculation', () => {
  assert.equal(canOpenPanelByShortcut(null), true);
  assert.equal(canOpenPanelByShortcut('atlas'), true);
  assert.equal(canOpenPanelByShortcut('guardian_puzzle'), false);
  assert.equal(canOpenPanelByShortcut('market'), false);
  assert.equal(canOpenPanelByShortcut('final_lock'), false);
});

test('the update notice waits for choices, calculations, fishing and attacks', () => {
  const calm = { modalType: null, fishingActive: false, grappleActive: false };
  assert.equal(canShowUpdateNotice(calm), true);
  assert.equal(canShowUpdateNotice({ ...calm, modalType: 'pause' }), true);
  assert.equal(canShowUpdateNotice({ ...calm, modalType: 'acelino' }), false);
  assert.equal(canShowUpdateNotice({ ...calm, modalType: 'boat_prep' }), false);
  assert.equal(canShowUpdateNotice({ ...calm, fishingActive: true }), false);
  assert.equal(canShowUpdateNotice({ ...calm, grappleActive: true }), false);
});

test('leaving fullscreen pauses only a free game', () => {
  assert.equal(shouldPauseOnFullscreenExit(FREE_GAME), true);
  const stays: Array<[string, Partial<BackContext>]> = [
    ['title screen', { screen: 'title' }],
    ['the pause itself, where its button left fullscreen', { modalType: 'pause' }],
    ['a calculation', { modalType: 'feira_justa' }],
    ['a mandatory dialog', { modalType: 'story_intro' }],
    ['the tutorial', { tutorialOpen: true }],
    ['fishing', { fishingActive: true }],
    ['the details panel', { detailsOpen: true }],
  ];
  for (const [label, ctx] of stays) {
    assert.equal(shouldPauseOnFullscreenExit({ ...FREE_GAME, ...ctx }), false, label);
  }
});

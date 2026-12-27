import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { formatBRL } from '../data/format';
import { DEFAULT_GEAR, getMarketPrice, TRADE_ITEM_ORDER } from '../game/economyLogic';
import type { AdaptiveState } from '../types/game';
import { DialogueModal } from './DialogueModal';
import { MarketModal } from './MarketModal';
import { GameOverModal, PauseModal, VictoryModal } from './PauseVictoryModals';

const noop = () => {};
const ADAPTIVE: AdaptiveState = {
  profile: 'cartografo_9_11',
  level: 1,
  streak: 0,
  mistakes: 0,
  hintsUsed: 0,
  solvedCount: 0,
};
const SEALS = { manaus: false, careiro: false, novo_airao: false, parintins: false };

const market = (
  <MarketModal
    municipality="manaus"
    timeOfDay="manha"
    ageProfile="cartografo_9_11"
    coins={100}
    currentCargoKg={2}
    maxCargoKg={30}
    inventory={{ fish_jaraqui: 2 }}
    gear={DEFAULT_GEAR}
    foodCount={0}
    antidoteCount={0}
    baitCount={0}
    onCompleteBuy={noop}
    onCompleteSell={noop}
    onRecordMathAttempt={noop}
    onClose={noop}
  />
);
const pause = (
  <PauseModal
    ageProfile="cartografo_9_11"
    adaptive={ADAPTIVE}
    muted={false}
    onSelectAgeProfile={noop}
    onToggleMute={noop}
    onResume={noop}
    onReturnToTitle={noop}
    onResetExpedition={noop}
  />
);
const victory = (
  <VictoryModal
    collectedPagesCount={3}
    respect={10}
    coins={100}
    adaptive={ADAPTIVE}
    onContinueExploring={noop}
    onOpenAtlas={noop}
  />
);
const gameOver = (
  <GameOverModal
    reason="hull"
    phaseLabel="Fase 1"
    coins={100}
    respect={10}
    onRetryPhase={noop}
    onOpenWorkshop={noop}
  />
);
const dialogue = (
  <DialogueModal speakerId="dona_raimunda" seals={SEALS} onClose={noop} onTriggerAction={noop} />
);

const CLOSE_BUTTON = /<button[^>]*aria-label="Fechar"[^>]*class="[^"]*\bh-12 w-12 shrink-0\b/;
/** Everything rendered after the scrollable body starts. */
const bodyOf = (html: string) => html.slice(html.indexOf('overflow-y-auto'));

test('every dismissible dialog has a 48px close button outside the scrollable body', () => {
  const dialogs: Record<string, ReactElement> = { market, pause, victory, dialogue };
  for (const [name, dialog] of Object.entries(dialogs)) {
    const html = renderToStaticMarkup(dialog);
    assert.match(html, /role="dialog" aria-modal="true"/, name);
    assert.match(html, CLOSE_BUTTON, name);
    assert.match(html, /overflow-y-auto/, name);
    assert.doesNotMatch(bodyOf(html), /aria-label="Fechar"/, name);
  }
});

test('game over is a mandatory choice: both actions, no close button', () => {
  const html = renderToStaticMarkup(gameOver);
  assert.doesNotMatch(html, /aria-label="Fechar"/);
  assert.match(html, /Melhorar no Estaleiro/);
  assert.match(html, /Voltar ao início da perseguição/);
});

test('the market offers a quotes tab above the list and keeps every price in the page', () => {
  const html = renderToStaticMarkup(market);
  const beforeBody = html.slice(0, html.indexOf('overflow-y-auto'));
  assert.match(beforeBody, /Cotações/);
  for (const id of TRADE_ITEM_ORDER) {
    const quote = getMarketPrice(id, 'manaus', 'manha');
    if (quote.sellable) assert.ok(html.includes(formatBRL(quote.unitPrice)), id);
  }
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createInitialExpeditionState } from '../data/worldData';
import type { SlotView } from '../game/saveSlots';
import { DEFAULT_STORY_STATE } from '../game/storyLogic';
import { TitleScreen } from './TitleScreen';

const noop = () => {};

function render(slots: SlotView[], suggestedSlotId: 1 | 2 | 3 | null): string {
  return renderToStaticMarkup(
    <TitleScreen
      gradeBand="cartografo_9_11"
      slots={slots}
      suggestedSlotId={suggestedSlotId}
      onSelectGradeBand={noop}
      onStartNew={noop}
      onResume={noop}
      onDelete={noop}
    />,
  );
}

const count = (html: string, pattern: RegExp) => html.match(pattern)?.length ?? 0;

test('first visit offers three free slots and nothing to delete', () => {
  const html = render(
    [
      { slotId: 1, status: 'empty' },
      { slotId: 2, status: 'empty' },
      { slotId: 3, status: 'empty' },
    ],
    1,
  );
  assert.equal(count(html, />Nova história</g), 3);
  assert.equal(count(html, /data-start="true"/g), 1);
  assert.doesNotMatch(html, />Continuar</);
  assert.doesNotMatch(html, />Apagar</);
  assert.equal(count(html, /role="radio"/g), 2);
  assert.match(html, /aria-checked="true"[^>]*><div[^>]*>6º e 7º ano</);
  assert.match(html, /aria-checked="false"[^>]*><div[^>]*>8º e 9º ano</);
});

test('a saved story shows its summary; a damaged one can only be deleted', () => {
  const expedition = {
    ...createInitialExpeditionState('naturalista_12_14'),
    coins: 245,
    story: { ...DEFAULT_STORY_STATE, farolManausAceso: true, farolEncontroAceso: true },
  };
  const html = render(
    [
      {
        slotId: 1,
        status: 'ready',
        save: {
          schemaVersion: 3,
          slotId: 1,
          updatedAt: new Date(2026, 4, 9, 14, 30).getTime(),
          expedition,
        },
      },
      { slotId: 2, status: 'unreadable' },
      { slotId: 3, status: 'empty' },
    ],
    1,
  );
  assert.match(html, /Faróis 2\/6/);
  assert.match(html.replaceAll('<!-- -->', ''), /R\$ 245 · 8º e 9º ano/);
  assert.match(html, /09\/05\/2026/);
  assert.equal(count(html, />Continuar</g), 1);
  assert.equal(count(html, />Nova história</g), 1);
  assert.equal(count(html, />Apagar</g), 2);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { formatBRL } from '../data/format';
import { MANAUS_LANDMARKS } from '../data/manausLandmarks';
import { EXPEDITION_ITEMS } from '../data/worldData';
import { isMandatoryModal } from '../game/backLogic';
import { DEFAULT_GEAR, getMarketPrice, TRADE_ITEM_ORDER } from '../game/economyLogic';
import { DEFAULT_STORY_STATE } from '../game/storyLogic';
import type { AdaptiveState, LiveTelemetry, ModalType, StoryState } from '../types/game';
import { AtlasModal } from './AtlasModal';
import { BoatPrepModal } from './BoatPrepModal';
import { DialogueModal } from './DialogueModal';
import { FishingOverlay } from './FishingOverlay';
import { GuardianPuzzleModal } from './GuardianPuzzleModal';
import { InventoryModal } from './InventoryModal';
import { LandmarkModal } from './LandmarkModal';
import { MarketModal } from './MarketModal';
import { GameOverModal, PauseModal, VictoryModal } from './PauseVictoryModals';
import {
  AcelinoCareiroModal,
  AcelinoModal,
  AcelinoParintinsModal,
  ChaseBriefingModal,
  ChaseLostModal,
  FarolCareiroModal,
  FarolEncontroModal,
  FarolItacoatiaraModal,
  FarolNovoAiraoModal,
  FarolParintinsModal,
  FeiraJustaModal,
  FestaParintinsModal,
  FinalAtlasModal,
  FinalLockFlooded,
  FinalLockModal,
  FinalLockTurns,
  HoldChallengeModal,
  IaraDefesoModal,
  RotaCurupiraModal,
  RotaCurupiraPlan,
  StoryIntroModal,
} from './StoryModals';
import { TutorialOverlay } from './TutorialOverlay';
import { WorkshopModal } from './WorkshopModal';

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
    gradeBand="cartografo_9_11"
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
    gradeBand="cartografo_9_11"
    adaptive={ADAPTIVE}
    muted={false}
    onSelectGradeBand={noop}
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

const boatPrep = (selectedIds: string[]) => (
  <BoatPrepModal
    gradeBand="cartografo_9_11"
    adaptiveLevel={1}
    initialSelectedIds={selectedIds}
    onClose={noop}
    onConfirmExpedition={noop}
  />
);
const guardian = (municipality: 'careiro' | 'novo_airao' | 'parintins') => (
  <GuardianPuzzleModal
    municipality={municipality}
    gradeBand="cartografo_9_11"
    adaptiveLevel={1}
    seals={SEALS}
    onRecordAttempt={noop}
    onCompleteSeal={noop}
    onClose={noop}
  />
);
const workshop = (coins: number, notice: string | null = null) => (
  <WorkshopModal
    coins={coins}
    respect={10}
    upgrades={{ engineLevel: 1, hullLevel: 1, sonarLevel: 1 }}
    cargoRatio={0.2}
    hullHp={40}
    maxHullHp={100}
    fuel={50}
    maxFuel={100}
    foodCount={1}
    antidoteCount={1}
    notice={notice}
    onBuyUpgrade={noop}
    onBuySurvivalSupply={noop}
    onRepairAndRefuel={noop}
    onClose={noop}
  />
);
const inventory = (notice: string | null = null) => (
  <InventoryModal
    municipality="manaus"
    timeOfDay="manha"
    coins={100}
    currentCargoKg={12}
    maxCargoKg={30}
    selectedExpeditionItemIds={['bussola_solar']}
    inventory={{ fish_jaraqui: 2 }}
    gear={DEFAULT_GEAR}
    foodCount={1}
    antidoteCount={1}
    baitCount={0}
    isPoisoned={false}
    notice={notice}
    onEatInventoryItem={noop}
    onUseFood={noop}
    onUseAntidote={noop}
    onClose={noop}
  />
);
const atlas = (pageId?: string) => (
  <AtlasModal
    initialTab={pageId ? 'pages' : 'missions'}
    initialPageId={pageId}
    missionPhase="livre"
    completedPhases={[]}
    collectedPageIds={pageId ? [pageId] : []}
    seals={SEALS}
    trackedMunicipality="manaus"
    telemetry={{ playerX: 0, playerZ: 0 } as LiveTelemetry}
    notice={null}
    onTrackMunicipality={noop}
    onSelectReplayPhase={noop}
    onClose={noop}
  />
);

const calculation = {
  gradeBand: 'cartografo_9_11',
  onRecordAttempt: noop,
  onComplete: noop,
  onClose: noop,
} as const;
const lighthouse = { onContinue: noop, onOpenPage: noop };
const choice = { coins: 100, onResolve: noop };

/**
 * One of every dialog, so a new modal type does not compile without joining the
 * rules. Fishing is not one: it is an overlay on the live 3D scene.
 */
const DIALOGS: Record<Exclude<ModalType, 'fishing'>, ReactElement> = {
  market,
  pause,
  victory,
  gameover: gameOver,
  dialogue,
  landmark: <LandmarkModal landmarkId="teatro_amazonas" onClose={noop} />,
  boat_prep: boatPrep([]),
  guardian_puzzle: guardian('careiro'),
  workshop: workshop(100),
  inventory: inventory(),
  atlas: atlas(),
  hold_challenge: (
    <HoldChallengeModal onRecordAttempt={noop} onSolved={noop} onContinue={noop} onClose={noop} />
  ),
  feira_justa: <FeiraJustaModal {...calculation} />,
  iara_defeso: <IaraDefesoModal {...calculation} />,
  rota_curupira: <RotaCurupiraModal {...calculation} />,
  chase_briefing: <ChaseBriefingModal onStart={noop} />,
  chase_lost: <ChaseLostModal reason="timer" onRetry={noop} />,
  festa_parintins: <FestaParintinsModal {...calculation} />,
  farol_encontro: <FarolEncontroModal {...lighthouse} />,
  farol_careiro: <FarolCareiroModal {...lighthouse} />,
  farol_novo_airao: <FarolNovoAiraoModal {...lighthouse} releasedCount={2} />,
  farol_itacoatiara: <FarolItacoatiaraModal {...lighthouse} />,
  farol_parintins: <FarolParintinsModal {...lighthouse} />,
  story_intro: <StoryIntroModal onDone={noop} />,
  acelino: <AcelinoModal {...choice} />,
  acelino_careiro: <AcelinoCareiroModal {...choice} />,
  acelino_parintins: <AcelinoParintinsModal {...choice} />,
  final_lock: (
    <FinalLockModal gradeBand="cartografo_9_11" onRecordAttempt={noop} onOpened={noop} onClose={noop} />
  ),
  final_atlas: (
    <FinalAtlasModal
      feitos={{ farois: 6, peixesSoltos: 2, escolhasCaminhoDoRio: 3, paginasDoAtlas: 6, respeito: 90 }}
      onRioLivre={noop}
    />
  ),
};

/** Browse-only panels: each card has its own action, so there is no primary one to pin. */
const WITHOUT_FOOTER: ReadonlySet<string> = new Set(['market', 'inventory', 'atlas']);

const CLOSE_BUTTON = /<button[^>]*aria-label="Fechar"[^>]*class="[^"]*\bh-12 w-12 shrink-0\b/;

/** Splits a dialog into what stays pinned and what scrolls. */
function slots(dialog: ReactElement) {
  // React marks the seams between text nodes with empty comments.
  const html = renderToStaticMarkup(dialog).replaceAll('<!-- -->', '');
  const body = html.indexOf('journal-scroll');
  const feedback = html.indexOf('data-slot="feedback"');
  const footer = html.indexOf('data-slot="footer"');
  assert.ok(body > 0 && feedback > body, 'the feedback slot comes after the scrollable body');
  if (footer !== -1) assert.ok(footer > feedback, 'the feedback is right above the footer');
  return {
    html,
    top: html.slice(0, body),
    body: html.slice(body, feedback),
    feedback: html.slice(feedback, footer === -1 ? undefined : footer),
    footer: footer === -1 ? '' : html.slice(footer),
  };
}

test('every dialog uses the shell; only mandatory steps have no close button', () => {
  for (const [name, dialog] of Object.entries(DIALOGS)) {
    const { html, top } = slots(dialog);
    assert.match(html, /role="dialog" aria-modal="true"/, name);
    if (isMandatoryModal(name as ModalType)) {
      assert.doesNotMatch(html, /aria-label="Fechar"/, name);
    } else {
      assert.match(top, CLOSE_BUTTON, name);
      assert.equal(html.split('aria-label="Fechar"').length, 2, name);
    }
  }
});

test('the primary action is pinned in the footer', () => {
  for (const [name, dialog] of Object.entries(DIALOGS)) {
    if (!WITHOUT_FOOTER.has(name)) assert.match(slots(dialog).footer, /<button/, name);
  }
  assert.match(slots(<TutorialOverlay onDone={noop} />).footer, />Próximo</);
  assert.match(slots(<TutorialOverlay onDone={noop} />).top, CLOSE_BUTTON);
  for (const municipality of ['careiro', 'parintins'] as const) {
    assert.match(slots(guardian(municipality)).footer, /<button/, municipality);
  }
});

test('an overloaded clipboard shows totals, reasons and a disabled confirm without scrolling', () => {
  const { top, feedback, footer } = slots(boatPrep(EXPEDITION_ITEMS.map((i) => i.id)));
  assert.match(top, /83 \/ 42 kg/);
  assert.match(top, /passou 41 kg do limite/);
  assert.match(top, /110 \/ 70/);
  assert.match(top, /passou 40 moedas do limite/);
  assert.match(feedback, /data-tone="error"[^>]*>[^<]*sobrecarregado em 41 kg/);
  assert.match(feedback, /data-tone="error"[^>]*>[^<]*orçamento em 40 moedas/);
  assert.match(footer, /<button[^>]*disabled=""[^>]*>Confirmar carga/);
});

test('the clipboard explains what is missing and enables confirm once the load is valid', () => {
  const empty = slots(boatPrep([]));
  assert.match(empty.feedback, /data-tone="warning"[^>]*>Faltam instrumentos essenciais/);
  assert.match(empty.footer, /disabled=""/);

  const essentials = EXPEDITION_ITEMS.filter((i) => i.essential).map((i) => i.id);
  const noExtra = slots(boatPrep(essentials));
  assert.match(noExtra.feedback, /data-tone="warning"[^>]*>Inclua pelo menos 1/);
  assert.match(noExtra.footer, /disabled=""/);

  const valid = slots(boatPrep([...essentials, 'maraca_festiva']));
  assert.match(valid.top, /31 \/ 42 kg/);
  assert.match(valid.feedback, /data-tone="success"/);
  assert.doesNotMatch(valid.footer, /disabled=""/);
});

test('the 8th-9th clipboard asks for a better load until the fuel goal is met', () => {
  const upper = (ids: string[]) =>
    slots(
      <BoatPrepModal
        gradeBand="naturalista_12_14"
        adaptiveLevel={2}
        initialSelectedIds={[...EXPEDITION_ITEMS.filter((i) => i.essential).map((i) => i.id), ...ids]}
        onClose={noop}
        onConfirmExpedition={noop}
      />,
    );
  assert.match(upper(['galao_extra']).feedback, /data-tone="warning"[^>]*>Inclua pelo menos 2/);
  const noFuel = upper(['cesta_farinha', 'maraca_festiva']);
  assert.match(noFuel.feedback, /data-tone="warning"[^>]*>[^<]*mais combustível/);
  assert.match(noFuel.footer, /disabled=""/);
  assert.doesNotMatch(upper(['galao_extra', 'maraca_festiva']).footer, /disabled=""/);
});

test('the 8th-9th fair goes straight to the answers; 6th-7th places the objects first', () => {
  const lower = slots(<FeiraJustaModal {...calculation} />);
  assert.match(lower.footer, /Colocar cesta na banca/);
  const upper = slots(<FeiraJustaModal {...calculation} gradeBand="naturalista_12_14" />);
  assert.equal(upper.footer.match(/<button/g)?.length, 3);
  assert.doesNotMatch(upper.body, /0 de 0/);
});

test('the pause menu offers both grade bands and says that progress stays', () => {
  const { body } = slots(pause);
  assert.equal(body.match(/role="radio"/g)?.length, 2);
  assert.match(body, /8º e 9º ano/);
  assert.match(body, /mantém o seu progresso/);
});

test('clipboard cards are toggles without prose; descriptions open on demand', () => {
  const { body } = slots(boatPrep(['bussola_solar']));
  assert.equal(body.match(/aria-pressed="true"/g)?.length, 1);
  assert.equal(body.match(/aria-pressed=/g)?.length, EXPEDITION_ITEMS.length);
  const [cards, details] = body.split('<details');
  for (const item of EXPEDITION_ITEMS) {
    assert.ok(cards.includes(item.name), item.id);
    assert.ok(!cards.includes(item.description), item.id);
    assert.ok(details.includes(item.description), item.id);
  }
});

test('limits stay pinned above the scrolling choices', () => {
  assert.match(slots(inventory()).top, /12 \/ 30 kg/);
  assert.match(slots(market).top, /Carga [^<]*30/);
  assert.match(slots(workshop(100)).top, /40 \/ 100/);
  assert.match(slots(DIALOGS.hold_challenge).top, /Limite de peso do porão/);
});

test('results of an action appear inside the dialog, since it covers the HUD toast', () => {
  assert.match(slots(workshop(100, 'Melhoria instalada!')).feedback, /Melhoria instalada!/);
  assert.match(slots(inventory('Vida e Fome já estão cheias!')).feedback, /já estão cheias!/);
});

test('a purchase out of reach says how much it takes', () => {
  assert.match(slots(workshop(0)).footer, /disabled=""[^>]*>Reparar Casco \+ Tanque: precisa de R\$ 25/);
  assert.match(slots(workshop(0)).body, /Precisa de R\$ 20/);
});

test('an Atlas page opened directly offers the way back to the index', () => {
  assert.match(slots(atlas('page_curupira')).top, /Todas as páginas/);
  assert.doesNotMatch(slots(atlas()).top, /Todas as páginas/);
});

test('the catch card keeps the full-load warning next to the pinned actions', () => {
  const html = renderToStaticMarkup(
    <FishingOverlay
      fishing={{
        active: true,
        spotId: 'spot',
        spotLabel: 'Deck',
        waterType: 'rio',
        municipality: 'manaus',
        phase: 'caught',
        tension: 0,
        redZoneRatio: 0,
        slackRatio: 0,
        distanceM: 1,
        startDistanceM: 10,
        fishPulling: false,
        isReeling: false,
        fishJumping: false,
        escapeReason: null,
        caughtFishId: 'fish_jaraqui',
        caughtQty: 1,
        caughtSizeCm: 30,
        cleanCaptureBonus: false,
      }}
      timeOfDay="manha"
      gear={DEFAULT_GEAR}
      baitCount={0}
      useBait={false}
      currentCargoKg={30}
      maxCargoKg={30}
      onToggleUseBait={noop}
      onCast={noop}
      onSetReeling={noop}
      onKeepFish={noop}
      onEatFishNow={noop}
      onRetry={noop}
      onExit={noop}
    />,
  );
  const pinned = html.slice(html.indexOf('data-slot="footer"'));
  assert.match(pinned, /Carga cheia/);
  assert.match(pinned, /data-testid="fishing-eat-btn"/);
  assert.match(html, /max-h-\[62dvh\]/);
});

test('game over is a mandatory choice: both actions, no close button', () => {
  const html = renderToStaticMarkup(gameOver);
  assert.doesNotMatch(html, /aria-label="Fechar"/);
  assert.match(html, /Melhorar no Estaleiro/);
  assert.match(html, /Voltar ao início da perseguição/);
});

/** Text of the only paragraph in a dialog body, split into sentences. */
function sentences(dialog: ReactElement): string[] {
  const paragraphs = [...slots(dialog).body.matchAll(/<p [^>]*>(.*?)<\/p>/g)];
  assert.equal(paragraphs.length, 1, 'short dialog: a single paragraph');
  return paragraphs[0][1].replace(/<[^>]+>/g, '').match(/[^.!?]+[.!?]/g) ?? [];
}

test('every Manaus landmark is one short screen with one way on', () => {
  for (const { id, name } of MANAUS_LANDMARKS) {
    const dialog = <LandmarkModal landmarkId={id} onClose={noop} />;
    const { top, footer } = slots(dialog);
    assert.ok(top.includes(name), id);
    assert.ok(sentences(dialog).length <= 2, id);
    assert.equal(footer.match(/<button/g)?.length, 1, id);
  }
});

test('losing the chase is two sentences and one way on, for either reason', () => {
  for (const reason of ['hull', 'timer'] as const) {
    const dialog = <ChaseLostModal reason={reason} onRetry={noop} />;
    const { html, footer } = slots(dialog);
    assert.equal(sentences(dialog).length, 2, reason);
    assert.equal(html.match(/<button/g)?.length, 1, reason);
    assert.match(footer, />Voltar ao início da perseguição</, reason);
  }
});

test('the chase briefing is short and states gates and time', () => {
  assert.ok(sentences(DIALOGS.chase_briefing).length <= 2);
  assert.match(slots(DIALOGS.chase_briefing).body, /6 portais em 60 segundos/);
  assert.match(slots(DIALOGS.chase_briefing).footer, />Começar a perseguição</);
});

test('Itacoatiara opens with a short arrival, before any calculation', () => {
  const { top, body, footer } = slots(DIALOGS.rota_curupira);
  assert.match(top, /Chegada a Itacoatiara/);
  assert.ok(sentences(DIALOGS.rota_curupira).length <= 2);
  assert.match(body, /Uatumã/);
  assert.equal(footer.match(/<button/g)?.length, 1);
});

test('the route plan starts at the first of its steps in each grade band', () => {
  for (const [gradeBand, total] of [['cartografo_9_11', 4], ['naturalista_12_14', 3]] as const) {
    const plan = slots(<RotaCurupiraPlan {...calculation} gradeBand={gradeBand} />);
    assert.match(plan.top, new RegExp(`>1 / ${total}<`), gradeBand);
    assert.match(plan.body, /Plano 1/, gradeBand);
    assert.equal(plan.footer.match(/<button/g)?.length, 3, gradeBand);
  }
});

test('the Itacoatiara lighthouse shows the reward and the way to Parintins', () => {
  const { body, footer } = slots(DIALOGS.farol_itacoatiara);
  assert.match(body, /\+R\$ 40 e \+80 de Respeito/);
  assert.match(body, /5 de 6/);
  assert.match(footer, />Navegar para Parintins</);
});

test('the ports on each side point to Itacoatiara until its lighthouse is lit', () => {
  const novo: StoryState = {
    ...DEFAULT_STORY_STATE,
    farolManausAceso: true,
    farolEncontroAceso: true,
    farolCareiroAceso: true,
    farolNovoAiraoAceso: true,
  };
  const talk = (speakerId: string, story: StoryState) =>
    renderToStaticMarkup(
      <DialogueModal
        speakerId={speakerId}
        seals={SEALS}
        story={story}
        onClose={noop}
        onTriggerAction={noop}
      />,
    );
  for (const speakerId of ['mestre_joaquim', 'cantadora_iracema']) {
    assert.match(talk(speakerId, novo), /Itacoatiara/, speakerId);
  }
  assert.doesNotMatch(talk('cantadora_iracema', novo), /Santuário da Iara/);
  const lit = { ...novo, farolItacoatiaraAceso: true };
  assert.match(talk('cantadora_iracema', lit), />Repartir a festa dos dois bois</);
});

test('the final lock opens with the rule, and each turn keeps the water and the answers in view', () => {
  assert.equal(sentences(DIALOGS.final_lock).length, 2);
  assert.match(slots(DIALOGS.final_lock).body, /3 erros/);
  for (const gradeBand of ['cartografo_9_11', 'naturalista_12_14'] as const) {
    const turns = slots(
      <FinalLockTurns
        gradeBand={gradeBand}
        onRecordAttempt={noop}
        onOpened={noop}
        onFlooded={noop}
        onClose={noop}
      />,
    );
    assert.match(turns.top, /Luzes na trava: 0 de 6/, gradeBand);
    assert.match(turns.top, /Água: 0 de 3 marcas/, gradeBand);
    assert.match(turns.top, CLOSE_BUTTON, gradeBand);
    assert.equal(turns.footer.match(/<button/g)?.length, 3, gradeBand);
  }
});

test('a flooded lock is short, shows the missed calculation and restarts only the lock', () => {
  const dialog = <FinalLockFlooded missedExplanation="2 + 2 = 4." onRetry={noop} onClose={noop} />;
  const { body, feedback, footer } = slots(dialog);
  assert.equal(sentences(dialog).length, 2);
  assert.match(body, /faróis continuam acesos/);
  assert.match(feedback, /2 \+ 2 = 4\./);
  assert.match(footer, />Voltar ao início da trava</);
});

test('Dona Raimunda offers the lock only while it waits with six lighthouses lit', () => {
  const allLit: StoryState = {
    ...DEFAULT_STORY_STATE,
    farolManausAceso: true,
    farolEncontroAceso: true,
    farolCareiroAceso: true,
    farolNovoAiraoAceso: true,
    farolItacoatiaraAceso: true,
    farolParintinsAceso: true,
  };
  const talk = (story: StoryState) =>
    renderToStaticMarkup(
      <DialogueModal
        speakerId="dona_raimunda"
        seals={{ ...SEALS, manaus: true }}
        story={story}
        onClose={noop}
        onTriggerAction={noop}
      />,
    );
  assert.match(talk(allLit), />Abrir a trava do Atlas</);
  assert.doesNotMatch(talk({ ...allLit, farolParintinsAceso: false }), /trava/);
  assert.doesNotMatch(talk({ ...allLit, finalLockOpened: true }), /trava/);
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

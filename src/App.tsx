import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { amazonAudio } from './audio/amazonAudio';
import { AtlasModal } from './components/AtlasModal';
import { BoatPrepModal } from './components/BoatPrepModal';
import { DialogueModal } from './components/DialogueModal';
import { FishingOverlay } from './components/FishingOverlay';
import { GameHUD } from './components/GameHUD';
import { GuardianPuzzleModal } from './components/GuardianPuzzleModal';
import { InventoryModal } from './components/InventoryModal';
import { LandmarkModal } from './components/LandmarkModal';
import { MarketModal } from './components/MarketModal';
import { NoticeStack, type Notice } from './components/NoticeStack';
import { GameOverModal, PauseModal, VictoryModal } from './components/PauseVictoryModals';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls, type VirtualInput } from './components/TouchControls';
import { TutorialOverlay } from './components/TutorialOverlay';
import { useBackGuard } from './components/useBackGuard';
import { useCompactMode } from './components/useCompactMode';
import { useVersionCheck } from './components/useVersionCheck';
import { WorkshopModal } from './components/WorkshopModal';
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
  FinalLockModal,
  HoldChallengeModal,
  IaraDefesoModal,
  RotaCurupiraModal,
  StoryIntroModal,
} from './components/StoryModals';
import {
  canOpenPanelByShortcut,
  canShowUpdateNotice,
  resolveBackAction,
  shouldPauseOnFullscreenExit,
} from './game/backLogic';
import { canOpenFinalLock } from './game/finalLockLogic';
import { changeGradeBand } from './game/gradeBand';
import { shouldOpenHoldChallenge } from './game/holdLogic';
import {
  deleteSlot,
  listSlots,
  migrateLegacySave,
  readActiveSlotId,
  readSlot,
  suggestSlotId,
  writeActiveSlotId,
  writeSlot,
  type SaveStorage,
  type SlotId,
} from './game/saveSlots';
import {
  DEFAULT_STORY_STATE,
  escolhasCaminhoDoRio,
  faroisAcesos,
  getCurrentObjective,
  getStoryDestination,
  getStoryObjective,
  type AcelinoOutcome,
} from './game/storyLogic';
import { updateAdaptiveState } from './data/mathEngine';
import {
  ATLAS_PAGES,
  createInitialExpeditionState,
  DIALOGUES,
  EXPEDITION_ITEMS,
  ITACOATIARA_ARRIVAL_RADIUS,
  ITACOATIARA_POI,
  MUNICIPALITIES,
} from './data/worldData';
import { AmazonWorldEngine, type EngineSyncState } from './game/AmazonWorldEngine';
import {
  computeTotalCargoKg,
  getConservationReward,
  getEffectiveMaxCargoKg,
  TRADE_ITEMS,
  type TradeItemMeta,
} from './game/economyLogic';
import {
  applyUpgradePurchase,
  getNextMissionPhase,
  getPhaseAfterGuardianSeal,
  MISSION_PHASES,
} from './game/missionLogic';
import { computeDefeatCargoPenalty } from './game/survivalLogic';
import type {
  ActiveModal,
  BoatUpgrades,
  DialogueActionType,
  GameScreen,
  GradeBand,
  GuardianSealId,
  InteractableHint,
  LiveTelemetry,
  MissionBannerEvent,
  MissionPhaseId,
  MunicipalityId,
  PersistedExpeditionState,
  ShopItemId,
  StoryPendingStep,
  TimeOfDayPreset,
  TradeItemId,
} from './types/game';

const TIME_CYCLE: TimeOfDayPreset[] = ['entardecer', 'manha', 'crepusculo'];

const INITIAL_TELEMETRY: LiveTelemetry = {
  playerMode: 'foot',
  currentMunicipality: 'manaus',
  nearestMunicipality: 'manaus',
  playerX: 0,
  playerZ: 10,
  headingRad: Math.PI,
  speedKnots: 0,
  targetBearingDeg: 0,
  targetDistanceM: 40,
  interactable: null,
  hullHp: 100,
  maxHullHp: 100,
  turboCharge: 100,
  sonarCooldownPct: 100,
  wantedStars: 0,
  missionProgressCurrent: 0,
  missionProgressTotal: 1,
  missionTimerSec: null,
  activeObjectivePos: [5.5, 9.5],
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

/** Null when the browser blocks storage; the game still runs, with a visible warning. */
function getSaveStorage(): SaveStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const saveStorage = getSaveStorage();

function readSlots() {
  const slots = listSlots(saveStorage);
  return { slots, suggestedSlotId: suggestSlotId(slots, readActiveSlotId(saveStorage)) };
}

function openSaves() {
  const migrationFailed = migrateLegacySave(saveStorage, Date.now()) === 'failed';
  const { slots, suggestedSlotId } = readSlots();
  const suggested = slots.find((slot) => slot.slotId === suggestedSlotId);
  return {
    migrationFailed,
    slots,
    suggestedSlotId,
    expedition: suggested?.status === 'ready' ? suggested.save.expedition : null,
  };
}

export default function App() {
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [boot] = useState(openSaves);
  const [slotList, setSlotList] = useState<ReturnType<typeof readSlots>>(boot);
  // On the title screen this is only scenery; nothing is saved without an active slot.
  const [expedition, setExpedition] = useState<PersistedExpeditionState>(
    () => boot.expedition ?? createInitialExpeditionState(),
  );
  const [activeSlotId, setActiveSlotId] = useState<SlotId | null>(() =>
    autostart ? boot.suggestedSlotId : null,
  );
  const [newStoryBand, setNewStoryBand] = useState<GradeBand>(expedition.ageProfile);
  /** Exact object already in storage, so that opening a story does not rewrite it. */
  const persistedRef = useRef<PersistedExpeditionState | null>(boot.expedition);
  const [saveError, setSaveError] = useState<'migration' | 'write' | null>(() =>
    boot.migrationFailed ? 'migration' : null,
  );
  const [saveErrorDismissed, setSaveErrorDismissed] = useState(false);
  const [backWarning, setBackWarning] = useState<string | null>(null);
  const { updateAvailable, dismiss: dismissUpdate } = useVersionCheck();

  const [screen, setScreen] = useState<GameScreen>(() => (autostart ? 'playing' : 'title'));
  const [modal, setModal] = useState<ActiveModal>(null);
  /**
   * Story chase: 0 while it is not running, then the number of the current try.
   * Never saved, so a reload finds only the pending briefing and starts over.
   */
  const [chaseAttempt, setChaseAttempt] = useState(0);
  const activePhase: MissionPhaseId =
    chaseAttempt > 0 ? 'itacoatiara_chase' : expedition.missionPhase;
  const compact = useCompactMode();
  // null = untouched: the routes dock follows the compact flag until the player toggles it.
  const [dockOverride, setDockOverride] = useState<boolean | null>(null);
  const dockCollapsed = dockOverride ?? compact;
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [missionBanner, setMissionBanner] = useState<MissionBannerEvent | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [engineLoading, setEngineLoading] = useState(true);
  const [engineFailed, setEngineFailed] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [lastIaraReleased, setLastIaraReleased] = useState(2);

  const [telemetry, setTelemetry] = useState<LiveTelemetry>(INITIAL_TELEMETRY);

  const [useBaitPref, setUseBaitPref] = useState<boolean>(true);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AmazonWorldEngine | null>(null);
  /** The engine still shows another story and must replace it instead of applying differences. */
  const engineLoadPendingRef = useRef(autostart);
  const toastTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  const showMissionBanner = useCallback((event: MissionBannerEvent) => {
    setMissionBanner(event);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setMissionBanner(null), 4200);
  }, []);

  // Mirror game state to document.body.dataset.state
  useEffect(() => {
    const state =
      screen === 'title'
        ? 'title'
        : modal?.type === 'pause'
          ? 'paused'
          : modal?.type === 'gameover' || modal?.type === 'chase_lost' || modal?.type === 'victory'
            ? 'gameover'
            : 'playing';
    document.body.dataset.state = state;
  }, [screen, modal]);

  // A snake attack needs the whole screen: close the details panel.
  useEffect(() => {
    if (telemetry.grappleActive || screen !== 'playing') setDetailsOpen(false);
  }, [telemetry.grappleActive, screen]);

  const persistExpedition = useCallback(
    (slotId: SlotId, next: PersistedExpeditionState): boolean => {
      const saved = writeSlot(saveStorage, slotId, next, Date.now());
      if (saved) {
        persistedRef.current = next;
        setSaveErrorDismissed(false);
      }
      setSaveError(saved ? null : 'write');
      return saved;
    },
    [],
  );

  // Persist expedition progress automatically, only into the slot being played
  useEffect(() => {
    if (activeSlotId === null || expedition === persistedRef.current) return;
    persistExpedition(activeSlotId, expedition);
  }, [activeSlotId, expedition, persistExpedition]);

  /** Saves now, with the current position, before leaving the running story. */
  const saveBeforeLeaving = (): boolean => {
    if (activeSlotId === null) return true;
    const playerPosition = engineRef.current?.getPlayerState() ?? expedition.playerPosition;
    const saved = persistExpedition(activeSlotId, { ...expedition, playerPosition });
    if (!saved) setSaveErrorDismissed(false);
    return saved;
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      const engine = engineRef.current;
      // Before the engine loads this story, its position belongs to another one.
      if (screen !== 'playing' || !engine || engineLoadPendingRef.current) return;
      const pos = engine.getPlayerState();
      setExpedition((prev) => {
        const old = prev.playerPosition;
        if (old && Math.hypot(old.x - pos.x, old.z - pos.z) < 0.5 && old.mode === pos.mode) {
          return prev;
        }
        return { ...prev, playerPosition: pos };
      });
    }, 3000);
    return () => window.clearInterval(id);
  }, [screen]);

  const expeditionItemsWeightKg = useMemo(
    () =>
      EXPEDITION_ITEMS.filter((i) => expedition.selectedItemIds.includes(i.id)).reduce(
        (acc, i) => acc + i.weightKg,
        0,
      ),
    [expedition.selectedItemIds],
  );

  const effectiveMaxCargoKg = useMemo(
    () => getEffectiveMaxCargoKg(expedition.maxCargoKg, expedition.gear),
    [expedition.maxCargoKg, expedition.gear],
  );

  const currentCargoKg = useMemo(
    () =>
      computeTotalCargoKg({
        expeditionItemsWeightKg,
        inventory: expedition.inventory,
        gear: expedition.gear,
        foodCount: expedition.foodCount,
        antidoteCount: expedition.antidoteCount,
        baitCount: expedition.baitCount,
      }),
    [
      expeditionItemsWeightKg,
      expedition.inventory,
      expedition.gear,
      expedition.foodCount,
      expedition.antidoteCount,
      expedition.baitCount,
    ],
  );

  const cargoStateRef = useRef({ currentCargoKg, effectiveMaxCargoKg });
  useEffect(() => {
    cargoStateRef.current = { currentCargoKg, effectiveMaxCargoKg };
  }, [currentCargoKg, effectiveMaxCargoKg]);

  const engineSyncState = useMemo<EngineSyncState>(
    () => ({
      screen,
      modalOpen: modal !== null,
      boatPrepared: expedition.boatPrepared,
      cargoRatio: currentCargoKg / Math.max(1, effectiveMaxCargoKg),
      cargoItemCount: expedition.selectedItemIds.length,
      fuel: expedition.fuel,
      seals: expedition.seals,
      collectedPageIds: expedition.collectedPageIds,
      collectedCrateIds: expedition.collectedCrateIds,
      openedChestIds: expedition.openedChestIds,
      clearedTrailIds: expedition.clearedTrailIds,
      collectedForageIds: expedition.collectedForageIds,
      foodCount: expedition.foodCount,
      antidoteCount: expedition.antidoteCount,
      gear: expedition.gear,
      trackedMunicipality: expedition.trackedMunicipality,
      heartAwakened: expedition.heartAwakened,
      missionPhase: activePhase,
      storyDestination: getStoryDestination(activePhase, expedition.story),
      itacoatiaraLit: Boolean(expedition.story?.farolItacoatiaraAceso),
      upgrades: expedition.upgrades,
      timeOfDay: expedition.timeOfDay,
      ageProfile: expedition.ageProfile,
    }),
    [screen, modal, expedition, activePhase, currentCargoKg, effectiveMaxCargoKg],
  );
  const engineInputRef = useRef({ sync: engineSyncState, position: expedition.playerPosition });
  engineInputRef.current = { sync: engineSyncState, position: expedition.playerPosition };

  /** Closes the current dialog; a workshop opened from "game over" returns to that choice. */
  const closeModal = useCallback(() => {
    setModal((prev) => (prev?.type === 'workshop' && prev.returnTo ? prev.returnTo : null));
  }, []);

  // A pending story step reopens on its own: after a reload, when resuming the
  // slot, or when closing the Atlas page opened from that step.
  // The chase briefing waits while the chase itself is running.
  const pendingStep = expedition.story?.pendingStep ?? null;
  useLayoutEffect(() => {
    if (screen === 'playing' && modal === null && pendingStep && chaseAttempt === 0) {
      setModal({ type: pendingStep });
    }
  }, [screen, modal, pendingStep, chaseAttempt]);

  const openStoryStep = (step: StoryPendingStep) => {
    setExpedition((prev) => ({
      ...prev,
      story: { ...DEFAULT_STORY_STATE, ...prev.story, pendingStep: step },
    }));
    setModal({ type: step });
  };

  /** Opens what a shrine holds now. Characters who send the player there use it too. */
  const openShrine = useCallback(
    (municipality: Exclude<MunicipalityId, 'manaus'>) => {
      const story = expedition.story;
      // Fase C: em Parintins, a festa só abre depois do farol de Itacoatiara.
      if (municipality === 'parintins' && story?.farolNovoAiraoAceso) {
        if (!story.farolItacoatiaraAceso) {
          setModal(null);
          showToast('Antes da festa, acenda o Farol de Itacoatiara com o Curupira.');
          return;
        }
        if (!story.farolParintinsAceso) {
          setModal({ type: 'festa_parintins' });
          return;
        }
      }
      // Fase B: em Novo Airão, com Careiro aceso, o santuário é da Iara.
      if (
        municipality === 'novo_airao' &&
        story?.farolCareiroAceso &&
        !story.farolNovoAiraoAceso
      ) {
        setModal({ type: 'iara_defeso' });
        return;
      }
      setModal({ type: 'guardian_puzzle', municipality });
    },
    [showToast, expedition.story],
  );

  const handleWorldInteract = useCallback(
    (hint: InteractableHint) => {
      if (hint.kind === 'story_port') {
        amazonAudio.playClick();
        setModal({ type: 'rota_curupira' });
        return;
      }

      if (hint.kind === 'fishing' && hint.spotId) {
        engineRef.current?.startFishingAtSpot(hint.spotId);
        return;
      }

      if (hint.kind === 'landmark' && hint.landmarkId) {
        amazonAudio.playClick();
        setModal({ type: 'landmark', landmarkId: hint.landmarkId });
        return;
      }

      if (hint.kind === 'market') {
        amazonAudio.playClick();
        // Fase B: em Careiro, com o Encontro aceso, a banca é a feira justa.
        if (
          hint.municipality === 'careiro' &&
          expedition.story?.farolEncontroAceso &&
          !expedition.story?.farolCareiroAceso
        ) {
          setModal({ type: 'feira_justa' });
          return;
        }
        setModal({ type: 'market', municipality: hint.municipality });
        return;
      }

      if (hint.kind === 'page' && hint.pageId) {
        const page = ATLAS_PAGES.find((p) => p.id === hint.pageId);
        amazonAudio.playPageCollect();
        setExpedition((prev) => {
          if (prev.collectedPageIds.includes(hint.pageId!)) return prev;
          return {
            ...prev,
            respect: prev.respect + 35,
            collectedPageIds: [...prev.collectedPageIds, hint.pageId!],
          };
        });
        if (page) {
          showToast(`Página do Atlas coletada: "${page.title}" (+35 Respeito)`);
        }
        return;
      }

      if (hint.kind === 'npc' && hint.speakerId) {
        amazonAudio.playClick();
        const speaker = DIALOGUES[hint.speakerId];
        if (hint.speakerId === 'dona_raimunda') {
          setExpedition((prev) => ({
            ...prev,
            story: { ...DEFAULT_STORY_STATE, ...prev.story, atlasReceived: true },
          }));
        }
        if (speaker?.grantsPageId) {
          setExpedition((prev) => {
            if (prev.collectedPageIds.includes(speaker.grantsPageId!)) return prev;
            return {
              ...prev,
              collectedPageIds: [...prev.collectedPageIds, speaker.grantsPageId!],
            };
          });
        }
        setModal({ type: 'dialogue', targetId: hint.speakerId });
        return;
      }

      if (hint.kind === 'shrine' && hint.municipality !== 'manaus') {
        amazonAudio.playClick();
        openShrine(hint.municipality);
      }
    },
    [showToast, expedition.story, openShrine],
  );

  /** Starts the story chase, or restarts it from the beginning, always with a full tank. */
  const startChase = () => {
    amazonAudio.playClick();
    setExpedition((prev) => ({ ...prev, fuel: prev.maxFuel }));
    setChaseAttempt((n) => n + 1);
    setModal(null);
  };

  /** The medicine reached Uatumã: the Itacoatiara lighthouse lights up and the route goes on to Parintins. */
  const handleChaseWon = useCallback(() => {
    const { rewardCoins, rewardRespect } = MISSION_PHASES.itacoatiara_chase;
    amazonAudio.playMissionPassed();
    setChaseAttempt(0);
    setExpedition((prev) => ({
      ...prev,
      coins: prev.coins + rewardCoins,
      respect: prev.respect + rewardRespect,
      fuel: prev.maxFuel,
      trackedMunicipality: 'parintins',
      story: {
        ...DEFAULT_STORY_STATE,
        ...prev.story,
        farolItacoatiaraAceso: true,
        pendingStep: null,
      },
      collectedPageIds: prev.collectedPageIds.includes('page_curupira')
        ? prev.collectedPageIds
        : [...prev.collectedPageIds, 'page_curupira'],
    }));
    setModal({ type: 'farol_itacoatiara' });
  }, []);

  const handleActionPhaseCompleted = useCallback(
    (phase: MissionPhaseId) => {
      if (phase === 'itacoatiara_chase') {
        handleChaseWon();
        return;
      }
      const meta = MISSION_PHASES[phase];
      const nextPhase = getNextMissionPhase(phase);
      const nextMeta = MISSION_PHASES[nextPhase];
      amazonAudio.playMissionPassed();

      setExpedition((prev) => ({
        ...prev,
        coins: prev.coins + meta.rewardCoins,
        respect: prev.respect + meta.rewardRespect,
        fuel: prev.maxFuel,
        missionPhase: nextPhase,
        trackedMunicipality: nextMeta.municipality,
        completedPhases: prev.completedPhases.includes(phase)
          ? prev.completedPhases
          : [...prev.completedPhases, phase],
      }));

      showMissionBanner({
        kind: 'passed',
        title: meta.title,
        subtitle: `Próximo objetivo: ${nextMeta.title}`,
        rewardCoins: meta.rewardCoins,
        rewardRespect: meta.rewardRespect,
      });
    },
    [showMissionBanner, handleChaseWon],
  );

  const handleActionPhaseFailed = useCallback((reason: 'hull' | 'timer', phase: MissionPhaseId) => {
    amazonAudio.playWrong();
    if (phase === 'itacoatiara_chase') {
      setModal({ type: 'chase_lost', reason });
      return;
    }
    setModal({
      type: 'gameover',
      reason,
      phaseLabel: MISSION_PHASES[phase].chapterName,
    });
  }, []);

  const handleCrateCollected = useCallback(
    (crateId: string, rewardCoins: number, label: string) => {
      setExpedition((prev) => {
        if (prev.collectedCrateIds.includes(crateId)) return prev;
        return {
          ...prev,
          coins: prev.coins + rewardCoins,
          respect: prev.respect + 25,
          collectedCrateIds: [...prev.collectedCrateIds, crateId],
        };
      });
      showToast(`${label} coletada · +R$ ${rewardCoins} e +25 Respeito!`);
    },
    [showToast],
  );

  const handleChestOpened = useCallback(
    (
      chestId: string,
      rewardCoins: number,
      rewardFood: number,
      rewardAntidotes: number,
      label: string,
    ) => {
      setExpedition((prev) => {
        if (prev.openedChestIds.includes(chestId)) return prev;
        return {
          ...prev,
          coins: prev.coins + rewardCoins,
          respect: prev.respect + 35,
          foodCount: prev.foodCount + rewardFood,
          antidoteCount: prev.antidoteCount + rewardAntidotes,
          openedChestIds: [...prev.openedChestIds, chestId],
        };
      });
      const lootParts: string[] = [`+R$ ${rewardCoins}`];
      if (rewardFood > 0) lootParts.push(`+${rewardFood} Frutas`);
      if (rewardAntidotes > 0) lootParts.push(`+${rewardAntidotes} kit de socorro`);
      showToast(`${label} aberto · ${lootParts.join(' · ')}!`);
    },
    [showToast],
  );

  const handlePlayerDefeated = useCallback(
    (municipality: MunicipalityId) => {
      const essentialIds = EXPEDITION_ITEMS.filter((i) => i.essential).map((i) => i.id);
      let penaltySummary = '';
      setExpedition((prev) => {
        const penalty = computeDefeatCargoPenalty({
          selectedItemIds: prev.selectedItemIds,
          essentialItemIds: essentialIds,
          coins: prev.coins,
          foodCount: prev.foodCount,
        });
        const lostItem = penalty.lostItemId
          ? EXPEDITION_ITEMS.find((i) => i.id === penalty.lostItemId)?.name
          : null;
        const losses: string[] = [];
        if (lostItem) losses.push(lostItem);
        if (penalty.lostCoins > 0) losses.push(`R$ ${penalty.lostCoins}`);
        if (penalty.lostFood > 0) losses.push(`${penalty.lostFood} ração`);
        penaltySummary =
          losses.length > 0
            ? `Parte da carga foi perdida na mata: ${losses.join(', ')}.`
            : 'Você voltou seguro ao porto para recuperar as forças.';
        return {
          ...prev,
          selectedItemIds: penalty.selectedItemIds,
          coins: penalty.coins,
          foodCount: penalty.foodCount,
        };
      });

      window.setTimeout(() => {
        showMissionBanner({
          kind: 'alert',
          title: `Resgatado em ${MUNICIPALITIES[municipality].name}`,
          subtitle:
            penaltySummary || 'Você desmaiou e acordou no último porto, em segurança, sem perder a carga.',
        });
      }, 20);
    },
    [showMissionBanner],
  );

  const handleForageCollected = useCallback(
    (forageId: string, itemId: TradeItemId, label: string) => {
      const meta = TRADE_ITEMS[itemId];
      const { currentCargoKg: curKg, effectiveMaxCargoKg: maxKg } = cargoStateRef.current;
      if (curKg + meta.weightKg > maxKg + 0.05) {
        amazonAudio.playWrong();
        showToast(
          `Mochila cheia (${curKg}/${maxKg} kg)! Venda itens na Feira ou compre uma Mochila Maior.`,
        );
        return;
      }
      setExpedition((prev) => {
        if (prev.collectedForageIds.includes(forageId)) return prev;
        return {
          ...prev,
          respect: prev.respect + 15,
          collectedForageIds: [...prev.collectedForageIds, forageId],
          inventory: {
            ...prev.inventory,
            [itemId]: (prev.inventory[itemId] ?? 0) + 1,
          },
        };
      });
      showToast(`${label} coletado: +1 ${meta.name} (${meta.weightKg} kg)!`);
    },
    [showToast],
  );

  const handleTrailCleared = useCallback(
    (trailId: string, rewardItemId: TradeItemId, rewardCoins: number, label: string) => {
      const meta = TRADE_ITEMS[rewardItemId];
      const { currentCargoKg: curKg, effectiveMaxCargoKg: maxKg } = cargoStateRef.current;
      const fitsItem = curKg + meta.weightKg <= maxKg + 0.05;

      setExpedition((prev) => {
        if (prev.clearedTrailIds.includes(trailId)) return prev;
        return {
          ...prev,
          coins: prev.coins + rewardCoins + (fitsItem ? 0 : 15),
          respect: prev.respect + 40,
          clearedTrailIds: [...prev.clearedTrailIds, trailId],
          inventory: fitsItem
            ? {
                ...prev.inventory,
                [rewardItemId]: (prev.inventory[rewardItemId] ?? 0) + 1,
              }
            : prev.inventory,
        };
      });
      showToast(
        fitsItem
          ? `${label} aberta com o Facão! +1 ${meta.name} e +R$ ${rewardCoins}`
          : `${label} aberta com o Facão! +R$ ${rewardCoins + 15} (mochila cheia)`,
      );
    },
    [showToast],
  );

  const handleConsumableUsed = useCallback((kind: 'food' | 'antidote') => {
    setExpedition((prev) => ({
      ...prev,
      foodCount: kind === 'food' ? Math.max(0, prev.foodCount - 1) : prev.foodCount,
      antidoteCount:
        kind === 'antidote' ? Math.max(0, prev.antidoteCount - 1) : prev.antidoteCount,
    }));
  }, []);

  const fishingPrefsRef = useRef({ useBaitPref, baitCount: expedition.baitCount });
  useEffect(() => {
    fishingPrefsRef.current = { useBaitPref, baitCount: expedition.baitCount };
  }, [useBaitPref, expedition.baitCount]);

  const handleCastFishingLine = useCallback(() => {
    const { useBaitPref: pref, baitCount } = fishingPrefsRef.current;
    const actuallyUseBait = pref && baitCount > 0;
    if (actuallyUseBait) {
      setExpedition((prev) => ({
        ...prev,
        baitCount: Math.max(0, prev.baitCount - 1),
      }));
    }
    engineRef.current?.castFishingLine(actuallyUseBait);
  }, []);

  const callbacksRef = useRef({
    onInteract: handleWorldInteract,
    onActionPhaseCompleted: handleActionPhaseCompleted,
    onActionPhaseFailed: handleActionPhaseFailed,
    onCrateCollected: handleCrateCollected,
    onChestOpened: handleChestOpened,
    onForageCollected: handleForageCollected,
    onTrailCleared: handleTrailCleared,
    onPlayerDefeated: handlePlayerDefeated,
    onConsumableUsed: handleConsumableUsed,
    onSurvivalToast: showToast,
    onFishingQuickCast: handleCastFishingLine,
    onFuelDelta: (delta: number) => {
      setExpedition((prev) => ({
        ...prev,
        fuel: Math.max(0, Math.min(prev.maxFuel, prev.fuel + delta)),
      }));
    },
    onMunicipalityVisited: (municipality: MunicipalityId) => {
      setExpedition((prev) => {
        const already = prev.visitedMunicipalities.includes(municipality);
        return {
          ...prev,
          fuel: prev.maxFuel,
          visitedMunicipalities: already
            ? prev.visitedMunicipalities
            : [...prev.visitedMunicipalities, municipality],
        };
      });
      showToast(`Atracado em ${MUNICIPALITIES[municipality].name} · Casco reparado e tanque cheio`);
    },
  });

  useEffect(() => {
    callbacksRef.current.onInteract = handleWorldInteract;
    callbacksRef.current.onActionPhaseCompleted = handleActionPhaseCompleted;
    callbacksRef.current.onActionPhaseFailed = handleActionPhaseFailed;
    callbacksRef.current.onCrateCollected = handleCrateCollected;
    callbacksRef.current.onChestOpened = handleChestOpened;
    callbacksRef.current.onForageCollected = handleForageCollected;
    callbacksRef.current.onTrailCleared = handleTrailCleared;
    callbacksRef.current.onPlayerDefeated = handlePlayerDefeated;
    callbacksRef.current.onConsumableUsed = handleConsumableUsed;
    callbacksRef.current.onSurvivalToast = showToast;
    callbacksRef.current.onFishingQuickCast = handleCastFishingLine;
  }, [
    handleWorldInteract,
    handleActionPhaseCompleted,
    handleActionPhaseFailed,
    handleCrateCollected,
    handleChestOpened,
    handleForageCollected,
    handleTrailCleared,
    handlePlayerDefeated,
    handleConsumableUsed,
    showToast,
    handleCastFishingLine,
  ]);

  // Mount isolated Three.js engine ONCE (deferido p/ tela de carregamento pintar antes)
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;
    let engine: AmazonWorldEngine | null = null;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        engine = new AmazonWorldEngine(mountEl, engineSyncState, {
      onTelemetry: (t) => setTelemetry(t),
      onInteract: (hint) => callbacksRef.current.onInteract(hint),
      onModeChanged: (mode) => {
        showToast(
          mode === 'boat'
            ? 'No comando do barco! SHIFT Turbo · F / Clique Pulso Sônico.'
            : 'Em terra firme — explore trilhas, decks de pesca e a Feira! [I] Mochila · [L] Lanterna.',
        );
      },
      onFuelDelta: (d) => callbacksRef.current.onFuelDelta(d),
      onMunicipalityVisited: (m) => callbacksRef.current.onMunicipalityVisited(m),
      onActionPhaseCompleted: (p) => callbacksRef.current.onActionPhaseCompleted(p),
      onActionPhaseFailed: (r, p) => callbacksRef.current.onActionPhaseFailed(r, p),
      onCrateCollected: (id, coins, lbl) => callbacksRef.current.onCrateCollected(id, coins, lbl),
      onChestOpened: (id, c, f, a, lbl) => callbacksRef.current.onChestOpened(id, c, f, a, lbl),
      onForageCollected: (id, itemId, lbl) =>
        callbacksRef.current.onForageCollected(id, itemId, lbl),
      onTrailCleared: (id, itemId, c, lbl) =>
        callbacksRef.current.onTrailCleared(id, itemId, c, lbl),
      onPlayerDefeated: (m) => callbacksRef.current.onPlayerDefeated(m),
      onConsumableUsed: (k) => callbacksRef.current.onConsumableUsed(k),
      onSurvivalToast: (msg) => callbacksRef.current.onSurvivalToast(msg),
      onFishingQuickCast: () => callbacksRef.current.onFishingQuickCast(),
      onContextLost: (lost) => setContextLost(lost),
    });

        engineRef.current = engine;
        // The player may have picked a story while the world was still being built.
        if (engineLoadPendingRef.current) {
          engineLoadPendingRef.current = false;
          const { sync, position } = engineInputRef.current;
          engine.loadExpedition(sync, position ?? null);
        }
        setEngineLoading(false);
      } catch (err) {
        console.error('[Atlas das Águas] falha ao iniciar o mundo 3D:', err);
        setEngineLoading(false);
        setEngineFailed(true);
      }
    }, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      engine?.dispose();
      engineRef.current = null;
    };
    // Intentionally mounted once for stable WebGL lifecycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engineLoadPendingRef.current) {
      engineLoadPendingRef.current = false;
      engine.loadExpedition(engineSyncState, engineInputRef.current.position ?? null);
    } else {
      engine.updateSyncState(engineSyncState);
    }
  }, [engineSyncState]);

  // Runs after the sync above, so the engine already knows it is in the chase.
  useEffect(() => {
    if (chaseAttempt === 0) return;
    engineRef.current?.enterBoat();
    engineRef.current?.retryCurrentPhase();
  }, [chaseAttempt]);

  // Reaching Itacoatiara by boat opens the arrival and the route plan. Closing it does
  // not reopen it right away: the interact button does, or leaving and coming back.
  const rotaDismissedRef = useRef(false);
  useEffect(() => {
    const story = expedition.story;
    if (screen !== 'playing' || modal !== null) return;
    // With the briefing pending the plan is already solved, and the chase starts right here.
    if (!story?.farolNovoAiraoAceso || story.farolItacoatiaraAceso || story.pendingStep) return;
    const [x, z] = ITACOATIARA_POI.pos;
    const dist = Math.hypot(telemetry.playerX - x, telemetry.playerZ - z);
    if (dist > ITACOATIARA_ARRIVAL_RADIUS * 1.5) {
      rotaDismissedRef.current = false;
      return;
    }
    if (dist < ITACOATIARA_ARRIVAL_RADIUS && !rotaDismissedRef.current) {
      rotaDismissedRef.current = true;
      setModal({ type: 'rota_curupira' });
    }
  }, [screen, modal, expedition.story, telemetry.playerX, telemetry.playerZ]);

  const handleCycleTimeOfDay = useCallback(() => {
    amazonAudio.playClick();
    setExpedition((prev) => {
      const idx = TIME_CYCLE.indexOf(prev.timeOfDay);
      const next = TIME_CYCLE[(idx + 1) % TIME_CYCLE.length];
      return { ...prev, timeOfDay: next };
    });
  }, []);

  const finishTutorial = () => {
    setShowTutorial(false);
    setExpedition((prev) => ({ ...prev, tutorialSeen: true }));
  };

  // One rule for the browser back button and Esc (see resolveBackAction).
  const goBack = (source: 'browser' | 'keyboard'): 'handled' | 'leave' => {
    const action = resolveBackAction({
      screen,
      modalType: modal?.type ?? null,
      tutorialOpen: showTutorial,
      fishingActive: engineRef.current?.isFishingActive() ?? false,
      detailsOpen,
    });
    switch (action) {
      case 'leave':
        return 'leave';
      case 'close_modal':
        closeModal();
        break;
      case 'warn_mandatory':
        setBackWarning(
          source === 'browser'
            ? 'Escolha uma opção na tela para continuar. Para sair do jogo, volte mais uma vez.'
            : 'Escolha uma opção na tela para continuar.',
        );
        break;
      case 'close_tutorial':
        finishTutorial();
        break;
      case 'exit_fishing':
        engineRef.current?.exitFishing();
        break;
      case 'close_details':
        setDetailsOpen(false);
        break;
      case 'open_pause':
        setModal({ type: 'pause' });
        break;
    }
    return 'handled';
  };
  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;
  useBackGuard(screen === 'playing', () => goBack('browser'));

  // Esc and Android's back button leave fullscreen without reaching the page.
  const pauseOnFullscreenExit = () => {
    const pause = shouldPauseOnFullscreenExit({
      screen,
      modalType: modal?.type ?? null,
      tutorialOpen: showTutorial,
      fishingActive: engineRef.current?.isFishingActive() ?? false,
      detailsOpen,
    });
    if (pause) setModal({ type: 'pause' });
  };
  const pauseOnFullscreenExitRef = useRef(pauseOnFullscreenExit);
  pauseOnFullscreenExitRef.current = pauseOnFullscreenExit;
  useEffect(() => {
    let wasFullscreen = Boolean(document.fullscreenElement);
    const onFullscreenChange = () => {
      const isFullscreen = Boolean(document.fullscreenElement);
      if (wasFullscreen && !isFullscreen) pauseOnFullscreenExitRef.current();
      wasFullscreen = isFullscreen;
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => setBackWarning(null), [screen, modal]);
  useEffect(() => {
    if (!backWarning) return;
    const id = window.setTimeout(() => setBackWarning(null), 5000);
    return () => window.clearTimeout(id);
  }, [backWarning]);

  // Global keyboard shortcuts (Esc, M, U, I, T, H)
  useEffect(() => {
    const togglePanel = (
      panel: { type: 'atlas'; tab: 'missions' } | { type: 'workshop' } | { type: 'inventory' },
    ) => {
      if (modal?.type === panel.type) {
        closeModal();
        return;
      }
      const holdsChoice = modal?.type === 'workshop' && modal.returnTo !== undefined;
      if (!holdsChoice && canOpenPanelByShortcut(modal?.type ?? null)) setModal(panel);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'playing') return;
      const fishingActive = engineRef.current?.isFishingActive() ?? false;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (!e.repeat) goBackRef.current('keyboard');
      } else if (fishingActive) {
        return;
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        togglePanel({ type: 'atlas', tab: 'missions' });
      } else if (e.code === 'KeyU') {
        e.preventDefault();
        togglePanel({ type: 'workshop' });
      } else if (e.code === 'KeyI') {
        e.preventDefault();
        togglePanel({ type: 'inventory' });
      } else if (e.code === 'KeyT' && !modal) {
        e.preventDefault();
        handleCycleTimeOfDay();
      } else if (e.code === 'KeyH' && !modal) {
        e.preventDefault();
        setDockOverride((c) => !(c ?? compact));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, modal, closeModal, handleCycleTimeOfDay, compact]);

  const handleSelectGradeBand = (band: GradeBand) => {
    amazonAudio.playClick();
    setExpedition((prev) => changeGradeBand(prev, band));
  };

  /** Makes a story the running one, leaving nothing from the previous one on screen. */
  const enterExpedition = (
    slotId: SlotId | null,
    next: PersistedExpeditionState,
    alreadySaved: boolean,
  ) => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    amazonAudio.startAmbience();
    amazonAudio.playUirapuruMotif();

    persistedRef.current = alreadySaved ? next : null;
    if (slotId !== null) writeActiveSlotId(saveStorage, slotId);
    engineLoadPendingRef.current = true;
    rotaDismissedRef.current = false;
    setChaseAttempt(0);

    // Until the engine reports, effects must not see the previous story's position.
    const position = next.playerPosition;
    setTelemetry(
      position
        ? {
            ...INITIAL_TELEMETRY,
            playerMode: position.mode,
            playerX: position.x,
            playerZ: position.z,
            headingRad: position.yaw,
          }
        : INITIAL_TELEMETRY,
    );
    setToast(null);
    setMissionBanner(null);
    setShowTutorial(false);
    setDetailsOpen(false);
    setActiveSlotId(slotId);
    setExpedition(next);
    setScreen('playing');
  };

  const refreshSlots = () => setSlotList(readSlots());

  const startFreshStory = (slotId: SlotId | null, band: GradeBand) => {
    enterExpedition(slotId, createInitialExpeditionState(band), false);
    setModal({ type: 'story_intro' });
  };

  const handleStartNew = (slotId: SlotId) => {
    // Another tab may have started a story here since the list was read.
    if (readSlot(saveStorage, slotId).status !== 'empty') {
      refreshSlots();
      return;
    }
    startFreshStory(slotId, newStoryBand);
  };

  const handleDeleteSlot = (slotId: SlotId) => {
    amazonAudio.playClick();
    if (!deleteSlot(saveStorage, slotId)) {
      setSaveError('write');
      setSaveErrorDismissed(false);
    }
    refreshSlots();
  };

  const handleSwitchStory = () => {
    saveBeforeLeaving();
    setActiveSlotId(null);
    setChaseAttempt(0);
    setModal(null);
    setShowTutorial(false);
    setScreen('title');
    refreshSlots();
  };

  const handleResume = (slotId: SlotId) => {
    const slot = readSlot(saveStorage, slotId);
    if (slot.status !== 'ready') {
      refreshSlots();
      return;
    }
    const saved = slot.save.expedition;
    enterExpedition(slotId, saved, true);
    if (!saved.story?.introSeen && !saved.boatPrepared) {
      setModal({ type: 'story_intro' });
      return;
    }
    setModal(null);
    if (saved.story?.pendingStep) return;
    const objective = getCurrentObjective(saved.missionPhase, saved.story);
    showMissionBanner({
      kind: 'started',
      title: objective.title,
      subtitle: objective.text,
    });
  };

  const handleDialogueAction = (
    actionType: DialogueActionType,
    municipality: GuardianSealId,
  ) => {
    if (actionType === 'final_lock') {
      openFinalLock();
      return;
    }
    if (actionType === 'feira_justa') {
      setModal({ type: 'feira_justa' });
      return;
    }
    if (actionType === 'iara_defeso') {
      setModal({ type: 'iara_defeso' });
      return;
    }
    if (actionType === 'boat_prep') {
      const holdFirst = shouldOpenHoldChallenge(expedition.story);
      setModal({ type: holdFirst ? 'hold_challenge' : 'boat_prep' });
      return;
    }
    if (actionType === 'workshop') {
      setModal({ type: 'workshop' });
      return;
    }
    if (actionType === 'refuel') {
      amazonAudio.playCorrect();
      setExpedition((prev) => ({ ...prev, fuel: prev.maxFuel }));
      engineRef.current?.repairBoatFull();
      setModal(null);
      showToast('Barco reabastecido e casco revisado!');
      return;
    }
    if (actionType === 'guardian_puzzle' && municipality !== 'manaus') {
      openShrine(municipality);
    }
  };

  const handleConfirmBoatPrep = (
    selectedIds: string[],
    _totalWeightKg: number,
    maxCargoKg: number,
    totalCostCoins: number,
    fuelBonus: number,
    usedHint: boolean,
  ) => {
    const phaseMeta = MISSION_PHASES.fase1_porto;
    amazonAudio.playMissionPassed();

    const storyPath = expedition.missionPhase === 'fase1_porto';
    setExpedition((prev) => {
      const nextPhase: MissionPhaseId = storyPath ? 'fase2_santuario' : prev.missionPhase;
      return {
        ...prev,
        selectedItemIds: selectedIds,
        maxCargoKg,
        coins: Math.max(0, prev.coins - totalCostCoins) + phaseMeta.rewardCoins,
        respect: prev.respect + phaseMeta.rewardRespect,
        maxFuel: 100 + fuelBonus,
        fuel: 100 + fuelBonus,
        boatPrepared: true,
        missionPhase: nextPhase,
        completedPhases: prev.completedPhases.includes('fase1_porto')
          ? prev.completedPhases
          : [...prev.completedPhases, 'fase1_porto'],
        seals: { ...prev.seals, manaus: true },
        trackedMunicipality: storyPath ? 'careiro' : prev.trackedMunicipality,
        story: {
          ...DEFAULT_STORY_STATE,
          ...prev.story,
          atlasReceived: true,
          farolManausAceso: true,
          // Saved together with the lighthouse: leaving now does not lose the choice.
          pendingStep: storyPath && !prev.story?.acelinoChoice ? 'acelino' : null,
        },
        adaptive: updateAdaptiveState(prev.adaptive, true, usedHint),
        collectedPageIds: prev.collectedPageIds.includes('page_samuel_pilares')
          ? prev.collectedPageIds
          : [...prev.collectedPageIds, 'page_samuel_pilares'],
      };
    });
    if (storyPath && !expedition.story?.acelinoChoice) {
      setModal({ type: 'acelino' });
      return;
    }
    setModal(null);
    window.setTimeout(() => {
      engineRef.current?.enterBoat();
    }, 60);
    showMissionBanner({
      kind: 'passed',
      title: 'Farol de Manaus aceso!',
      subtitle: 'Navegue até o Encontro das Águas e meça o rio com a Cobra Grande.',
      rewardCoins: phaseMeta.rewardCoins,
      rewardRespect: phaseMeta.rewardRespect,
    });
  };

  const handleStoryIntroDone = () => {
    setExpedition((prev) => ({
      ...prev,
      story: { ...DEFAULT_STORY_STATE, ...prev.story, introSeen: true },
    }));
    setModal(null);
    if (!expedition.tutorialSeen) setShowTutorial(true);
    showMissionBanner({
      kind: 'started',
      title: 'Acenda os faróis do rio',
      subtitle: 'Fale com a Dona Raimunda no porto e carregue o barco.',
    });
  };

  const handleAcelinoResolve = (outcome: AcelinoOutcome) => {
    setExpedition((prev) => ({
      ...prev,
      coins: outcome.coinsAfter,
      respect: prev.respect + outcome.respectDelta,
      fuel: Math.max(10, prev.fuel + outcome.fuelDelta),
      story: {
        ...DEFAULT_STORY_STATE,
        ...prev.story,
        acelinoChoice: outcome.choice,
        pendingStep: null,
      },
    }));
    setModal(null);
    window.setTimeout(() => {
      engineRef.current?.enterBoat();
    }, 60);
    showMissionBanner({
      kind: 'started',
      title: 'Rumo ao Encontro das Águas',
      subtitle: 'Siga o feixe de luz e meça o rio com a Cobra Grande.',
    });
  };

  // Fase B · Careiro: feira feita, Acelino aparece, farol acende.
  const handleAcelinoCareiroResolve = (outcome: AcelinoOutcome) => {
    amazonAudio.playMissionPassed();
    setExpedition((prev) => ({
      ...prev,
      // Pagamento justo pelo dia de feira (+R$ 40) somado ao desfecho da escolha.
      coins: outcome.coinsAfter + 40,
      respect: prev.respect + 80 + outcome.respectDelta,
      trackedMunicipality: 'novo_airao',
      story: {
        ...DEFAULT_STORY_STATE,
        ...prev.story,
        acelinoCareiroChoice: outcome.choice,
        farolCareiroAceso: true,
        pendingStep: null,
      },
      collectedPageIds: prev.collectedPageIds.includes('page_varzea_careiro')
        ? prev.collectedPageIds
        : [...prev.collectedPageIds, 'page_varzea_careiro'],
    }));
    setModal({ type: 'farol_careiro' });
  };

  // Fase B · Novo Airão: decisões da Iara feitas, farol acende.
  const handleIaraComplete = (releasedCount: number, rewardCoins: number) => {
    amazonAudio.playMissionPassed();
    setLastIaraReleased(releasedCount);
    setExpedition((prev) => ({
      ...prev,
      coins: prev.coins + rewardCoins,
      respect: prev.respect + 80 + releasedCount * 25,
      // O tucunaré dentro das regras fica com Denis; os protegidos voltaram ao rio.
      inventory: {
        ...prev.inventory,
        fish_tucunare: (prev.inventory.fish_tucunare ?? 0) + 1,
      },
      story: {
        ...DEFAULT_STORY_STATE,
        ...prev.story,
        farolNovoAiraoAceso: true,
        peixesSoltosComAIara: (prev.story?.peixesSoltosComAIara ?? 0) + releasedCount,
      },
      collectedPageIds: prev.collectedPageIds.includes('page_boto_anavilhanas')
        ? prev.collectedPageIds
        : [...prev.collectedPageIds, 'page_boto_anavilhanas'],
    }));
    setModal({ type: 'farol_novo_airao' });
  };

  // Fase C · Parintins: festa repartida, Acelino fecha o arco, último farol.
  const handleAcelinoParintinsResolve = (outcome: AcelinoOutcome) => {
    amazonAudio.playMissionPassed();
    setExpedition((prev) => ({
      ...prev,
      coins: outcome.coinsAfter + 50,
      respect: prev.respect + 80 + outcome.respectDelta,
      trackedMunicipality: 'manaus',
      seals: { ...prev.seals, parintins: true },
      heartAwakened: true,
      story: {
        ...DEFAULT_STORY_STATE,
        ...prev.story,
        acelinoParintinsChoice: outcome.choice,
        farolParintinsAceso: true,
        // The ending is only reached from this screen, so it stays pending until read.
        pendingStep: 'farol_parintins',
      },
      collectedPageIds: [
        ...prev.collectedPageIds,
        ...['page_parintins_festa', 'page_coracao_amazonia'].filter(
          (id) => !prev.collectedPageIds.includes(id),
        ),
      ],
    }));
    setModal({ type: 'farol_parintins' });
  };

  /** With a lighthouse still out, as an older save may have, the lock waits and the HUD points to it. */
  const openFinalLock = () => {
    const story = expedition.story ?? DEFAULT_STORY_STATE;
    if (canOpenFinalLock(story)) {
      setModal({ type: 'final_lock' });
      return;
    }
    setModal(null);
    showMissionBanner({
      kind: 'alert',
      title: 'A trava espera os seis faróis',
      subtitle: getStoryObjective(story).texto,
    });
  };

  // From here on the lock can be left and opened again with Dona Raimunda.
  const handleReturnToManaus = () => {
    engineRef.current?.resetToManaus();
    setExpedition((prev) => ({
      ...prev,
      story: { ...DEFAULT_STORY_STATE, ...prev.story, pendingStep: null },
    }));
    openFinalLock();
  };

  // Saved together with the pending ending: leaving now never closes the lock again.
  const handleFinalLockOpened = () => {
    amazonAudio.playMissionPassed();
    setExpedition((prev) => ({
      ...prev,
      story: {
        ...DEFAULT_STORY_STATE,
        ...prev.story,
        finalLockOpened: true,
        pendingStep: 'final_atlas',
      },
    }));
    setModal({ type: 'final_atlas' });
  };

  const handleFinalRioLivre = () => {
    setExpedition((prev) => ({
      ...prev,
      missionPhase: 'livre',
      trackedMunicipality: 'manaus',
      story: {
        ...DEFAULT_STORY_STATE,
        ...prev.story,
        historiaCompleta: true,
        pendingStep: null,
      },
    }));
    setModal(null);
    showMissionBanner({
      kind: 'passed',
      title: 'Rio Livre',
      subtitle: 'Os seis faróis estão acesos. Navegue, pesque na regra e negocie na feira.',
    });
  };

  const handleBuyUpgrade = (key: keyof BoatUpgrades) => {
    setExpedition((prev) => {
      const res = applyUpgradePurchase(prev.coins, prev.upgrades, key);
      if (!res.purchased) return prev;
      amazonAudio.playUpgrade();
      showToast('Melhoria instalada no Estaleiro!');
      return {
        ...prev,
        coins: res.coins,
        upgrades: res.upgrades,
        respect: prev.respect + 40,
      };
    });
  };

  const handleRepairAndRefuel = () => {
    if (expedition.coins < 25) return;
    amazonAudio.playUpgrade();
    setExpedition((prev) => ({
      ...prev,
      coins: prev.coins - 25,
      fuel: prev.maxFuel,
    }));
    engineRef.current?.repairBoatFull();
    showToast('Casco 100% reparado e tanque cheio!');
  };

  const handleBuySurvivalSupply = (kind: 'food' | 'antidote') => {
    const cost = kind === 'food' ? 20 : 25;
    if (expedition.coins < cost) return;
    amazonAudio.playUpgrade();
    setExpedition((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      foodCount: kind === 'food' ? prev.foodCount + 2 : prev.foodCount,
      antidoteCount: kind === 'antidote' ? prev.antidoteCount + 2 : prev.antidoteCount,
    }));
    showToast(
      kind === 'food'
        ? '+2 Cestas de Açaí e Frutas adicionadas à mochila!'
        : '+2 kits de socorro adicionados à mochila!',
    );
  };

  const handleRecordMathAttempt = (wasCorrect: boolean, usedHint: boolean) => {
    setExpedition((prev) => ({
      ...prev,
      adaptive: updateAdaptiveState(prev.adaptive, wasCorrect, usedHint),
    }));
  };

  // Part 2 & 3: Live 3D Fishing, Market (Montanha do Tesouro) & Inventory Handlers

  const handleKeepFish = useCallback(
    (fishId: TradeItemId, qty: number) => {
      const meta = TRADE_ITEMS[fishId];
      amazonAudio.playForage();
      setExpedition((prev) => ({
        ...prev,
        respect: prev.respect + 15 * qty,
        inventory: {
          ...prev.inventory,
          [fishId]: (prev.inventory[fishId] ?? 0) + qty,
        },
      }));
      showToast(`${qty}× ${meta.name} guardado na carga (${(meta.weightKg * qty).toFixed(1)} kg)!`);
    },
    [showToast],
  );

  const handleEatFishNow = useCallback(
    (fish: TradeItemMeta) => {
      amazonAudio.playCorrect();
      engineRef.current?.applyDirectVitalsBoost(
        fish.hungerRestore ?? 35,
        fish.healthRestore ?? 8,
        fish.energyRestore ?? 0,
      );
      showToast(`${fish.name} assado na hora! +${fish.hungerRestore ?? 35} Fome.`);
    },
    [showToast],
  );

  const handleCompleteMarketBuy = useCallback(
    (itemId: ShopItemId, finalCost: number, solvedFirstTry: boolean) => {
      setExpedition((prev) => {
        const nextCoins = Math.max(0, prev.coins - finalCost);
        const nextRespect = prev.respect + (solvedFirstTry ? 20 : 8);
        const nextGear = { ...prev.gear };
        let nextFood = prev.foodCount;
        let nextAntidote = prev.antidoteCount;
        let nextBait = prev.baitCount;

        if (itemId === 'rod_upgrade') {
          nextGear.rodLevel = Math.min(3, nextGear.rodLevel + 1) as 1 | 2 | 3;
        } else if (itemId === 'bait_pack') {
          nextBait += 3;
        } else if (itemId === 'fishing_net') {
          nextGear.hasNet = true;
        } else if (itemId === 'machete') {
          nextGear.hasMachete = true;
        } else if (itemId === 'flashlight_upgrade') {
          nextGear.hasStrongFlashlight = true;
        } else if (itemId === 'antidote_pack') {
          nextAntidote += 2;
        } else if (itemId === 'food_pack') {
          nextFood += 3;
        } else if (itemId === 'swamp_boots') {
          nextGear.hasBoots = true;
        } else if (itemId === 'backpack_upgrade') {
          nextGear.backpackLevel = Math.min(3, nextGear.backpackLevel + 1) as 1 | 2 | 3;
        }

        return {
          ...prev,
          coins: nextCoins,
          respect: nextRespect,
          gear: nextGear,
          foodCount: nextFood,
          antidoteCount: nextAntidote,
          baitCount: nextBait,
        };
      });
    },
    [],
  );

  const handleCompleteMarketSell = useCallback(
    (itemId: TradeItemId, qty: number, finalRevenue: number, solvedFirstTry: boolean) => {
      setExpedition((prev) => {
        const currentQty = prev.inventory[itemId] ?? 0;
        const remaining = Math.max(0, currentQty - qty);
        const nextInv = { ...prev.inventory };
        if (remaining > 0) {
          nextInv[itemId] = remaining;
        } else {
          delete nextInv[itemId];
        }
        return {
          ...prev,
          coins: prev.coins + finalRevenue,
          respect: prev.respect + (solvedFirstTry ? 20 : 8),
          inventory: nextInv,
        };
      });
    },
    [],
  );

  const handleEatInventoryItem = useCallback(
    (itemId: TradeItemId) => {
      const meta = TRADE_ITEMS[itemId];
      if (!meta.hungerRestore) return;
      amazonAudio.playCorrect();
      setExpedition((prev) => {
        const qty = prev.inventory[itemId] ?? 0;
        if (qty <= 0) return prev;
        const nextInv = { ...prev.inventory };
        if (qty > 1) {
          nextInv[itemId] = qty - 1;
        } else {
          delete nextInv[itemId];
        }
        return { ...prev, inventory: nextInv };
      });
      engineRef.current?.applyDirectVitalsBoost(
        meta.hungerRestore,
        meta.healthRestore ?? 6,
        meta.energyRestore ?? 0,
      );
      showToast(`Consumiu ${meta.name}! +${meta.hungerRestore} Fome.`);
    },
    [showToast],
  );

  const handleCompleteGuardianSeal = (municipality: Exclude<MunicipalityId, 'manaus'>) => {
    const grantedPageMap: Record<Exclude<MunicipalityId, 'manaus'>, string> = {
      careiro: 'page_cobra_grande',
      novo_airao: 'page_curupira',
      parintins: 'page_coracao_amazonia',
    };
    const phaseRewardMap: Record<Exclude<MunicipalityId, 'manaus'>, MissionPhaseId> = {
      careiro: 'fase2_santuario',
      novo_airao: 'fase3_santuario',
      parintins: 'fase5_coracao',
    };

    const pageToGrant = grantedPageMap[municipality];
    const completedPhaseId = phaseRewardMap[municipality];
    const rewardMeta = MISSION_PHASES[completedPhaseId];

    const storyFarol =
      municipality === 'careiro' &&
      ['fase1_porto', 'fase1_corrida', 'fase2_interceptar', 'fase2_santuario'].includes(
        expedition.missionPhase,
      ) &&
      !expedition.story?.farolEncontroAceso;
    setExpedition((prev) => {
      const nextSeals = { ...prev.seals, [municipality]: true };
      const nextPhase = storyFarol
        ? 'livre'
        : getPhaseAfterGuardianSeal(prev.missionPhase, municipality);
      const extraPages =
        municipality === 'careiro' ? [pageToGrant, 'page_encontro_aguas'] : [pageToGrant];
      const pages = [...prev.collectedPageIds, ...extraPages.filter((id) => !prev.collectedPageIds.includes(id))];

      return {
        ...prev,
        coins: prev.coins + rewardMeta.rewardCoins,
        respect: prev.respect + rewardMeta.rewardRespect,
        seals: nextSeals,
        missionPhase: nextPhase,
        completedPhases: prev.completedPhases.includes(completedPhaseId)
          ? prev.completedPhases
          : [...prev.completedPhases, completedPhaseId],
        trackedMunicipality: storyFarol ? 'careiro' : MISSION_PHASES[nextPhase].municipality,
        story:
          municipality === 'careiro'
            ? { ...DEFAULT_STORY_STATE, ...prev.story, farolEncontroAceso: true }
            : prev.story,
        heartAwakened: prev.heartAwakened || municipality === 'parintins',
        collectedPageIds: pages,
      };
    });

    if (municipality === 'parintins') {
      setModal({ type: 'victory' });
    } else if (storyFarol) {
      amazonAudio.playMissionPassed();
      setModal({ type: 'farol_encontro' });
    } else {
      amazonAudio.playMissionPassed();
      setModal(null);
      const nextP = getPhaseAfterGuardianSeal(expedition.missionPhase, municipality);
      showMissionBanner({
        kind: 'passed',
        title: `${MUNICIPALITIES[municipality].sealTitle}`,
        subtitle: `Próximo objetivo: ${getCurrentObjective(nextP, expedition.story).title}`,
        rewardCoins: rewardMeta.rewardCoins,
        rewardRespect: rewardMeta.rewardRespect,
      });
    }
  };

  const handleSelectReplayPhase = (phase: MissionPhaseId) => {
    if (chaseAttempt > 0) {
      showToast('Termine a perseguição até o Uatumã antes de repetir uma fase.');
      return;
    }
    amazonAudio.playClick();
    setExpedition((prev) => ({
      ...prev,
      boatPrepared: true,
      missionPhase: phase,
      trackedMunicipality: MISSION_PHASES[phase].municipality,
    }));
    setModal(null);
    window.setTimeout(() => {
      if (MISSION_PHASES[phase].isActionPhase) {
        engineRef.current?.enterBoat();
      }
      engineRef.current?.retryCurrentPhase();
      showMissionBanner({
        kind: 'started',
        title: MISSION_PHASES[phase].title,
        subtitle: MISSION_PHASES[phase].shortObjective,
      });
    }, 60);
  };

  const notices: Notice[] = [];
  if (backWarning) notices.push({ id: 'back', tone: 'warning', message: backWarning });
  if (saveError && !saveErrorDismissed) {
    notices.push({
      id: 'save',
      tone: 'warning',
      message:
        saveError === 'migration'
          ? 'O progresso antigo não pôde ser copiado: o armazenamento do navegador está cheio. Ele continua guardado; libere espaço e recarregue a página.'
          : 'Não foi possível salvar: o armazenamento do navegador está cheio ou bloqueado. O progresso novo pode se perder ao sair.',
      onDismiss: () => setSaveErrorDismissed(true),
    });
  }
  const canShowUpdate =
    screen === 'title' ||
    canShowUpdateNotice({
      modalType: modal?.type ?? null,
      fishingActive: Boolean(telemetry.fishing?.active),
      grappleActive: telemetry.grappleActive,
    });
  if (updateAvailable && canShowUpdate) {
    notices.push({
      id: 'update',
      tone: 'info',
      message: 'Nova versão disponível',
      action: {
        label: 'Atualizar',
        onClick: () => {
          // When saving fails the page stays open and the save warning explains why.
          if (saveBeforeLeaving()) window.location.reload();
        },
      },
      onDismiss: dismissUpdate,
    });
  }

  // Fishing has its own controls, and the open details panel covers the same area.
  const showTouchControls =
    compact &&
    screen === 'playing' &&
    !modal &&
    !showTutorial &&
    !detailsOpen &&
    !telemetry.fishing?.active;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0d221c]">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        data-testid="amazon-3d-canvas"
        className="fixed inset-0 w-full h-full"
      />

      {/* Graceful WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d221c] text-[#f6efe2] p-6">
          <div className="max-w-md text-center space-y-3">
            <h2
              className="text-2xl font-bold text-[#e5a93c]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Restaurando a Bacia Amazônica 3D
            </h2>
            <p className="text-sm text-[#d7ccb5]">
              O contexto gráfico WebGL foi interrompido temporariamente pelo navegador.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#e5a93c] text-[#142019] font-semibold text-sm cursor-pointer"
            >
              Recarregar Expedição
            </button>
          </div>
        </div>
      )}

      {/* Tela de carregamento / falha amigável do mundo 3D */}
      {engineLoading && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-[#0d221c] text-[#f6efe2] p-6 text-center">
          <div className="text-6xl animate-bounce" aria-hidden="true">🛶</div>
          <h1 className="text-2xl font-bold text-[#e5a93c]" style={{ fontFamily: 'var(--font-display)' }}>
            Preparando o rio…
          </h1>
          <p className="text-sm text-[#d7ccb5] max-w-sm">
            Enchendo o tanque, amarrando a rede e chamando os botos. Já já a expedição começa.
          </p>
        </div>
      )}
      {engineFailed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d221c] text-[#f6efe2] p-6">
          <div className="max-w-md text-center space-y-4">
            <div className="text-5xl" aria-hidden="true">🌧️</div>
            <h1 className="text-2xl font-bold text-[#e5a93c]" style={{ fontFamily: 'var(--font-display)' }}>
              O rio não abriu neste aparelho
            </h1>
            <p className="text-sm leading-relaxed text-[#d7ccb5]">
              O navegador não conseguiu iniciar o mundo 3D (WebGL). Seu progresso continua salvo.
              Tente recarregar, fechar outras abas ou usar outro navegador.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[48px] px-6 py-3 rounded-lg bg-[#e5a93c] text-[#142019] font-semibold cursor-pointer"
            >
              Tentar de novo
            </button>
          </div>
        </div>
      )}

      <NoticeStack notices={notices} />

      {showTutorial && screen === 'playing' && <TutorialOverlay onDone={finishTutorial} />}

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          gradeBand={newStoryBand}
          slots={slotList.slots}
          suggestedSlotId={slotList.suggestedSlotId}
          onSelectGradeBand={(band) => {
            amazonAudio.playClick();
            setNewStoryBand(band);
          }}
          onStartNew={handleStartNew}
          onResume={handleResume}
          onDelete={handleDeleteSlot}
        />
      )}

      {/* Playing HUD */}
      {screen === 'playing' && (
        <GameHUD
          compact={compact}
          telemetry={telemetry}
          missionPhase={activePhase}
          coins={expedition.coins}
          respect={expedition.respect}
          seals={expedition.seals}
          collectedPagesCount={expedition.collectedPageIds.length}
          totalPagesCount={ATLAS_PAGES.length}
          cargoKg={currentCargoKg}
          maxCargoKg={effectiveMaxCargoKg}
          fuel={expedition.fuel}
          maxFuel={expedition.maxFuel}
          foodCount={expedition.foodCount}
          antidoteCount={expedition.antidoteCount}
          timeOfDay={expedition.timeOfDay}
          trackedMunicipality={expedition.trackedMunicipality}
          story={expedition.story}
          dockCollapsed={dockCollapsed}
          detailsOpen={detailsOpen}
          muted={muted}
          toastMessage={toast}
          missionBanner={missionBanner}
          onToggleDock={() => setDockOverride((c) => !(c ?? compact))}
          onSetDetailsOpen={(open) => setDetailsOpen(open && !telemetry.grappleActive)}
          onToggleMute={() => setMuted(amazonAudio.toggleMute())}
          onCycleTimeOfDay={handleCycleTimeOfDay}
          onOpenAtlas={() => {
            amazonAudio.playClick();
            setModal({ type: 'atlas', tab: 'missions' });
          }}
          onOpenWorkshop={() => {
            amazonAudio.playClick();
            setModal({ type: 'workshop' });
          }}
          onOpenInventory={() => {
            amazonAudio.playClick();
            setModal({ type: 'inventory' });
          }}
          onOpenPause={() => {
            amazonAudio.playClick();
            setModal({ type: 'pause' });
          }}
          onInteractClick={() => engineRef.current?.triggerInteract()}
          onSonicPulseClick={() => engineRef.current?.triggerSonicPulse()}
          onToggleFlashlight={() => engineRef.current?.toggleFlashlight()}
          onUseFood={() => engineRef.current?.useFoodItem()}
          onUseAntidote={() => engineRef.current?.useAntidoteItem()}
          onTapGrappleEscape={() => engineRef.current?.tapGrappleEscape()}
          onSelectTracked={(id) => {
            amazonAudio.playClick();
            setExpedition((prev) => ({ ...prev, trackedMunicipality: id }));
            showToast(`GPS fluvial traçado para ${MUNICIPALITIES[id].name}`);
          }}
        />
      )}

      {showTouchControls && (
        <TouchControls
          mode={telemetry.playerMode}
          canInteract={Boolean(telemetry.interactable) && !telemetry.grappleActive}
          interactLabel={telemetry.interactable?.label}
          onInput={(input: VirtualInput) => {
            const eng = engineRef.current as unknown as {
              setVirtualInput?: (i: VirtualInput) => void;
            } | null;
            eng?.setVirtualInput?.(input);
          }}
          onInteract={() => engineRef.current?.triggerInteract()}
        />
      )}

      {/* Active Modals */}
      {modal?.type === 'story_intro' && <StoryIntroModal onDone={handleStoryIntroDone} />}
      {modal?.type === 'acelino' && (
        <AcelinoModal coins={expedition.coins} onResolve={handleAcelinoResolve} />
      )}
      {modal?.type === 'farol_encontro' && (
        <FarolEncontroModal
          onContinue={() => setModal(null)}
          onOpenPage={() =>
            setModal({ type: 'atlas', tab: 'pages', pageId: 'page_encontro_aguas' })
          }
        />
      )}
      {modal?.type === 'feira_justa' && (
        <FeiraJustaModal
          gradeBand={expedition.ageProfile}
          onRecordAttempt={handleRecordMathAttempt}
          onComplete={() => openStoryStep('acelino_careiro')}
          onClose={closeModal}
        />
      )}
      {modal?.type === 'acelino_careiro' && (
        <AcelinoCareiroModal coins={expedition.coins} onResolve={handleAcelinoCareiroResolve} />
      )}
      {modal?.type === 'farol_careiro' && (
        <FarolCareiroModal
          onContinue={() => {
            setModal(null);
            showMissionBanner({
              kind: 'started',
              title: 'Rumo a Novo Airão',
              subtitle: 'Siga para Anavilhanas e aprenda o tempo do peixe com a Iara.',
            });
          }}
          onOpenPage={() =>
            setModal({ type: 'atlas', tab: 'pages', pageId: 'page_varzea_careiro' })
          }
        />
      )}
      {modal?.type === 'iara_defeso' && (
        <IaraDefesoModal
          gradeBand={expedition.ageProfile}
          onRecordAttempt={handleRecordMathAttempt}
          onComplete={handleIaraComplete}
          onClose={closeModal}
        />
      )}
      {modal?.type === 'farol_novo_airao' && (
        <FarolNovoAiraoModal
          releasedCount={lastIaraReleased}
          onContinue={() => {
            setModal(null);
            showMissionBanner({
              kind: 'started',
              title: 'Próximo farol: Itacoatiara',
              subtitle: 'Siga o feixe dourado no rio. O Curupira espera com a rota da viagem.',
            });
          }}
          onOpenPage={() =>
            setModal({ type: 'atlas', tab: 'pages', pageId: 'page_boto_anavilhanas' })
          }
        />
      )}
      {modal?.type === 'rota_curupira' && (
        <RotaCurupiraModal
          gradeBand={expedition.ageProfile}
          onRecordAttempt={handleRecordMathAttempt}
          onComplete={() => openStoryStep('chase_briefing')}
          onClose={closeModal}
        />
      )}
      {modal?.type === 'chase_briefing' && <ChaseBriefingModal onStart={startChase} />}
      {modal?.type === 'chase_lost' && (
        <ChaseLostModal reason={modal.reason} onRetry={startChase} />
      )}
      {modal?.type === 'farol_itacoatiara' && (
        <FarolItacoatiaraModal
          onContinue={() => {
            setModal(null);
            showMissionBanner({
              kind: 'started',
              title: 'Rumo a Parintins',
              subtitle: 'Siga o feixe dourado até o último farol: a festa de Garantido e Caprichoso.',
            });
          }}
          onOpenPage={() => setModal({ type: 'atlas', tab: 'pages', pageId: 'page_curupira' })}
        />
      )}
      {modal?.type === 'festa_parintins' && (
        <FestaParintinsModal
          gradeBand={expedition.ageProfile}
          onRecordAttempt={handleRecordMathAttempt}
          onComplete={() => openStoryStep('acelino_parintins')}
          onClose={closeModal}
        />
      )}
      {modal?.type === 'acelino_parintins' && (
        <AcelinoParintinsModal coins={expedition.coins} onResolve={handleAcelinoParintinsResolve} />
      )}
      {modal?.type === 'farol_parintins' && (
        <FarolParintinsModal
          onContinue={handleReturnToManaus}
          onOpenPage={() =>
            setModal({ type: 'atlas', tab: 'pages', pageId: 'page_parintins_festa' })
          }
        />
      )}
      {modal?.type === 'final_lock' && (
        <FinalLockModal
          gradeBand={expedition.ageProfile}
          onRecordAttempt={handleRecordMathAttempt}
          onOpened={handleFinalLockOpened}
          onClose={closeModal}
        />
      )}
      {modal?.type === 'final_atlas' && (
        <FinalAtlasModal
          feitos={{
            farois: expedition.story ? faroisAcesos(expedition.story) : 6,
            peixesSoltos: expedition.story?.peixesSoltosComAIara ?? 0,
            escolhasCaminhoDoRio: expedition.story ? escolhasCaminhoDoRio(expedition.story) : 0,
            paginasDoAtlas: expedition.collectedPageIds.length,
            respeito: expedition.respect,
          }}
          onRioLivre={handleFinalRioLivre}
        />
      )}
      {modal?.type === 'dialogue' && (
        <DialogueModal
          speakerId={modal.targetId}
          seals={expedition.seals}
          story={expedition.story}
          onClose={closeModal}
          onTriggerAction={handleDialogueAction}
        />
      )}

      {modal?.type === 'landmark' && (
        <LandmarkModal landmarkId={modal.landmarkId} onClose={closeModal} />
      )}

      {modal?.type === 'hold_challenge' && (
        <HoldChallengeModal
          onRecordAttempt={handleRecordMathAttempt}
          onSolved={() =>
            setExpedition((prev) => ({
              ...prev,
              story: { ...DEFAULT_STORY_STATE, ...prev.story, manausHoldSolved: true },
            }))
          }
          onContinue={() => setModal({ type: 'boat_prep' })}
          onClose={closeModal}
        />
      )}

      {modal?.type === 'boat_prep' && (
        <BoatPrepModal
          gradeBand={expedition.ageProfile}
          adaptiveLevel={expedition.adaptive.level}
          initialSelectedIds={expedition.selectedItemIds}
          onClose={closeModal}
          onConfirmExpedition={handleConfirmBoatPrep}
        />
      )}

      {modal?.type === 'workshop' && (
        <WorkshopModal
          coins={expedition.coins}
          respect={expedition.respect}
          upgrades={expedition.upgrades}
          cargoRatio={currentCargoKg / Math.max(1, effectiveMaxCargoKg)}
          hullHp={telemetry.hullHp}
          maxHullHp={telemetry.maxHullHp}
          fuel={expedition.fuel}
          maxFuel={expedition.maxFuel}
          foodCount={expedition.foodCount}
          antidoteCount={expedition.antidoteCount}
          notice={toast}
          onBuyUpgrade={handleBuyUpgrade}
          onBuySurvivalSupply={handleBuySurvivalSupply}
          onRepairAndRefuel={handleRepairAndRefuel}
          onClose={closeModal}
        />
      )}

      {/* Live 3D Animated Fishing Overlay */}
      {screen === 'playing' && !modal && telemetry.fishing?.active && (
        <FishingOverlay
          fishing={telemetry.fishing}
          timeOfDay={expedition.timeOfDay}
          gear={expedition.gear}
          baitCount={expedition.baitCount}
          useBait={useBaitPref}
          currentCargoKg={currentCargoKg}
          maxCargoKg={effectiveMaxCargoKg}
          onToggleUseBait={setUseBaitPref}
          onCast={handleCastFishingLine}
          onSetReeling={(reeling) => engineRef.current?.setFishingReeling(reeling)}
          onKeepFish={(fishId, qty) => {
            handleKeepFish(fishId, qty);
            engineRef.current?.retryFishing();
          }}
          onReleaseFish={(fishId) => {
            const reward = getConservationReward(fishId);
            setExpedition((prev) => ({
              ...prev,
              coins: prev.coins + reward.coins,
              respect: prev.respect + reward.points,
            }));
            showToast(`${reward.message} +R$ ${reward.coins} · ${reward.sealLabel}`);
            engineRef.current?.retryFishing();
          }}
          onEatFishNow={(fish) => {
            handleEatFishNow(fish);
            engineRef.current?.retryFishing();
          }}
          onRetry={() => engineRef.current?.retryFishing()}
          onExit={() => engineRef.current?.exitFishing()}
        />
      )}

      {modal?.type === 'market' && (
        <MarketModal
          municipality={modal.municipality}
          timeOfDay={expedition.timeOfDay}
          gradeBand={expedition.ageProfile}
          coins={expedition.coins}
          currentCargoKg={currentCargoKg}
          maxCargoKg={effectiveMaxCargoKg}
          inventory={expedition.inventory}
          gear={expedition.gear}
          foodCount={expedition.foodCount}
          antidoteCount={expedition.antidoteCount}
          baitCount={expedition.baitCount}
          onCompleteBuy={handleCompleteMarketBuy}
          onCompleteSell={handleCompleteMarketSell}
          onRecordMathAttempt={handleRecordMathAttempt}
          onClose={closeModal}
        />
      )}

      {modal?.type === 'inventory' && (
        <InventoryModal
          municipality={telemetry.nearestMunicipality}
          timeOfDay={expedition.timeOfDay}
          coins={expedition.coins}
          currentCargoKg={currentCargoKg}
          maxCargoKg={effectiveMaxCargoKg}
          selectedExpeditionItemIds={expedition.selectedItemIds}
          inventory={expedition.inventory}
          gear={expedition.gear}
          foodCount={expedition.foodCount}
          antidoteCount={expedition.antidoteCount}
          baitCount={expedition.baitCount}
          isPoisoned={telemetry.isPoisoned}
          notice={toast}
          onEatInventoryItem={handleEatInventoryItem}
          onUseFood={() => engineRef.current?.useFoodItem()}
          onUseAntidote={() => engineRef.current?.useAntidoteItem()}
          onClose={closeModal}
        />
      )}

      {modal?.type === 'guardian_puzzle' && (
        <GuardianPuzzleModal
          municipality={modal.municipality}
          gradeBand={expedition.ageProfile}
          adaptiveLevel={expedition.adaptive.level}
          seals={expedition.seals}
          onRecordAttempt={handleRecordMathAttempt}
          onCompleteSeal={handleCompleteGuardianSeal}
          onClose={closeModal}
        />
      )}

      {modal?.type === 'atlas' && (
        <AtlasModal
          initialTab={modal.tab}
          initialPageId={modal.pageId}
          missionPhase={expedition.missionPhase}
          completedPhases={expedition.completedPhases}
          collectedPageIds={expedition.collectedPageIds}
          seals={expedition.seals}
          trackedMunicipality={expedition.trackedMunicipality}
          telemetry={telemetry}
          notice={toast}
          onTrackMunicipality={(id) => {
            amazonAudio.playClick();
            setExpedition((prev) => ({ ...prev, trackedMunicipality: id }));
            showToast(`Rumo fluvial traçado para ${MUNICIPALITIES[id].name}`);
          }}
          onSelectReplayPhase={handleSelectReplayPhase}
          onClose={closeModal}
        />
      )}

      {modal?.type === 'pause' && (
        <PauseModal
          gradeBand={expedition.ageProfile}
          adaptive={expedition.adaptive}
          muted={muted}
          onSelectGradeBand={handleSelectGradeBand}
          onToggleMute={() => setMuted(amazonAudio.toggleMute())}
          onResume={() => setModal(null)}
          onReturnToTitle={handleSwitchStory}
          onResetExpedition={() => startFreshStory(activeSlotId, expedition.ageProfile)}
        />
      )}

      {modal?.type === 'gameover' && (
        <GameOverModal
          reason={modal.reason}
          phaseLabel={modal.phaseLabel}
          coins={expedition.coins}
          respect={expedition.respect}
          onRetryPhase={() => {
            setModal(null);
            engineRef.current?.retryCurrentPhase();
          }}
          onOpenWorkshop={() => setModal({ type: 'workshop', returnTo: modal })}
        />
      )}

      {modal?.type === 'victory' && (
        <VictoryModal
          collectedPagesCount={expedition.collectedPageIds.length}
          respect={expedition.respect}
          coins={expedition.coins}
          adaptive={expedition.adaptive}
          onContinueExploring={() => setModal(null)}
          onOpenAtlas={() =>
            setModal({ type: 'atlas', tab: 'pages', pageId: 'page_coracao_amazonia' })
          }
        />
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { amazonAudio } from './audio/amazonAudio';
import { AtlasModal } from './components/AtlasModal';
import { BoatPrepModal } from './components/BoatPrepModal';
import { DialogueModal } from './components/DialogueModal';
import { GameHUD } from './components/GameHUD';
import { GuardianPuzzleModal } from './components/GuardianPuzzleModal';
import { GameOverModal, PauseModal, VictoryModal } from './components/PauseVictoryModals';
import { TitleScreen } from './components/TitleScreen';
import { WorkshopModal } from './components/WorkshopModal';
import { updateAdaptiveState } from './data/mathEngine';
import {
  ATLAS_PAGES,
  createInitialExpeditionState,
  DIALOGUES,
  EXPEDITION_ITEMS,
  MUNICIPALITIES,
} from './data/worldData';
import { AmazonWorldEngine, type EngineSyncState } from './game/AmazonWorldEngine';
import {
  applyUpgradePurchase,
  getNextMissionPhase,
  getPhaseAfterGuardianSeal,
  MISSION_PHASES,
} from './game/missionLogic';
import type {
  ActiveModal,
  AgeProfile,
  BoatUpgrades,
  GameScreen,
  GuardianSealId,
  InteractableHint,
  LiveTelemetry,
  MissionBannerEvent,
  MissionPhaseId,
  MunicipalityId,
  PersistedExpeditionState,
  TimeOfDayPreset,
} from './types/game';

const STORAGE_KEY = 'atlas_das_aguas_expedition_v2';
const TIME_CYCLE: TimeOfDayPreset[] = ['entardecer', 'manha', 'crepusculo'];

function loadSavedState(): PersistedExpeditionState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedExpeditionState>;
    if (!parsed || !parsed.seals || !parsed.adaptive) return null;
    const base = createInitialExpeditionState(parsed.ageProfile ?? 'cartografo_9_11');
    return {
      ...base,
      ...parsed,
      upgrades: { ...base.upgrades, ...(parsed.upgrades ?? {}) },
      seals: { ...base.seals, ...parsed.seals },
      completedPhases: parsed.completedPhases ?? [],
      collectedCrateIds: parsed.collectedCrateIds ?? [],
    };
  } catch {
    return null;
  }
}

export default function App() {
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const initialSaved = useMemo(() => loadSavedState(), []);
  const [expedition, setExpedition] = useState<PersistedExpeditionState>(
    () => initialSaved ?? createInitialExpeditionState('cartografo_9_11'),
  );
  const [hasSavedProgress, setHasSavedProgress] = useState<boolean>(() =>
    Boolean(
      initialSaved &&
        (initialSaved.boatPrepared ||
          initialSaved.collectedPageIds.length > 0 ||
          initialSaved.completedPhases.length > 0 ||
          Object.values(initialSaved.seals).some(Boolean)),
    ),
  );

  const [screen, setScreen] = useState<GameScreen>(() => (autostart ? 'playing' : 'title'));
  const [modal, setModal] = useState<ActiveModal>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [missionBanner, setMissionBanner] = useState<MissionBannerEvent | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const [telemetry, setTelemetry] = useState<LiveTelemetry>({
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
  });

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AmazonWorldEngine | null>(null);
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
          : modal?.type === 'gameover' || modal?.type === 'victory'
            ? 'gameover'
            : 'playing';
    document.body.dataset.state = state;
  }, [screen, modal]);

  // Persist expedition progress automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expedition));
    } catch {
      // Ignore storage quota errors
    }
  }, [expedition]);

  const currentCargoKg = useMemo(
    () =>
      EXPEDITION_ITEMS.filter((i) => expedition.selectedItemIds.includes(i.id)).reduce(
        (acc, i) => acc + i.weightKg,
        0,
      ),
    [expedition.selectedItemIds],
  );

  const engineSyncState = useMemo<EngineSyncState>(
    () => ({
      screen,
      modalOpen: modal !== null,
      boatPrepared: expedition.boatPrepared,
      cargoRatio: currentCargoKg / Math.max(1, expedition.maxCargoKg),
      cargoItemCount: expedition.selectedItemIds.length,
      fuel: expedition.fuel,
      seals: expedition.seals,
      collectedPageIds: expedition.collectedPageIds,
      collectedCrateIds: expedition.collectedCrateIds,
      trackedMunicipality: expedition.trackedMunicipality,
      heartAwakened: expedition.heartAwakened,
      missionPhase: expedition.missionPhase,
      upgrades: expedition.upgrades,
      timeOfDay: expedition.timeOfDay,
    }),
    [screen, modal, expedition, currentCargoKg],
  );

  const handleWorldInteract = useCallback(
    (hint: InteractableHint) => {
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
        setModal({ type: 'guardian_puzzle', municipality: hint.municipality });
      }
    },
    [showToast],
  );

  const handleActionPhaseCompleted = useCallback(
    (phase: MissionPhaseId) => {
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
    [showMissionBanner],
  );

  const handleActionPhaseFailed = useCallback((reason: 'hull' | 'timer', phase: MissionPhaseId) => {
    amazonAudio.playWrong();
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

  const callbacksRef = useRef({
    onInteract: handleWorldInteract,
    onActionPhaseCompleted: handleActionPhaseCompleted,
    onActionPhaseFailed: handleActionPhaseFailed,
    onCrateCollected: handleCrateCollected,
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
  }, [
    handleWorldInteract,
    handleActionPhaseCompleted,
    handleActionPhaseFailed,
    handleCrateCollected,
  ]);

  // Mount isolated Three.js engine ONCE
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = new AmazonWorldEngine(mountEl, engineSyncState, {
      onTelemetry: (t) => setTelemetry(t),
      onInteract: (hint) => callbacksRef.current.onInteract(hint),
      onModeChanged: (mode) => {
        showToast(
          mode === 'boat'
            ? 'No comando do barco! SHIFT Turbo · F / Clique Pulso Sônico.'
            : 'Em terra firme — siga o feixe dourado ou pressione E para interagir.',
        );
      },
      onFuelDelta: (d) => callbacksRef.current.onFuelDelta(d),
      onMunicipalityVisited: (m) => callbacksRef.current.onMunicipalityVisited(m),
      onActionPhaseCompleted: (p) => callbacksRef.current.onActionPhaseCompleted(p),
      onActionPhaseFailed: (r, p) => callbacksRef.current.onActionPhaseFailed(r, p),
      onCrateCollected: (id, coins, lbl) => callbacksRef.current.onCrateCollected(id, coins, lbl),
      onContextLost: (lost) => setContextLost(lost),
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mounted once for stable WebGL lifecycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.updateSyncState(engineSyncState);
  }, [engineSyncState]);

  const handleCycleTimeOfDay = useCallback(() => {
    amazonAudio.playClick();
    setExpedition((prev) => {
      const idx = TIME_CYCLE.indexOf(prev.timeOfDay);
      const next = TIME_CYCLE[(idx + 1) % TIME_CYCLE.length];
      return { ...prev, timeOfDay: next };
    });
  }, []);

  // Global keyboard shortcuts (Esc, M, U, T, H)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'playing') return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        setModal((prev) => (prev ? null : { type: 'pause' }));
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        setModal((prev) => (prev?.type === 'atlas' ? null : { type: 'atlas', tab: 'missions' }));
      } else if (e.code === 'KeyU') {
        e.preventDefault();
        setModal((prev) => (prev?.type === 'workshop' ? null : { type: 'workshop' }));
      } else if (e.code === 'KeyT' && !modal) {
        e.preventDefault();
        handleCycleTimeOfDay();
      } else if (e.code === 'KeyH' && !modal) {
        e.preventDefault();
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, modal, handleCycleTimeOfDay]);

  const handleSelectAgeProfile = (profile: AgeProfile) => {
    amazonAudio.playClick();
    setExpedition((prev) => ({
      ...prev,
      ageProfile: profile,
      adaptive: { ...prev.adaptive, profile },
    }));
  };

  const handleStartNew = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    amazonAudio.startAmbience();
    amazonAudio.playUirapuruMotif();
    const fresh = createInitialExpeditionState(expedition.ageProfile);
    setExpedition(fresh);
    setHasSavedProgress(true);
    engineRef.current?.resetToManaus();
    setModal(null);
    setScreen('playing');
    showMissionBanner({
      kind: 'started',
      title: MISSION_PHASES.fase1_porto.title,
      subtitle: 'Fale com Dona Raimunda no feixe dourado [E] e prepare o barco!',
    });
  };

  const handleContinue = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    amazonAudio.startAmbience();
    amazonAudio.playUirapuruMotif();
    setModal(null);
    setScreen('playing');
    const meta = MISSION_PHASES[expedition.missionPhase];
    showMissionBanner({
      kind: 'started',
      title: meta.title,
      subtitle: meta.shortObjective,
    });
  };

  const handleDialogueAction = (
    actionType: 'boat_prep' | 'guardian_puzzle' | 'refuel' | 'workshop',
    municipality: GuardianSealId,
  ) => {
    if (actionType === 'boat_prep') {
      setModal({ type: 'boat_prep' });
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
      setModal({ type: 'guardian_puzzle', municipality });
    }
  };

  const handleConfirmBoatPrep = (
    selectedIds: string[],
    _totalWeightKg: number,
    maxCargoKg: number,
    remainingCoins: number,
    fuelBonus: number,
    usedHint: boolean,
  ) => {
    const phaseMeta = MISSION_PHASES.fase1_porto;
    amazonAudio.playMissionPassed();

    setExpedition((prev) => {
      const nextPhase: MissionPhaseId =
        prev.missionPhase === 'fase1_porto' ? 'fase1_corrida' : prev.missionPhase;
      return {
        ...prev,
        selectedItemIds: selectedIds,
        maxCargoKg,
        coins: Math.max(prev.coins, remainingCoins) + phaseMeta.rewardCoins,
        respect: prev.respect + phaseMeta.rewardRespect,
        maxFuel: 100 + fuelBonus,
        fuel: 100 + fuelBonus,
        boatPrepared: true,
        missionPhase: nextPhase,
        completedPhases: prev.completedPhases.includes('fase1_porto')
          ? prev.completedPhases
          : [...prev.completedPhases, 'fase1_porto'],
        seals: { ...prev.seals, manaus: true },
        trackedMunicipality: nextPhase === 'fase1_corrida' ? 'manaus' : prev.trackedMunicipality,
        adaptive: updateAdaptiveState(prev.adaptive, true, usedHint),
        collectedPageIds: prev.collectedPageIds.includes('page_samuel_pilares')
          ? prev.collectedPageIds
          : [...prev.collectedPageIds, 'page_samuel_pilares'],
      };
    });
    setHasSavedProgress(true);
    setModal(null);
    window.setTimeout(() => {
      engineRef.current?.enterBoat();
    }, 60);
    showMissionBanner({
      kind: 'passed',
      title: 'Barco Pronto · Selo I!',
      subtitle: 'Acelere [W] + Turbo [SHIFT] e cruze os 5 portais dourados!',
      rewardCoins: phaseMeta.rewardCoins,
      rewardRespect: phaseMeta.rewardRespect,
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

  const handleRecordMathAttempt = (wasCorrect: boolean, usedHint: boolean) => {
    setExpedition((prev) => ({
      ...prev,
      adaptive: updateAdaptiveState(prev.adaptive, wasCorrect, usedHint),
    }));
  };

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

    setExpedition((prev) => {
      const nextSeals = { ...prev.seals, [municipality]: true };
      const nextPhase = getPhaseAfterGuardianSeal(prev.missionPhase, municipality);
      const pages = prev.collectedPageIds.includes(pageToGrant)
        ? prev.collectedPageIds
        : [...prev.collectedPageIds, pageToGrant];

      return {
        ...prev,
        coins: prev.coins + rewardMeta.rewardCoins,
        respect: prev.respect + rewardMeta.rewardRespect,
        seals: nextSeals,
        missionPhase: nextPhase,
        completedPhases: prev.completedPhases.includes(completedPhaseId)
          ? prev.completedPhases
          : [...prev.completedPhases, completedPhaseId],
        trackedMunicipality: MISSION_PHASES[nextPhase].municipality,
        heartAwakened: prev.heartAwakened || municipality === 'parintins',
        collectedPageIds: pages,
      };
    });

    if (municipality === 'parintins') {
      setModal({ type: 'victory' });
    } else {
      amazonAudio.playMissionPassed();
      setModal(null);
      const nextP = getPhaseAfterGuardianSeal(expedition.missionPhase, municipality);
      showMissionBanner({
        kind: 'passed',
        title: `${MUNICIPALITIES[municipality].sealTitle}`,
        subtitle: `Nova Fase: ${MISSION_PHASES[nextP].title}`,
        rewardCoins: rewardMeta.rewardCoins,
        rewardRespect: rewardMeta.rewardRespect,
      });
    }
  };

  const handleSelectReplayPhase = (phase: MissionPhaseId) => {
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

  const currentPhaseMeta = MISSION_PHASES[expedition.missionPhase];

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

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          ageProfile={expedition.ageProfile}
          hasSavedProgress={hasSavedProgress}
          savedChapterLabel={currentPhaseMeta.chapterName}
          onSelectAgeProfile={handleSelectAgeProfile}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
        />
      )}

      {/* Playing HUD */}
      {screen === 'playing' && (
        <GameHUD
          telemetry={telemetry}
          missionPhase={expedition.missionPhase}
          coins={expedition.coins}
          respect={expedition.respect}
          seals={expedition.seals}
          collectedPagesCount={expedition.collectedPageIds.length}
          totalPagesCount={ATLAS_PAGES.length}
          cargoKg={currentCargoKg}
          maxCargoKg={expedition.maxCargoKg}
          fuel={expedition.fuel}
          maxFuel={expedition.maxFuel}
          timeOfDay={expedition.timeOfDay}
          trackedMunicipality={expedition.trackedMunicipality}
          dockCollapsed={dockCollapsed}
          muted={muted}
          toastMessage={toast}
          missionBanner={missionBanner}
          onToggleDock={() => setDockCollapsed((c) => !c)}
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
          onOpenPause={() => {
            amazonAudio.playClick();
            setModal({ type: 'pause' });
          }}
          onInteractClick={() => engineRef.current?.triggerInteract()}
          onSonicPulseClick={() => engineRef.current?.triggerSonicPulse()}
          onSelectTracked={(id) => {
            amazonAudio.playClick();
            setExpedition((prev) => ({ ...prev, trackedMunicipality: id }));
            showToast(`GPS fluvial traçado para ${MUNICIPALITIES[id].name}`);
          }}
        />
      )}

      {/* Active Modals */}
      {modal?.type === 'dialogue' && (
        <DialogueModal
          speakerId={modal.targetId}
          seals={expedition.seals}
          onClose={() => setModal(null)}
          onTriggerAction={handleDialogueAction}
        />
      )}

      {modal?.type === 'boat_prep' && (
        <BoatPrepModal
          ageProfile={expedition.ageProfile}
          adaptiveLevel={expedition.adaptive.level}
          initialSelectedIds={expedition.selectedItemIds}
          onClose={() => setModal(null)}
          onConfirmExpedition={handleConfirmBoatPrep}
        />
      )}

      {modal?.type === 'workshop' && (
        <WorkshopModal
          coins={expedition.coins}
          respect={expedition.respect}
          upgrades={expedition.upgrades}
          cargoRatio={currentCargoKg / Math.max(1, expedition.maxCargoKg)}
          hullHp={telemetry.hullHp}
          maxHullHp={telemetry.maxHullHp}
          fuel={expedition.fuel}
          maxFuel={expedition.maxFuel}
          onBuyUpgrade={handleBuyUpgrade}
          onRepairAndRefuel={handleRepairAndRefuel}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'guardian_puzzle' && (
        <GuardianPuzzleModal
          municipality={modal.municipality}
          ageProfile={expedition.ageProfile}
          adaptiveLevel={expedition.adaptive.level}
          seals={expedition.seals}
          onRecordAttempt={handleRecordMathAttempt}
          onCompleteSeal={handleCompleteGuardianSeal}
          onClose={() => setModal(null)}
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
          onTrackMunicipality={(id) => {
            amazonAudio.playClick();
            setExpedition((prev) => ({ ...prev, trackedMunicipality: id }));
            showToast(`Rumo fluvial traçado para ${MUNICIPALITIES[id].name}`);
          }}
          onSelectReplayPhase={handleSelectReplayPhase}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'pause' && (
        <PauseModal
          ageProfile={expedition.ageProfile}
          adaptive={expedition.adaptive}
          muted={muted}
          onSelectAgeProfile={handleSelectAgeProfile}
          onToggleMute={() => setMuted(amazonAudio.toggleMute())}
          onResume={() => setModal(null)}
          onReturnToTitle={() => {
            setModal(null);
            setScreen('title');
          }}
          onResetExpedition={handleStartNew}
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
          onOpenWorkshop={() => setModal({ type: 'workshop' })}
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

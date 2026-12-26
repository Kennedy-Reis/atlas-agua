import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { amazonAudio } from './audio/amazonAudio';
import { AtlasModal } from './components/AtlasModal';
import { BoatPrepModal } from './components/BoatPrepModal';
import { DialogueModal } from './components/DialogueModal';
import { GameHUD } from './components/GameHUD';
import { GuardianPuzzleModal } from './components/GuardianPuzzleModal';
import { PauseModal, VictoryModal } from './components/PauseVictoryModals';
import { TitleScreen } from './components/TitleScreen';
import { updateAdaptiveState } from './data/mathEngine';
import {
  ATLAS_PAGES,
  createInitialExpeditionState,
  DIALOGUES,
  EXPEDITION_ITEMS,
  MUNICIPALITIES,
} from './data/worldData';
import { AmazonWorldEngine, type EngineSyncState } from './game/AmazonWorldEngine';
import type {
  ActiveModal,
  AgeProfile,
  GameScreen,
  GuardianSealId,
  InteractableHint,
  LiveTelemetry,
  MunicipalityId,
  PersistedExpeditionState,
} from './types/game';

const STORAGE_KEY = 'atlas_das_aguas_expedition_v1';

function loadSavedState(): PersistedExpeditionState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedExpeditionState;
    if (!parsed || !parsed.seals || !parsed.adaptive) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function App() {
  const initialSaved = useMemo(() => loadSavedState(), []);
  const [expedition, setExpedition] = useState<PersistedExpeditionState>(
    () => initialSaved ?? createInitialExpeditionState('cartografo_9_11'),
  );
  const [hasSavedProgress, setHasSavedProgress] = useState<boolean>(
    () =>
      Boolean(
        initialSaved &&
          (initialSaved.boatPrepared ||
            initialSaved.collectedPageIds.length > 0 ||
            Object.values(initialSaved.seals).some(Boolean)),
      ),
  );

  const [screen, setScreen] = useState<GameScreen>('title');
  const [modal, setModal] = useState<ActiveModal>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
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
  });

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AmazonWorldEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  // Persist expedition progress automatically in localStorage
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
      trackedMunicipality: expedition.trackedMunicipality,
      heartAwakened: expedition.heartAwakened,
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
            collectedPageIds: [...prev.collectedPageIds, hint.pageId!],
          };
        });
        if (page) {
          showToast(`Nova página do Atlas coletada: "${page.title}"`);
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

  const callbacksRef = useRef({
    onInteract: handleWorldInteract,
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
          fuel: prev.maxFuel, // Gentle dock refuel at each municipality port!
          visitedMunicipalities: already
            ? prev.visitedMunicipalities
            : [...prev.visitedMunicipalities, municipality],
        };
      });
      showToast(`Atracado em ${MUNICIPALITIES[municipality].name} · Tanque reabastecido no porto`);
    },
  });

  useEffect(() => {
    callbacksRef.current.onInteract = handleWorldInteract;
  }, [handleWorldInteract]);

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
            ? 'Zarpando pelos rios do Amazonas! Use WASD para navegar.'
            : 'Explorando a pé — aproxime-se de moradores, páginas ou santuários.',
        );
      },
      onFuelDelta: (d) => callbacksRef.current.onFuelDelta(d),
      onMunicipalityVisited: (m) => callbacksRef.current.onMunicipalityVisited(m),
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

  // Push lightweight state sync updates into the engine without re-mounting WebGL
  useEffect(() => {
    engineRef.current?.updateSyncState(engineSyncState);
  }, [engineSyncState]);

  // Global keyboard shortcuts for UI overlays (M, Esc, H)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'playing') return;
      if (e.code === 'Escape') {
        e.preventDefault();
        setModal((prev) => (prev ? null : { type: 'pause' }));
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        setModal((prev) => (prev?.type === 'atlas' ? null : { type: 'atlas', tab: 'map' }));
      } else if (e.code === 'KeyH' && !modal) {
        e.preventDefault();
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, modal]);

  const handleSelectAgeProfile = (profile: AgeProfile) => {
    amazonAudio.playClick();
    setExpedition((prev) => ({
      ...prev,
      ageProfile: profile,
      adaptive: {
        ...prev.adaptive,
        profile,
      },
    }));
  };

  const handleStartNew = () => {
    amazonAudio.startAmbience();
    amazonAudio.playUirapuruMotif();
    const fresh = createInitialExpeditionState(expedition.ageProfile);
    setExpedition(fresh);
    setHasSavedProgress(true);
    engineRef.current?.resetToManaus();
    setModal(null);
    setScreen('playing');
    showToast('Bem-vindo a Manaus! Fale com Dona Raimunda no trapiche com [E].');
  };

  const handleContinue = () => {
    amazonAudio.startAmbience();
    amazonAudio.playUirapuruMotif();
    setModal(null);
    setScreen('playing');
    showToast('Expedição retomada! Consulte o Atlas [M] para ver seu rumo.');
  };

  const handleDialogueAction = (
    actionType: 'boat_prep' | 'guardian_puzzle' | 'refuel',
    municipality: GuardianSealId,
  ) => {
    if (actionType === 'boat_prep') {
      setModal({ type: 'boat_prep' });
      return;
    }
    if (actionType === 'refuel') {
      amazonAudio.playCorrect();
      setExpedition((prev) => ({ ...prev, fuel: prev.maxFuel }));
      setModal(null);
      showToast('Barco reabastecido com biocombustível regional!');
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
    setExpedition((prev) => ({
      ...prev,
      selectedItemIds: selectedIds,
      maxCargoKg,
      coins: remainingCoins,
      maxFuel: 100 + fuelBonus,
      fuel: 100 + fuelBonus,
      boatPrepared: true,
      seals: { ...prev.seals, manaus: true },
      trackedMunicipality: prev.seals.careiro ? prev.trackedMunicipality : 'careiro',
      adaptive: updateAdaptiveState(prev.adaptive, true, usedHint),
      collectedPageIds: prev.collectedPageIds.includes('page_samuel_pilares')
        ? prev.collectedPageIds
        : [...prev.collectedPageIds, 'page_samuel_pilares'],
    }));
    setHasSavedProgress(true);
    setModal(null);
    showToast(
      'Selo I conquistado! Barco pronto no trapiche — pressione [E] perto da água para zarpar a Careiro da Várzea.',
    );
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
    const nextTrackMap: Record<Exclude<MunicipalityId, 'manaus'>, MunicipalityId> = {
      careiro: 'novo_airao',
      novo_airao: 'parintins',
      parintins: 'parintins',
    };

    const pageToGrant = grantedPageMap[municipality];
    let shouldShowVictory = false;

    setExpedition((prev) => {
      const nextSeals = { ...prev.seals, [municipality]: true };
      const allFour =
        nextSeals.manaus && nextSeals.careiro && nextSeals.novo_airao && nextSeals.parintins;
      if (municipality === 'parintins' && !prev.heartAwakened) {
        shouldShowVictory = true;
      }
      const pages = prev.collectedPageIds.includes(pageToGrant)
        ? prev.collectedPageIds
        : [...prev.collectedPageIds, pageToGrant];

      return {
        ...prev,
        seals: nextSeals,
        trackedMunicipality: allFour ? 'parintins' : nextTrackMap[municipality],
        heartAwakened: prev.heartAwakened || municipality === 'parintins',
        collectedPageIds: pages,
      };
    });

    if (shouldShowVictory || municipality === 'parintins') {
      setModal({ type: 'victory' });
    } else {
      setModal(null);
      showToast(
        `${MUNICIPALITIES[municipality].sealTitle} conquistado! Próximo rumo traçado na bússola.`,
      );
    }
  };

  const savedSealsCount = Object.values(expedition.seals).filter(Boolean).length;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0d221c]">
      {/* Isolated WebGL Canvas Container */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full" />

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
          savedSealsCount={savedSealsCount}
          onSelectAgeProfile={handleSelectAgeProfile}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
        />
      )}

      {/* Playing HUD */}
      {screen === 'playing' && (
        <GameHUD
          telemetry={telemetry}
          seals={expedition.seals}
          collectedPagesCount={expedition.collectedPageIds.length}
          totalPagesCount={ATLAS_PAGES.length}
          cargoKg={currentCargoKg}
          maxCargoKg={expedition.maxCargoKg}
          fuel={expedition.fuel}
          maxFuel={expedition.maxFuel}
          boatPrepared={expedition.boatPrepared}
          trackedMunicipality={expedition.trackedMunicipality}
          dockCollapsed={dockCollapsed}
          muted={muted}
          toastMessage={toast}
          onToggleDock={() => setDockCollapsed((c) => !c)}
          onToggleMute={() => setMuted(amazonAudio.toggleMute())}
          onOpenAtlas={() => {
            amazonAudio.playClick();
            setModal({ type: 'atlas', tab: 'map' });
          }}
          onOpenPause={() => {
            amazonAudio.playClick();
            setModal({ type: 'pause' });
          }}
          onInteractClick={() => engineRef.current?.triggerInteract()}
          onSelectTracked={(id) => {
            amazonAudio.playClick();
            setExpedition((prev) => ({ ...prev, trackedMunicipality: id }));
            showToast(`Bússola ajustada para ${MUNICIPALITIES[id].name}`);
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
          collectedPageIds={expedition.collectedPageIds}
          seals={expedition.seals}
          trackedMunicipality={expedition.trackedMunicipality}
          telemetry={telemetry}
          onTrackMunicipality={(id) => {
            amazonAudio.playClick();
            setExpedition((prev) => ({ ...prev, trackedMunicipality: id }));
            showToast(`Rumo fluvial traçado para ${MUNICIPALITIES[id].name}`);
          }}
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

      {modal?.type === 'victory' && (
        <VictoryModal
          collectedPagesCount={expedition.collectedPageIds.length}
          adaptive={expedition.adaptive}
          onContinueExploring={() => setModal(null)}
          onOpenAtlas={() => setModal({ type: 'atlas', tab: 'pages', pageId: 'page_coracao_amazonia' })}
        />
      )}
    </div>
  );
}

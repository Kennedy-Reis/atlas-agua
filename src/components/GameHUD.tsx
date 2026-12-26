import { BookOpen, ChevronDown, ChevronUp, Compass, Pause, Volume2, VolumeX } from 'lucide-react';
import { MUNICIPALITIES, MUNICIPALITY_ORDER } from '../data/worldData';
import type {
  GuardianSealId,
  LiveTelemetry,
  MunicipalityId,
} from '../types/game';

interface GameHUDProps {
  telemetry: LiveTelemetry;
  seals: Record<GuardianSealId, boolean>;
  collectedPagesCount: number;
  totalPagesCount: number;
  cargoKg: number;
  maxCargoKg: number;
  fuel: number;
  maxFuel: number;
  boatPrepared: boolean;
  trackedMunicipality: MunicipalityId;
  dockCollapsed: boolean;
  muted: boolean;
  toastMessage: string | null;
  onToggleDock: () => void;
  onToggleMute: () => void;
  onOpenAtlas: () => void;
  onOpenPause: () => void;
  onInteractClick: () => void;
  onSelectTracked: (id: MunicipalityId) => void;
}

function getActiveObjectiveText(
  boatPrepared: boolean,
  seals: Record<GuardianSealId, boolean>,
): string {
  if (!boatPrepared) {
    return 'Manaus · Fale com Dona Raimunda e prepare o barco no porto';
  }
  if (!seals.careiro) {
    return 'Careiro da Várzea · Navegue ao Encontro das Águas e desperte a Cobra Grande';
  }
  if (!seals.novo_airao) {
    return 'Novo Airão · Suba o Rio Negro até Anavilhanas e encontre o Curupira';
  }
  if (!seals.parintins) {
    return 'Parintins · Siga pelo Rio Amazonas até a Cachoeira da Iara';
  }
  return 'Coração da Amazônia desperto · Explore livremente e complete o Atlas';
}

export function GameHUD({
  telemetry,
  seals,
  collectedPagesCount,
  totalPagesCount,
  cargoKg,
  maxCargoKg,
  fuel,
  maxFuel,
  boatPrepared,
  trackedMunicipality,
  dockCollapsed,
  muted,
  toastMessage,
  onToggleDock,
  onToggleMute,
  onOpenAtlas,
  onOpenPause,
  onInteractClick,
  onSelectTracked,
}: GameHUDProps) {
  const locationLabel =
    telemetry.currentMunicipality === 'rio'
      ? `Navegando · Próx. a ${MUNICIPALITIES[telemetry.nearestMunicipality].name}`
      : MUNICIPALITIES[telemetry.currentMunicipality].name;

  const sealsDone = Object.values(seals).filter(Boolean).length;
  const objective = getActiveObjectiveText(boatPrepared, seals);
  const targetMeta = MUNICIPALITIES[trackedMunicipality];

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-5">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Municipality, Live Compass & Objective */}
        <div className="bg-[#0e221c]/90 border border-[#f6efe2]/15 rounded-lg px-4 py-2.5 max-w-md">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-full border border-[#e5a93c]/50 bg-[#143027] flex items-center justify-center shrink-0"
              title={`Rumo para ${targetMeta.name}`}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                style={{ transform: `rotate(${telemetry.targetBearingDeg}deg)` }}
                className="transition-transform duration-150"
              >
                <path d="M12 2L15.5 12L12 10L8.5 12L12 2Z" fill="#e5a93c" />
                <path d="M12 22L15 13L12 15L9 13L12 22Z" fill="#7aa698" fillOpacity="0.65" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#e5a93c] font-medium">
                <span className="truncate">{locationLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums whitespace-nowrap">
                  {telemetry.playerMode === 'boat' ? 'No Barco' : 'A Pé'}
                </span>
              </div>
              <div className="text-xs sm:text-sm text-[#f6efe2] font-medium leading-snug mt-0.5">
                {objective}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-[#a9c7bc] mt-0.5">
                Rumo: {targetMeta.name} · {telemetry.targetDistanceM} m
              </div>
            </div>
          </div>
        </div>

        {/* Top-Right: Guardian Seals, Atlas Count & Quick Controls */}
        <div className="pointer-events-auto flex items-center gap-2 bg-[#0e221c]/90 border border-[#f6efe2]/15 rounded-lg px-3.5 py-2">
          <div className="hidden sm:flex items-center gap-3 pr-2 border-r border-[#f6efe2]/15 text-xs">
            <div className="flex items-center gap-1.5" title="Selos dos Guardiões">
              <span className="text-[#c8d8d0]">Selos</span>
              <span className="font-mono tabular-nums font-semibold text-[#e5a93c]">
                {sealsDone}/4
              </span>
            </div>
            <span className="text-[#f6efe2]/25" aria-hidden="true">
              ·
            </span>
            <div className="flex items-center gap-1.5" title="Páginas do Atlas do Professor Samuel">
              <span className="text-[#c8d8d0]">Atlas</span>
              <span className="font-mono tabular-nums font-semibold text-[#26c6b8]">
                {collectedPagesCount}/{totalPagesCount}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAtlas}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#17382d] hover:bg-[#1f493b] text-xs font-medium text-[#f6efe2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Abrir Atlas e Carta Fluvial (M)"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#e5a93c]" />
            <span>Atlas [M]</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="p-1.5 rounded-md bg-[#142c24] hover:bg-[#1c3d32] text-[#e8dec9] transition-colors cursor-pointer"
            title={muted ? 'Ativar áudio' : 'Silenciar áudio'}
            aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenPause}
            className="p-1.5 rounded-md bg-[#142c24] hover:bg-[#1c3d32] text-[#e8dec9] transition-colors cursor-pointer"
            title="Pausa (Esc)"
            aria-label="Pausa"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Transient Discovery Toast (centered top-below-HUD, never blocking viewport center) */}
      {toastMessage && (
        <div className="mx-auto mt-2 bg-[#143329]/95 border border-[#e5a93c]/70 text-[#f6efe2] text-xs sm:text-sm font-medium px-4 py-2 rounded-lg">
          {toastMessage}
        </div>
      )}

      {/* Bottom Area: Contextual Interact Prompt + Collapsible Unified Bottom Dock */}
      <div className="flex flex-col items-center gap-2.5 mt-auto">
        {telemetry.interactable && (
          <button
            type="button"
            onClick={onInteractClick}
            className="pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-lg bg-[#f6efe2] text-[#1c1610] border border-[#e5a93c] shadow-lg hover:bg-[#fffaf0] transition-colors cursor-pointer"
          >
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#143027] text-[#e5a93c]">
              E
            </span>
            <span className="text-left">
              <span className="block text-sm font-semibold leading-tight">
                {telemetry.interactable.label}
              </span>
              {telemetry.interactable.sublabel && (
                <span className="block text-[11px] text-[#5c4d3c]">
                  {telemetry.interactable.sublabel}
                </span>
              )}
            </span>
          </button>
        )}

        {/* Collapsible Bottom Control Dock (Cinema / Zen toggle) */}
        <div className="pointer-events-auto flex flex-col items-center max-w-[min(900px,94vw)]">
          <button
            type="button"
            onClick={onToggleDock}
            className="flex items-center gap-1.5 px-3 py-1 rounded-t-md bg-[#0e221c]/90 border border-b-0 border-[#f6efe2]/15 text-[11px] text-[#c8d8d0] hover:text-[#f6efe2] cursor-pointer whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Mostrar Instrumentos [H]</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Ocultar Instrumentos [H]</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="w-full bg-[#0e221c]/92 border border-[#f6efe2]/15 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
              {/* Boat / Expedition Metrics (tabular-nums, no pills) */}
              <div className="flex items-center gap-4 text-xs">
                <div>
                  <span className="text-[#9cb8ae] mr-1.5">Carga</span>
                  <span className="font-mono tabular-nums font-semibold text-[#f6efe2]">
                    {cargoKg}/{maxCargoKg} kg
                  </span>
                </div>
                <span className="text-[#f6efe2]/20" aria-hidden="true">
                  ·
                </span>
                <div>
                  <span className="text-[#9cb8ae] mr-1.5">Combustível</span>
                  <span
                    className={`font-mono tabular-nums font-semibold ${
                      fuel < 25 ? 'text-[#f08b5c]' : 'text-[#26c6b8]'
                    }`}
                  >
                    {Math.round((fuel / Math.max(1, maxFuel)) * 100)}%
                  </span>
                </div>
                {telemetry.playerMode === 'boat' && (
                  <>
                    <span className="text-[#f6efe2]/20" aria-hidden="true">
                      ·
                    </span>
                    <div>
                      <span className="text-[#9cb8ae] mr-1.5">Velocidade</span>
                      <span className="font-mono tabular-nums font-semibold text-[#e5a93c]">
                        {telemetry.speedKnots} nós
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Compass Route Tracking Selector for the 4 Amazonas Municipalities */}
              <div className="flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#e5a93c] shrink-0 mr-1" />
                {MUNICIPALITY_ORDER.map((id) => {
                  const m = MUNICIPALITIES[id];
                  const active = trackedMunicipality === id;
                  const done = seals[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectTracked(id)}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#e5a93c] text-[#142019] font-semibold'
                          : 'bg-[#153128] text-[#d7ccb5] hover:bg-[#1e4337]'
                      }`}
                    >
                      {m.name}
                      {done ? ' ✓' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import {
  AlertTriangle,
  Apple,
  Backpack,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Flashlight,
  FlaskConical,
  Info,
  Pause,
  Radio,
  Sun,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { MUNICIPALITIES, MUNICIPALITY_ORDER, WORLD_FOREST_CENTERS } from '../data/worldData';
import { getRankTitle, MISSION_PHASES } from '../game/missionLogic';
import { diasParaCheia, faroisAcesos, getStoryObjective } from '../game/storyLogic';
import { getDifficultyBadgeColors, MUNICIPALITY_BIOMES } from '../game/survivalLogic';
import type {
  GuardianSealId,
  LiveTelemetry,
  MissionBannerEvent,
  MissionPhaseId,
  MunicipalityId,
  StoryState,
  TimeOfDayPreset,
} from '../types/game';

interface GameHUDProps {
  /** Shared compact flag: touch-first device or small viewport. */
  compact: boolean;
  telemetry: LiveTelemetry;
  missionPhase: MissionPhaseId;
  coins: number;
  respect: number;
  seals: Record<GuardianSealId, boolean>;
  collectedPagesCount: number;
  totalPagesCount: number;
  cargoKg: number;
  maxCargoKg: number;
  fuel: number;
  maxFuel: number;
  foodCount: number;
  antidoteCount: number;
  timeOfDay: TimeOfDayPreset;
  trackedMunicipality: MunicipalityId;
  story?: StoryState;
  dockCollapsed: boolean;
  detailsOpen: boolean;
  muted: boolean;
  toastMessage: string | null;
  missionBanner: MissionBannerEvent | null;
  onToggleDock: () => void;
  onSetDetailsOpen: (open: boolean) => void;
  onToggleMute: () => void;
  onCycleTimeOfDay: () => void;
  onOpenAtlas: () => void;
  onOpenWorkshop: () => void;
  onOpenInventory: () => void;
  onOpenPause: () => void;
  onInteractClick: () => void;
  onSonicPulseClick: () => void;
  onToggleFlashlight: () => void;
  onUseFood: () => void;
  onUseAntidote: () => void;
  onTapGrappleEscape: () => void;
  onSelectTracked: (id: MunicipalityId) => void;
}

const TIME_LABELS: Record<TimeOfDayPreset, string> = {
  manha: 'Manhã',
  entardecer: 'Pôr do Sol',
  crepusculo: 'Crepúsculo',
};

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const RADAR_WORLD_EXTENT = 320;

function worldToRadar(x: number, z: number): { rx: number; ry: number } {
  const clampedX = Math.max(-RADAR_WORLD_EXTENT, Math.min(RADAR_WORLD_EXTENT, x));
  const clampedZ = Math.max(-RADAR_WORLD_EXTENT, Math.min(RADAR_WORLD_EXTENT, z));
  return {
    rx: 80 + (clampedX / RADAR_WORLD_EXTENT) * 70,
    ry: 80 + (clampedZ / RADAR_WORLD_EXTENT) * 70,
  };
}

export function GameHUD({
  compact,
  telemetry,
  missionPhase,
  coins,
  respect,
  seals,
  collectedPagesCount,
  totalPagesCount,
  cargoKg,
  maxCargoKg,
  fuel,
  maxFuel,
  foodCount,
  antidoteCount,
  timeOfDay,
  trackedMunicipality,
  story,
  dockCollapsed,
  detailsOpen,
  muted,
  toastMessage,
  missionBanner,
  onToggleDock,
  onSetDetailsOpen,
  onToggleMute,
  onCycleTimeOfDay,
  onOpenAtlas,
  onOpenWorkshop,
  onOpenInventory,
  onOpenPause,
  onInteractClick,
  onSonicPulseClick,
  onToggleFlashlight,
  onUseFood,
  onUseAntidote,
  onTapGrappleEscape,
  onSelectTracked,
}: GameHUDProps) {
  // No celular o HUD fica recolhido: objetivo curto sempre visível e o resto
  // (texto completo, barras, botões e rotas) atrás do botão Detalhes.
  const phaseMeta = MISSION_PHASES[missionPhase];
  const sealsDone = Object.values(seals).filter(Boolean).length;
  const hpPct = Math.max(
    0,
    Math.min(100, Math.round((telemetry.hullHp / Math.max(1, telemetry.maxHullHp)) * 100)),
  );
  const fuelPct = Math.max(0, Math.min(100, Math.round((fuel / Math.max(1, maxFuel)) * 100)));

  const playerHealthPct = Math.max(0, Math.min(100, Math.round(telemetry.playerHealth)));
  const playerHungerPct = Math.max(0, Math.min(100, Math.round(telemetry.playerHunger)));
  const playerEnergyPct = Math.max(0, Math.min(100, Math.round(telemetry.playerEnergy)));

  const vitalCues = [
    { label: 'Vida', pct: playerHealthPct },
    ...(telemetry.playerMode === 'boat' ? [{ label: 'Casco', pct: hpPct }] : []),
  ];

  const lowHullDanger = telemetry.playerMode === 'boat' && hpPct <= 30;
  const lowLifeDanger = playerHealthPct <= 30;
  const biome = MUNICIPALITY_BIOMES[telemetry.nearestMunicipality];
  const diffColors = getDifficultyBadgeColors(biome.difficulty);

  const playerRadar = worldToRadar(telemetry.playerX, telemetry.playerZ);
  const objRadar = telemetry.activeObjectivePos
    ? worldToRadar(telemetry.activeObjectivePos[0], telemetry.activeObjectivePos[1])
    : null;
  const headingDeg = (-telemetry.headingRad * 180) / Math.PI + 180;
  const storyObjective =
    story && (missionPhase === 'livre' || !story.farolEncontroAceso)
      ? getStoryObjective(story)
      : null;
  const objectiveTitle = storyObjective ? storyObjective.titulo : phaseMeta.title;
  const objectiveText = storyObjective ? storyObjective.texto : phaseMeta.shortObjective;

  // During the live 3D fishing scene, FishingOverlay owns the minimal perimeter HUD
  if (telemetry.fishing?.active) {
    return toastMessage ? (
      <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
        <div className="bg-[#102921]/95 border border-[#e5a93c]/65 text-[#f6efe2] text-xs wide:text-sm font-medium px-4 py-2 rounded-lg shadow-lg">
          {toastMessage}
        </div>
      </div>
    ) : null;
  }

  return (
    <div
      data-compact={compact || undefined}
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between safe-pad [--pad:0.5rem] wide:[--pad:0.875rem] wide:md:[--pad:1.25rem] overflow-hidden"
    >
      {/* Subtle Peripheral Danger / Poison Vignette */}
      {(lowHullDanger || lowLifeDanger) && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 95px rgba(217, 56, 41, 0.58)',
          }}
        />
      )}
      {telemetry.isPoisoned && !(lowHullDanger || lowLifeDanger) && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 85px rgba(68, 214, 92, 0.42)',
          }}
        />
      )}

      {/* ── TOP PERIMETER ROW ── */}
      <div className={`flex flex-col gap-2 max-w-full ${detailsOpen ? 'min-h-0' : ''}`}>
      <div className="flex shrink-0 items-start justify-between gap-2 wide:flex-wrap wide:gap-3 max-w-full">
        {/* Top-Left: Active Mission / Phase Tracker + Biome Difficulty */}
        <div className="bg-[#0b1c17]/92 border border-[#e5a93c]/35 rounded-lg px-2.5 py-1 wide:px-3.5 wide:py-2.5 flex-1 sm:flex-initial wide:flex-none sm:w-auto sm:max-w-md shadow-lg min-w-0">
          <div
            className={`${
              phaseMeta.targetCount > 1 || telemetry.missionTimerSec !== null
                ? 'flex'
                : 'hidden wide:flex'
            } items-center justify-between gap-3 text-[11px] font-mono tabular-nums`}
          >
            <span className="hidden wide:inline text-[#e5a93c] font-semibold truncate">{phaseMeta.chapterName}</span>
            <div className="flex items-center gap-2 shrink-0">
              {phaseMeta.targetCount > 1 && (
                <span className="text-[#45f2e4] font-bold">
                  {telemetry.missionProgressCurrent}/{telemetry.missionProgressTotal}
                </span>
              )}
              {telemetry.missionTimerSec !== null && (
                <span
                  className={`font-bold px-1.5 py-0.5 rounded ${
                    telemetry.missionTimerSec <= 15
                      ? 'bg-[#c9382b] text-white'
                      : 'bg-[#17382d] text-[#ffdf7a]'
                  }`}
                >
                  {formatTimer(telemetry.missionTimerSec)}
                </span>
              )}
            </div>
          </div>

          <div
            className="text-[13px] wide:text-base font-bold text-[#f6efe2] leading-tight mt-0.5"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {objectiveTitle}
          </div>
          <div className="hidden wide:block text-xs text-[#d7e5df] leading-snug mt-0.5">
            {objectiveText}
          </div>
          <div className="mt-0.5 wide:mt-1.5 flex items-center gap-2">
            {story && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#17382d] border border-[#e5a93c]/40 px-1.5 py-0.5 wide:px-2.5 wide:py-1 text-[9px] min-[400px]:text-[10px] wide:text-[11px] font-semibold text-[#ffdf7a] whitespace-nowrap">
                {compact ? (
                  <span className="flex flex-wrap gap-x-1 min-w-0 whitespace-normal leading-tight">
                    <span><span aria-hidden="true">🗼</span> Faróis {faroisAcesos(story)}/6</span>
                    <span>Cheia em {diasParaCheia(story)} dias</span>
                  </span>
                ) : (
                  <>
                    <span aria-hidden="true">🗼</span>
                    Faróis {faroisAcesos(story)}/6 · Cheia em {diasParaCheia(story)} dias
                  </>
                )}
              </span>
            )}
          </div>

          {/* Location + Difficulty Tier Strip */}
          <div className="hidden wide:flex mt-1.5 pt-1.5 border-t border-[#f6efe2]/10 flex-wrap items-center gap-2 text-[10px] font-mono tabular-nums">
            <span
              className="px-1.5 py-0.5 rounded font-semibold border"
              style={{
                backgroundColor: diffColors.bg,
                color: diffColors.text,
                borderColor: diffColors.border,
              }}
              title={biome.hazardSummary}
            >
              {MUNICIPALITIES[telemetry.nearestMunicipality].name} · {biome.difficultyLabel}
            </span>
            {telemetry.inForestZone && (
              <span className="text-[#78e6a8] font-semibold">Mata Explorável</span>
            )}
            {telemetry.inFloodedWater && (
              <span className="text-[#5cd6f5] font-semibold">Várzea Alagada</span>
            )}
            <span className="text-[#8fb8ab]">
              {telemetry.targetDistanceM}m ·{' '}
              {telemetry.playerMode === 'boat' ? `${telemetry.speedKnots} nós` : 'A pé'}
            </span>
          </div>
        </div>

        {/* Top-Right: GTA Economy, Wanted/Alert Stars & Utility Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 max-w-full">
          <div className="flex flex-nowrap wide:flex-wrap items-center justify-end gap-1.5 wide:gap-2.5 bg-[#0b1c17]/92 border border-[#f6efe2]/15 rounded-lg px-2 py-1.5 wide:px-3.5 wide:py-2 shadow-lg max-w-full">
            {/* Money + Respect */}
            <div className="text-right wide:pr-2.5 wide:border-r border-[#f6efe2]/15">
              <div className="text-[13px] wide:text-lg font-mono tabular-nums font-bold text-[#5ce08b] leading-none whitespace-nowrap">
                R$ {coins}
              </div>
              <div className="wide:hidden text-[9px] font-mono tabular-nums text-[#8fb8ab] mt-0.5">{telemetry.targetDistanceM}m</div>
              <div className="hidden wide:block text-[10px] font-mono tabular-nums text-[#c9d8d1] mt-0.5">
                {getRankTitle(respect)} · {sealsDone}/4 Selos
              </div>
            </div>

            {/* Utility Action Buttons */}
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenWorkshop();
              }}
              className="hidden wide:flex min-h-[44px] min-w-[44px] justify-center items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#e5a93c] hover:bg-[#f0ba52] text-xs font-semibold text-[#142019] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Estaleiro, Melhorias e Suprimentos (U)"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span className="hidden wide:inline">Estaleiro</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenInventory();
              }}
              className="hidden wide:flex min-h-[44px] min-w-[44px] justify-center items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#17382d] hover:bg-[#1f493b] text-xs font-medium text-[#f6efe2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Abrir Inventário e Carga (I)"
            >
              <Backpack className="w-3.5 h-3.5 text-[#5ce08b]" />
              <span className="hidden wide:inline">Mochila</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenAtlas();
              }}
              className="hidden wide:flex min-h-[44px] min-w-[44px] justify-center items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#17382d] hover:bg-[#1f493b] text-xs font-medium text-[#f6efe2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Abrir Atlas, Missões e Mapa (M)"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#e5a93c]" />
              <span className="hidden wide:inline">
                Atlas {collectedPagesCount}/{totalPagesCount}
              </span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleTimeOfDay();
              }}
              className="hidden wide:flex min-h-[44px] min-w-[44px] justify-center items-center gap-1 px-2 py-1.5 rounded-md bg-[#142c24] hover:bg-[#1c3d32] text-[#e8dec9] text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={`Alterar horário do dia [T] (${TIME_LABELS[timeOfDay]})`}
              aria-label="Alterar horário do dia"
            >
              <Sun className="w-3.5 h-3.5 text-[#ffcf70]" />
              <span className="hidden md:inline">{TIME_LABELS[timeOfDay]}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="hidden wide:flex min-h-[44px] min-w-[44px] items-center justify-center p-1.5 rounded-md bg-[#142c24] hover:bg-[#1c3d32] text-[#e8dec9] transition-colors cursor-pointer"
              title={muted ? 'Ativar áudio' : 'Silenciar áudio'}
              aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Detalhes"
              aria-expanded={detailsOpen}
              onClick={(e) => {
                e.currentTarget.blur();
                onSetDetailsOpen(!detailsOpen);
              }}
              className="wide:hidden min-h-[44px] flex items-center gap-0.5 px-1.5 rounded-md bg-[#17382d] text-[#f6efe2] text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Info className="w-4 h-4 text-[#e5a93c]" />
              <span className="hidden min-[380px]:inline">Detalhes</span>
              {detailsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenPause();
              }}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center p-1.5 rounded-md bg-[#142c24] hover:bg-[#1c3d32] text-[#e8dec9] transition-colors cursor-pointer"
              title="Pausa (Esc)"
              aria-label="Pausa"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* GTA-Style Wanted / River Alert Stars */}
          {telemetry.wantedStars > 0 && (
            <div
              className="flex items-center gap-1.5 bg-[#1f0d0c]/92 border border-[#e04a3a]/60 rounded-md px-3 py-1"
              aria-label={`Nível de alerta fluvial ${telemetry.wantedStars} de 3`}
            >
              <span className="text-[10px] font-mono font-semibold text-[#ff9d91] mr-1">
                PERSEGUIÇÃO
              </span>
              {[1, 2, 3].map((star) => {
                const lit = star <= telemetry.wantedStars;
                return (
                  <svg
                    key={star}
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill={lit ? '#ff5442' : '#3a2220'}
                    stroke={lit ? '#ffd27d' : '#69403c'}
                    strokeWidth="1.5"
                    aria-hidden="true"
                  >
                    <path d="M12 2L14.9 8.6L22 9.3L16.6 14L18.2 21L12 17.3L5.8 21L7.4 14L2 9.3L9.1 8.6L12 2Z" />
                  </svg>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Detalhes recolhidos no celular: tudo que saiu da tela continua aqui */}
      {detailsOpen && (
        <div className="wide:hidden pointer-events-auto bg-[#0b1c17]/96 border border-[#e5a93c]/35 rounded-lg px-3 py-2.5 shadow-xl min-h-0 max-h-[58vh] overflow-y-auto">
          <div className="text-[10px] font-mono text-[#e5a93c] font-semibold">{phaseMeta.chapterName}</div>
          <div className="text-xs text-[#d7e5df] leading-snug mt-0.5">{objectiveText}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] font-mono tabular-nums">
            <span
              className="px-1.5 py-0.5 rounded font-semibold border"
              style={{ backgroundColor: diffColors.bg, color: diffColors.text, borderColor: diffColors.border }}
            >
              {MUNICIPALITIES[telemetry.nearestMunicipality].name} · {biome.difficultyLabel}
            </span>
            {telemetry.inForestZone && <span className="text-[#78e6a8] font-semibold">Mata Explorável</span>}
            {telemetry.inFloodedWater && <span className="text-[#5cd6f5] font-semibold">Várzea Alagada</span>}
            <span className="text-[#8fb8ab]">
              {telemetry.targetDistanceM}m · {telemetry.playerMode === 'boat' ? `${telemetry.speedKnots} nós` : 'A pé'}
            </span>
          </div>
          <div className="mt-1.5 text-[11px] font-mono tabular-nums text-[#c9d8d1]">
            {getRankTitle(respect)} · {sealsDone}/4 Selos · Carga {cargoKg.toLocaleString('pt-BR')}/
            {maxCargoKg.toLocaleString('pt-BR')} kg · Tanque {fuelPct}%
          </div>

          <div className="mt-2 space-y-1">
            {[
              { label: 'VIDA', pct: playerHealthPct, bar: playerHealthPct > 50 ? 'bg-[#48c774]' : playerHealthPct > 25 ? 'bg-[#e5a93c]' : 'bg-[#e04a3a]' },
              { label: 'FOME', pct: playerHungerPct, bar: playerHungerPct > 30 ? 'bg-[#e89d3c]' : 'bg-[#e04a3a]' },
              { label: 'ENERGIA', pct: playerEnergyPct, bar: 'bg-[#38d9c8]' },
            ].map((v) => (
              <div key={v.label} className="flex items-center gap-1.5">
                <span className="text-[9px] font-mono text-[#c5e0d4] w-14">{v.label}</span>
                <div className="flex-1 h-2 rounded-sm bg-[#1a332b] overflow-hidden">
                  <div className={`h-full ${v.bar}`} style={{ width: `${v.pct}%` }} />
                </div>
                <span className="text-[9px] font-mono tabular-nums text-[#f6efe2] w-7 text-right">{v.pct}</span>
              </div>
            ))}
          </div>

          {telemetry.playerMode === 'boat' && (
            <div className="mt-2 grid grid-cols-3 gap-1 text-[10px] font-mono tabular-nums text-center">
              <div className="bg-[#122b23] rounded px-1 py-1">
                <div className="text-[#8fb8ab]">CASCO</div>
                <div className={hpPct <= 30 ? 'text-[#ff6b5c] font-bold' : 'text-[#5ce08b] font-bold'}>{telemetry.hullHp}</div>
              </div>
              <div className="bg-[#122b23] rounded px-1 py-1">
                <div className="text-[#8fb8ab]">TURBO</div>
                <div className="text-[#e5a93c] font-bold">{telemetry.turboCharge}%</div>
              </div>
              <div className="bg-[#122b23] rounded px-1 py-1">
                <div className="text-[#8fb8ab]">SONDA</div>
                <div className="text-[#45f2e4] font-bold">{telemetry.sonarCooldownPct >= 100 ? 'OK' : `${telemetry.sonarCooldownPct}%`}</div>
              </div>
            </div>
          )}

          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            <button type="button" tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); onSetDetailsOpen(false); onOpenWorkshop(); }} className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-md bg-[#e5a93c] text-xs font-semibold text-[#142019] cursor-pointer">
              <Wrench className="w-3.5 h-3.5" /> Estaleiro
            </button>
            <button type="button" tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); onSetDetailsOpen(false); onOpenInventory(); }} className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-md bg-[#17382d] text-xs font-medium text-[#f6efe2] cursor-pointer">
              <Backpack className="w-3.5 h-3.5 text-[#5ce08b]" /> Mochila
            </button>
            <button type="button" tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); onSetDetailsOpen(false); onOpenAtlas(); }} className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-md bg-[#17382d] text-xs font-medium text-[#f6efe2] cursor-pointer">
              <BookOpen className="w-3.5 h-3.5 text-[#e5a93c]" /> Atlas {collectedPagesCount}/{totalPagesCount}
            </button>
            <button type="button" tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); onCycleTimeOfDay(); }} className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-md bg-[#142c24] text-xs text-[#e8dec9] cursor-pointer">
              <Sun className="w-3.5 h-3.5 text-[#ffcf70]" /> {TIME_LABELS[timeOfDay]}
            </button>
            <button type="button" tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); onToggleMute(); }} className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-md bg-[#142c24] text-xs text-[#e8dec9] cursor-pointer">
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />} {muted ? 'Sem som' : 'Som'}
            </button>
            <button type="button" tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); onSetDetailsOpen(false); onOpenPause(); }} className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-md bg-[#142c24] text-xs text-[#e8dec9] cursor-pointer">
              <Pause className="w-3.5 h-3.5" /> Pausa
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1">
            <span className="flex items-center gap-1 text-[11px] text-[#c8d8d0] mr-1">
              <Compass className="w-3.5 h-3.5 text-[#e5a93c]" /> Rotas
            </span>
            {MUNICIPALITY_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                tabIndex={-1}
                onClick={(e) => { e.currentTarget.blur(); onSelectTracked(id); }}
                className={`min-h-[44px] px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                  trackedMunicipality === id ? 'bg-[#e5a93c] text-[#142019] font-semibold' : 'bg-[#153128] text-[#d7ccb5]'
                }`}
              >
                {MUNICIPALITIES[id].name}
                {seals[id] ? ' ✓' : ''}
              </button>
            ))}
          </div>
        </div>
      )}
      </div>

      {/* ── CENTER NOTIFICATIONS: Wildlife Alert / Mission Banner / Grapple Escape ── */}
      <div
        className={`flex flex-col items-center gap-2 my-auto pointer-events-none ${
          // In landscape, stay between the joystick and the right-hand buttons.
          // 100% is the width inside the HUD padding, so side insets are already out.
          compact ? 'sm:mx-auto sm:w-full sm:max-w-[min(28rem,calc(100%-288px))]' : ''
        }`}
      >
        {/* Sucuri Grapple Interactive Escape Overlay */}
        {telemetry.grappleActive && (
          <div className="pointer-events-auto bg-[#250b0b]/96 border-2 border-[#ff5947] rounded-xl px-4 py-2.5 wide:px-6 wide:py-4 shadow-2xl max-w-md w-full text-center space-y-2.5">
            <div className="flex items-center justify-center gap-2 text-xs font-mono font-bold text-[#ff9b8e] tracking-wider">
              <AlertTriangle className="w-4 h-4 text-[#ff5947]" />
              <span>ATAQUE DE SUCURI!</span>
            </div>
            <div
              className="text-xl wide:text-2xl font-bold text-[#ffdf7a] leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Solte-se das voltas!
            </div>
            <p className="text-xs text-[#f6efe2]">
              Aperte <strong className="text-[#ffdf7a]"></strong> repetidamente ou clique no botão abaixo para escapar!
            </p>
            <div className="w-full h-3.5 rounded bg-[#4a1818] overflow-hidden border border-[#ff796b]/50">
              <div
                className="h-full bg-[#e5a93c] transition-all duration-75"
                style={{ width: `${telemetry.grappleProgress}%` }}
              />
            </div>
            <button
              type="button"
              onClick={onTapGrappleEscape}
              className="w-full py-2.5 px-4 rounded-lg bg-[#e5a93c] hover:bg-[#f2ba54] text-[#142019] font-bold text-sm tracking-wide cursor-pointer"
            >
              ESCAPAR · {telemetry.grappleProgress}%
            </button>
          </div>
        )}

        {/* Wildlife Proximity Warning Banner */}
        {!telemetry.grappleActive && telemetry.wildlifeAlert && (
          <div
            className={`flex items-center gap-3 px-4 py-2 rounded-lg border shadow-xl max-w-lg ${
              telemetry.wildlifeAlert.level === 'danger'
                ? 'bg-[#2c0d0c]/95 border-[#ff4f3d] text-[#ffe8e5]'
                : 'bg-[#261b0b]/94 border-[#e5a93c] text-[#fff2d6]'
            }`}
            role="status"
          >
            <AlertTriangle
              className={`w-5 h-5 shrink-0 ${
                telemetry.wildlifeAlert.level === 'danger' ? 'text-[#ff5747]' : 'text-[#ffcf6b]'
              }`}
            />
            <div className="text-left">
              <div className="text-xs font-bold leading-tight flex items-center gap-2">
                <span>
                  {telemetry.wildlifeAlert.label} {telemetry.wildlifeAlert.level === 'danger' ? 'atacando!' : 'por perto'}
                </span>
                <span className="font-mono tabular-nums text-[11px] opacity-85">
                  ({telemetry.wildlifeAlert.distanceM}m)
                </span>
              </div>
              <div className="text-[11px] opacity-90 leading-snug">
                {telemetry.wildlifeAlert.tip}
              </div>
            </div>
          </div>
        )}

        {/* Transient GTA Mission Banner */}
        {!telemetry.grappleActive && missionBanner && (
          <div className="text-center bg-[#0b1c17]/95 border-y-2 border-[#e5a93c] px-8 py-3.5 rounded-lg shadow-2xl max-w-lg">
            <div className="text-[11px] font-mono tracking-widest text-[#45f2e4] font-semibold">
              {missionBanner.kind === 'passed'
                ? 'MISSÃO CUMPRIDA'
                : missionBanner.kind === 'alert'
                  ? 'ALERTA NA SELVA'
                  : 'NOVA FASE INICIADA'}
            </div>
            <div
              className="text-2xl wide:text-3xl font-bold text-[#ffdf7a] leading-tight mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {missionBanner.title}
            </div>
            <div className="text-xs wide:text-sm text-[#f6efe2] mt-1">{missionBanner.subtitle}</div>
            {(missionBanner.rewardCoins || missionBanner.rewardRespect) && (
              <div className="flex items-center justify-center gap-4 text-xs font-mono tabular-nums font-bold mt-2">
                {missionBanner.rewardCoins ? (
                  <span className="text-[#5ce08b]">+R$ {missionBanner.rewardCoins}</span>
                ) : null}
                {missionBanner.rewardRespect ? (
                  <span className="text-[#e5a93c]">+{missionBanner.rewardRespect} Respeito</span>
                ) : null}
              </div>
            )}
          </div>
        )}

        {!telemetry.grappleActive && !missionBanner && toastMessage && (
          <div className="bg-[#102921]/95 border border-[#e5a93c]/65 text-[#f6efe2] text-xs wide:text-sm font-medium px-4 py-2 rounded-lg shadow-lg">
            {toastMessage}
          </div>
        )}
      </div>

      {/* ── BOTTOM ROW: GTA Radar + Vitals (Left) + Actions & Collapsible Dock (Center) ── */}
      <div className="flex items-end justify-between gap-2 wide:gap-4 max-w-full">
        {/* Bottom-Left: Live Radar Minimap + Character Vitals (Vida, Fome, Energia) + Boat Strip */}
        <div className="flex flex-col gap-1.5 bg-[#0b1c17]/94 border border-[#f6efe2]/18 rounded-lg p-1 wide:p-2 shadow-xl w-[74px] wide:w-[186px] shrink-0">
          <div className="relative w-full h-[66px] wide:h-[132px] rounded-md overflow-hidden border border-[#26c6b8]/30 bg-[#0d2729]">
            <svg width="168" height="132" viewBox="0 0 160 160" className="w-full h-full">
              {/* Dual river background */}
              <rect x="0" y="0" width="160" height="160" fill="#0d2a2d" />
              <path
                d="M 0 108 Q 52 94 92 115 L 160 112 L 160 160 L 0 160 Z"
                fill="#5b4223"
                fillOpacity="0.6"
              />
              <path d="M 96 0 L 160 0 L 160 160 L 96 160 Z" fill="#164b4f" fillOpacity="0.45" />

              {/* Grid crosshair */}
              <line x1="80" y1="0" x2="80" y2="160" stroke="#ffffff" strokeOpacity="0.06" />
              <line x1="0" y1="80" x2="160" y2="80" stroke="#ffffff" strokeOpacity="0.06" />

              {/* 4 Amazonas Islands + Explorable Forest Hinterland Lobes */}
              {MUNICIPALITY_ORDER.map((id) => {
                const m = MUNICIPALITIES[id];
                const b = MUNICIPALITY_BIOMES[id];
                const portPt = worldToRadar(m.islandCenter[0], m.islandCenter[1]);
                const fc = WORLD_FOREST_CENTERS[id];
                const forestPt = worldToRadar(fc[0], fc[1]);
                const portR = (m.islandRadius / RADAR_WORLD_EXTENT) * 70;
                const forestR = (b.forestRadius / RADAR_WORLD_EXTENT) * 70;
                return (
                  <g key={id}>
                    <circle
                      cx={forestPt.rx}
                      cy={forestPt.ry}
                      r={forestR}
                      fill="#1d4d31"
                      stroke="#397d4f"
                      strokeWidth="0.9"
                    />
                    <circle
                      cx={portPt.rx}
                      cy={portPt.ry}
                      r={portR}
                      fill={seals[id] ? '#397d4f' : '#2d5c3f'}
                      stroke={m.accentHex}
                      strokeWidth="1.3"
                    />
                    <text
                      x={portPt.rx}
                      y={portPt.ry + portR + 7.5}
                      textAnchor="middle"
                      fontSize="6.6"
                      fill="#dcebe5"
                      fontFamily="monospace"
                    >
                      {id === 'novo_airao' ? 'N. Airão' : id === 'careiro' ? 'Careiro' : m.name}
                    </text>
                  </g>
                );
              })}

              {/* GPS dashed route line to current objective */}
              {objRadar && (
                <line
                  x1={playerRadar.rx}
                  y1={playerRadar.ry}
                  x2={objRadar.rx}
                  y2={objRadar.ry}
                  stroke="#ffdf7a"
                  strokeWidth="1.4"
                  strokeDasharray="3 3"
                  strokeOpacity="0.85"
                />
              )}

              {/* Live Blips: Checkpoints, Enemies, Bosses, Crates, Chests, Wildlife */}
              {telemetry.radarBlips.map((b) => {
                const p = worldToRadar(b.x, b.z);
                if (b.kind === 'enemy' || b.kind === 'boss') {
                  return (
                    <circle
                      key={b.id}
                      cx={p.rx}
                      cy={p.ry}
                      r={b.kind === 'boss' ? 4.6 : 3.2}
                      fill="#ff4233"
                      stroke="#ffd27d"
                      strokeWidth="1"
                    />
                  );
                }
                if (b.kind === 'wildlife') {
                  return (
                    <circle
                      key={b.id}
                      cx={p.rx}
                      cy={p.ry}
                      r="2.4"
                      fill="#ff7838"
                      stroke="#fff0c2"
                      strokeWidth="0.7"
                    />
                  );
                }
                if (b.kind === 'chest') {
                  return (
                    <rect
                      key={b.id}
                      x={p.rx - 2.1}
                      y={p.ry - 2.1}
                      width="4.2"
                      height="4.2"
                      transform={`rotate(45 ${p.rx} ${p.ry})`}
                      fill="#ffdf7a"
                      stroke="#142019"
                      strokeWidth="0.7"
                    />
                  );
                }
                if (b.kind === 'checkpoint' || b.kind === 'objective') {
                  return (
                    <circle
                      key={b.id}
                      cx={p.rx}
                      cy={p.ry}
                      r="4"
                      fill="#ffdf7a"
                      stroke="#0b1c17"
                      strokeWidth="1.2"
                    />
                  );
                }
                if (b.kind === 'market') {
                  return (
                    <rect
                      key={b.id}
                      x={p.rx - 2.6}
                      y={p.ry - 2.6}
                      width="5.2"
                      height="5.2"
                      rx="0.9"
                      fill="#5ce08b"
                      stroke="#ffdf7a"
                      strokeWidth="0.9"
                    />
                  );
                }
                if (b.kind === 'fishing') {
                  return (
                    <circle
                      key={b.id}
                      cx={p.rx}
                      cy={p.ry}
                      r="2.8"
                      fill="#45f2e4"
                      stroke="#0b1c17"
                      strokeWidth="0.8"
                    />
                  );
                }
                return (
                  <rect
                    key={b.id}
                    x={p.rx - 2}
                    y={p.ry - 2}
                    width="4"
                    height="4"
                    fill="#45f2e4"
                  />
                );
              })}

              {/* Player Heading Arrow */}
              <g transform={`translate(${playerRadar.rx}, ${playerRadar.ry}) rotate(${headingDeg})`}>
                <path
                  d="M 0 -5.5 L 4.2 4.5 L 0 2.2 L -4.2 4.5 Z"
                  fill="#ffffff"
                  stroke="#0b1c17"
                  strokeWidth="1"
                />
              </g>
            </svg>
            <div className="absolute top-1 left-1.5 text-[9px] font-mono text-[#e5a93c] font-bold">
              N
            </div>
            {(telemetry.isPoisoned || playerHungerPct === 0) && (
              <div
                className={`absolute top-1 right-1 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold ${
                  telemetry.isPoisoned
                    ? 'bg-[#195224] text-[#7dff92] border border-[#5be072]'
                    : 'bg-[#5c1c16] text-[#ffb2a8] border border-[#e04a3a]'
                }`}
              >
                {telemetry.isPoisoned ? 'VENENO' : 'FOME!'}
              </div>
            )}
          </div>

          {/* Character Survival Status Bars: VIDA, FOME, ENERGIA (no celular, nos Detalhes) */}
          <div className="hidden wide:block space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono text-[#c5e0d4] w-11">VIDA</span>
              <div className="flex-1 h-2 rounded-sm bg-[#1a332b] overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    telemetry.isPoisoned
                      ? 'bg-[#63d471]'
                      : playerHealthPct > 50
                        ? 'bg-[#48c774]'
                        : playerHealthPct > 25
                          ? 'bg-[#e5a93c]'
                          : 'bg-[#e04a3a]'
                  }`}
                  style={{ width: `${playerHealthPct}%` }}
                />
              </div>
              <span className="text-[9px] font-mono tabular-nums text-[#f6efe2] w-7 text-right">
                {playerHealthPct}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono text-[#c5e0d4] w-11">FOME</span>
              <div className="flex-1 h-2 rounded-sm bg-[#1a332b] overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    playerHungerPct > 30 ? 'bg-[#e89d3c]' : 'bg-[#e04a3a]'
                  }`}
                  style={{ width: `${playerHungerPct}%` }}
                />
              </div>
              <span className="text-[9px] font-mono tabular-nums text-[#f6efe2] w-7 text-right">
                {playerHungerPct}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono text-[#c5e0d4] w-11">ENERGIA</span>
              <div className="flex-1 h-2 rounded-sm bg-[#1a332b] overflow-hidden">
                <div
                  className="h-full bg-[#38d9c8] transition-all duration-100"
                  style={{ width: `${playerEnergyPct}%` }}
                />
              </div>
              <span className="text-[9px] font-mono tabular-nums text-[#f6efe2] w-7 text-right">
                {playerEnergyPct}
              </span>
            </div>
          </div>

          {/* Compact Boat Telemetry Strip (when piloting boat) */}
          {telemetry.playerMode === 'boat' && (
            <div className="hidden wide:grid pt-1 border-t border-[#f6efe2]/12 grid-cols-3 gap-1 text-[9px] font-mono tabular-nums text-center">
              <div className="bg-[#122b23] rounded px-1 py-0.5">
                <div className="text-[#8fb8ab]">CASCO</div>
                <div className={hpPct <= 30 ? 'text-[#ff6b5c] font-bold' : 'text-[#5ce08b] font-bold'}>
                  {telemetry.hullHp}
                </div>
              </div>
              <div className="bg-[#122b23] rounded px-1 py-0.5">
                <div className="text-[#8fb8ab]">TURBO</div>
                <div className="text-[#e5a93c] font-bold">{telemetry.turboCharge}%</div>
              </div>
              <div className="bg-[#122b23] rounded px-1 py-0.5">
                <div className="text-[#8fb8ab]">SONDA</div>
                <div className="text-[#45f2e4] font-bold">
                  {telemetry.sonarCooldownPct >= 100 ? 'OK' : `${telemetry.sonarCooldownPct}%`}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom-Center: Contextual Interact + Survival/Boat Quick Actions + Collapsible Dock */}
        <div className="flex-1 flex flex-col items-center gap-2 min-w-0">
          {/* Resting life/hull cue: always on screen while the full bars are in Detalhes */}
          <div className="wide:hidden flex items-center gap-2 h-4 w-full max-w-[180px] px-1.5 rounded bg-[#0b1c17]/92">
            {vitalCues.map((v) => (
              <div
                key={v.label}
                role="meter"
                aria-label={v.label}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={v.pct}
                className={`flex flex-1 items-center gap-1 min-w-0 text-[9px] leading-none font-mono tabular-nums ${
                  v.pct <= 30 ? 'text-[#ff8f82] font-bold' : 'text-[#c5e0d4]'
                }`}
              >
                <span>{v.label}</span>
                <div className="flex-1 min-w-0 h-1.5 rounded-sm bg-[#1a332b] overflow-hidden">
                  <div
                    className={`h-full ${v.pct <= 30 ? 'bg-[#e04a3a]' : 'bg-[#48c774]'}`}
                    style={{ width: `${v.pct}%` }}
                  />
                </div>
                <span>{v.pct}</span>
              </div>
            ))}
          </div>

          {/* One row in compact: a second row would reach the TURBO/CORRER button */}
          <div className={`flex items-center justify-center max-w-full ${compact ? 'gap-1' : 'flex-wrap gap-2'}`}>
            {!compact && telemetry.interactable && !telemetry.grappleActive && (
              <button
                type="button"
                onClick={onInteractClick}
                className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-lg bg-[#f6efe2] text-[#1c1610] border border-[#e5a93c] shadow-lg hover:bg-[#fffaf0] transition-colors cursor-pointer"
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

            {/* Quick Survival Action Buttons (Foot Mode or Urgent Poison/Hunger) */}
            {(telemetry.playerMode === 'foot' || telemetry.isPoisoned || playerHungerPct < 35) && (
              <div className={`pointer-events-auto flex justify-center items-center max-w-full ${compact ? 'gap-1 min-w-0' : 'flex-wrap gap-1.5'}`}>
                {telemetry.playerMode === 'foot' && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleFlashlight();
                    }}
                    className={`min-h-[44px] min-w-[44px] flex items-center gap-1 px-2 wide:gap-1.5 wide:px-3 py-2 rounded-lg border text-[11px] wide:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      telemetry.flashlightOn
                        ? 'bg-[#e5a93c] border-[#fff0b3] text-[#142019]'
                        : 'bg-[#0f261f]/95 border-[#f6efe2]/20 text-[#e8dec9] hover:bg-[#193b30]'
                    }`}
                    title="Ligar/Desligar Lanterna — espanta jacarés na mata"
                  >
                    <Flashlight className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Lanterna</span>
                  </button>
                )}

                <button
                  type="button"
                  tabIndex={-1}
                  disabled={foodCount <= 0}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseFood();
                  }}
                  className={`min-h-[44px] min-w-[44px] flex items-center gap-1 px-2 wide:gap-1.5 wide:px-3 py-2 rounded-lg border text-[11px] wide:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 ${
                    playerHungerPct < 45 && foodCount > 0
                      ? 'bg-[#5c3610]/95 border-[#f0a83e] text-[#ffdf9e]'
                      : 'bg-[#0f261f]/95 border-[#f6efe2]/20 text-[#e8dec9] hover:bg-[#193b30]'
                  }`}
                  title="Comer Açaí e Frutas [1] — recupera Fome e Vida"
                >
                  <Apple className="w-3.5 h-3.5 text-[#f0a83e] shrink-0" />
                  <span className="truncate">Frutas ({foodCount})</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  disabled={antidoteCount <= 0}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseAntidote();
                  }}
                  className={`min-h-[44px] min-w-[44px] flex items-center gap-1 px-2 wide:gap-1.5 wide:px-3 py-2 rounded-lg border text-[11px] wide:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 ${
                    telemetry.isPoisoned && antidoteCount > 0
                      ? 'bg-[#195427] border-[#7dff92] text-[#d6ffdd]'
                      : 'bg-[#0f261f]/95 border-[#f6efe2]/20 text-[#e8dec9] hover:bg-[#193b30]'
                  }`}
                  title="Kit de socorro — estabiliza e procure ajuda; soro é no hospital"
                >
                  <FlaskConical className="w-3.5 h-3.5 text-[#6be88b] shrink-0" />
                  <span className="truncate">{compact ? 'Kit' : 'Kit de socorro'} ({antidoteCount})</span>
                </button>
              </div>
            )}

            {telemetry.playerMode === 'boat' && (
              <button
                type="button"
                tabIndex={-1}
                disabled={telemetry.sonarCooldownPct < 100}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSonicPulseClick();
                }}
                className="pointer-events-auto min-h-[44px] flex items-center gap-1.5 wide:gap-2 px-2.5 py-1.5 wide:px-3.5 wide:py-2 rounded-lg bg-[#143329]/95 border border-[#26c6b8]/70 text-[#f6efe2] text-[11px] wide:text-xs font-semibold hover:bg-[#1c4a3c] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Radio className="w-4 h-4 text-[#45f2e4]" />
                <span className="wide:hidden">Pulso</span><span className="hidden wide:inline">Pulso Sônico</span>
              </button>
            )}
          </div>

          {/* Collapsible Unified Bottom Control Dock */}
          <div className="pointer-events-auto hidden wide:flex flex-col items-center max-w-[min(800px,92vw)]">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleDock();
              }}
              className="flex items-center gap-1.5 px-3 py-0.5 rounded-t-md bg-[#0b1c17]/90 border border-b-0 border-[#f6efe2]/15 text-[11px] text-[#c8d8d0] hover:text-[#f6efe2] cursor-pointer whitespace-nowrap"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Mostrar Rotas</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Ocultar Rotas</span>
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="w-full bg-[#0b1c17]/92 border border-[#f6efe2]/15 rounded-lg px-3.5 py-2 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs">
                  <span>
                    <span className="text-[#9cb8ae] mr-1">Carga</span>
                    <span className="font-mono tabular-nums font-semibold text-[#f6efe2]">
                      {cargoKg.toLocaleString('pt-BR')}/{maxCargoKg.toLocaleString('pt-BR')} kg
                    </span>
                  </span>
                  <span className="text-[#f6efe2]/20" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    <span className="text-[#9cb8ae] mr-1">Tanque</span>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        fuelPct < 25 ? 'text-[#f08b5c]' : 'text-[#26c6b8]'
                      }`}
                    >
                      {fuelPct}%
                    </span>
                  </span>
                  <span className="hidden lg:inline text-[#f6efe2]/20" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden lg:inline text-[11px] font-mono text-[#9cb8ae]">
                    {telemetry.playerMode === 'boat'
                      ? 'SHIFT Turbo · F Pulso · I Mochila · Arrastar Câmera'
                      : 'SHIFT Correr · L Lanterna · I Mochila · 1 Frutas · 2 Kit de socorro'}
                  </span>
                </div>

                <div className="flex items-center gap-1 max-w-full overflow-x-auto">
                  <Compass className="w-3.5 h-3.5 text-[#e5a93c] shrink-0 mr-1" />
                  {MUNICIPALITY_ORDER.map((id) => {
                    const m = MUNICIPALITIES[id];
                    const active = trackedMunicipality === id;
                    const done = seals[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onSelectTracked(id);
                        }}
                        className={`min-h-[44px] px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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

        {/* Right spacer on desktop so bottom-center dock stays optically centered */}
        <div className="hidden wide:xl:block w-[186px] shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
}


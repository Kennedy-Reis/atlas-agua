import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Pause,
  Radio,
  Sun,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { MUNICIPALITIES, MUNICIPALITY_ORDER } from '../data/worldData';
import { getRankTitle, MISSION_PHASES } from '../game/missionLogic';
import type {
  GuardianSealId,
  LiveTelemetry,
  MissionBannerEvent,
  MissionPhaseId,
  MunicipalityId,
  TimeOfDayPreset,
} from '../types/game';

interface GameHUDProps {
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
  timeOfDay: TimeOfDayPreset;
  trackedMunicipality: MunicipalityId;
  dockCollapsed: boolean;
  muted: boolean;
  toastMessage: string | null;
  missionBanner: MissionBannerEvent | null;
  onToggleDock: () => void;
  onToggleMute: () => void;
  onCycleTimeOfDay: () => void;
  onOpenAtlas: () => void;
  onOpenWorkshop: () => void;
  onOpenPause: () => void;
  onInteractClick: () => void;
  onSonicPulseClick: () => void;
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

function worldToRadar(x: number, z: number): { rx: number; ry: number } {
  // World spans roughly [-140..140] -> map to [10..150] inside 160x160 SVG
  const clampedX = Math.max(-135, Math.min(135, x));
  const clampedZ = Math.max(-135, Math.min(135, z));
  return {
    rx: 80 + (clampedX / 135) * 68,
    ry: 80 + (clampedZ / 135) * 68,
  };
}

export function GameHUD({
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
  timeOfDay,
  trackedMunicipality,
  dockCollapsed,
  muted,
  toastMessage,
  missionBanner,
  onToggleDock,
  onToggleMute,
  onCycleTimeOfDay,
  onOpenAtlas,
  onOpenWorkshop,
  onOpenPause,
  onInteractClick,
  onSonicPulseClick,
  onSelectTracked,
}: GameHUDProps) {
  const phaseMeta = MISSION_PHASES[missionPhase];
  const sealsDone = Object.values(seals).filter(Boolean).length;
  const hpPct = Math.max(0, Math.min(100, Math.round((telemetry.hullHp / Math.max(1, telemetry.maxHullHp)) * 100)));
  const fuelPct = Math.max(0, Math.min(100, Math.round((fuel / Math.max(1, maxFuel)) * 100)));
  const lowHullDanger = telemetry.playerMode === 'boat' && hpPct <= 30;

  const playerRadar = worldToRadar(telemetry.playerX, telemetry.playerZ);
  const objRadar = telemetry.activeObjectivePos
    ? worldToRadar(telemetry.activeObjectivePos[0], telemetry.activeObjectivePos[1])
    : null;
  const headingDeg = (-telemetry.headingRad * 180) / Math.PI + 180;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3.5 md:p-5">
      {/* Subtle Peripheral Low-HP Danger Vignette */}
      {lowHullDanger && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px rgba(217, 56, 41, 0.55)',
          }}
        />
      )}

      {/* ── TOP PERIMETER ROW ── */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Active Mission / Phase Tracker */}
        <div className="bg-[#0b1c17]/92 border border-[#e5a93c]/35 rounded-lg px-3.5 py-2.5 max-w-md shadow-lg">
          <div className="flex items-center justify-between gap-3 text-[11px] font-mono tabular-nums">
            <span className="text-[#e5a93c] font-semibold truncate">{phaseMeta.chapterName}</span>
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
            className="text-sm sm:text-base font-bold text-[#f6efe2] leading-tight mt-0.5"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {phaseMeta.title}
          </div>
          <div className="text-xs text-[#d7e5df] leading-snug mt-0.5">
            {phaseMeta.shortObjective}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-[#8fb8ab] mt-1 flex items-center gap-2">
            <span>Distância: {telemetry.targetDistanceM} m</span>
            <span aria-hidden="true">·</span>
            <span>{telemetry.playerMode === 'boat' ? `${telemetry.speedKnots} nós` : 'A pé'}</span>
          </div>
        </div>

        {/* Top-Right: GTA Economy, Wanted/Alert Stars & Utility Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2.5 bg-[#0b1c17]/92 border border-[#f6efe2]/15 rounded-lg px-3.5 py-2 shadow-lg">
            {/* Money + Respect */}
            <div className="text-right pr-2.5 border-r border-[#f6efe2]/15">
              <div className="text-base sm:text-lg font-mono tabular-nums font-bold text-[#5ce08b] leading-none">
                R$ {coins}
              </div>
              <div className="text-[10px] font-mono tabular-nums text-[#c9d8d1] mt-0.5">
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
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#e5a93c] hover:bg-[#f0ba52] text-xs font-semibold text-[#142019] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Estaleiro e Melhorias do Barco (U)"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Estaleiro [U]</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenAtlas();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#17382d] hover:bg-[#1f493b] text-xs font-medium text-[#f6efe2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Abrir Atlas, Missões e Mapa (M)"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#e5a93c]" />
              <span className="hidden sm:inline">Atlas {collectedPagesCount}/{totalPagesCount}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleTimeOfDay();
              }}
              className="flex items-center gap-1 px-2 py-1.5 rounded-md bg-[#142c24] hover:bg-[#1c3d32] text-[#e8dec9] text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
              className="p-1.5 rounded-md bg-[#142c24] hover:bg-[#1c3d32] text-[#e8dec9] transition-colors cursor-pointer"
              title={muted ? 'Ativar áudio' : 'Silenciar áudio'}
              aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenPause();
              }}
              className="p-1.5 rounded-md bg-[#142c24] hover:bg-[#1c3d32] text-[#e8dec9] transition-colors cursor-pointer"
              title="Pausa (Esc)"
              aria-label="Pausa"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* GTA-Style Wanted / River Alert Stars (only lit when danger/chase active) */}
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

      {/* ── TRANSIENT GTA MISSION PASSED / STARTED BANNER ── */}
      {missionBanner && (
        <div className="mx-auto mt-3 text-center bg-[#0b1c17]/95 border-y-2 border-[#e5a93c] px-8 py-3.5 rounded-lg shadow-2xl max-w-lg">
          <div className="text-[11px] font-mono tracking-widest text-[#45f2e4] font-semibold">
            {missionBanner.kind === 'passed'
              ? 'MISSÃO CUMPRIDA'
              : missionBanner.kind === 'alert'
                ? 'ALERTA FLUVIAL'
                : 'NOVA FASE INICIADA'}
          </div>
          <div
            className="text-2xl sm:text-3xl font-bold text-[#ffdf7a] leading-tight mt-0.5"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {missionBanner.title}
          </div>
          <div className="text-xs sm:text-sm text-[#f6efe2] mt-1">{missionBanner.subtitle}</div>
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

      {!missionBanner && toastMessage && (
        <div className="mx-auto mt-2 bg-[#102921]/95 border border-[#e5a93c]/65 text-[#f6efe2] text-xs sm:text-sm font-medium px-4 py-2 rounded-lg shadow-lg">
          {toastMessage}
        </div>
      )}

      {/* ── BOTTOM ROW: GTA Radar Minimap (Left) + Prompt & Collapsible Dock (Center) ── */}
      <div className="flex items-end justify-between gap-4 mt-auto">
        {/* Bottom-Left: GTA-Style Live Radar Minimap + Vitals Bars */}
        <div className="hidden sm:flex flex-col gap-1.5 bg-[#0b1c17]/92 border border-[#f6efe2]/18 rounded-lg p-2 shadow-xl w-[174px] shrink-0">
          <div className="relative w-[156px] h-[132px] rounded-md overflow-hidden border border-[#26c6b8]/30 bg-[#0d2729]">
            <svg width="156" height="132" viewBox="0 0 160 160" className="w-full h-full">
              {/* Dual river background (Rio Negro vs Solimões vs Amazonas) */}
              <rect x="0" y="0" width="160" height="160" fill="#0d2a2d" />
              <path d="M 0 108 Q 52 94 92 115 L 160 112 L 160 160 L 0 160 Z" fill="#5b4223" fillOpacity="0.6" />
              <path d="M 96 0 L 160 0 L 160 160 L 96 160 Z" fill="#164b4f" fillOpacity="0.45" />

              {/* Grid crosshair */}
              <line x1="80" y1="0" x2="80" y2="160" stroke="#ffffff" strokeOpacity="0.06" />
              <line x1="0" y1="80" x2="160" y2="80" stroke="#ffffff" strokeOpacity="0.06" />

              {/* 4 Amazonas Islands */}
              {MUNICIPALITY_ORDER.map((id) => {
                const m = MUNICIPALITIES[id];
                const pt = worldToRadar(m.islandCenter[0], m.islandCenter[1]);
                const r = (m.islandRadius / 135) * 68;
                return (
                  <g key={id}>
                    <circle
                      cx={pt.rx}
                      cy={pt.ry}
                      r={r}
                      fill={seals[id] ? '#397d4f' : '#2d5c3f'}
                      stroke={m.accentHex}
                      strokeWidth="1.4"
                    />
                    <text
                      x={pt.rx}
                      y={pt.ry + r + 8}
                      textAnchor="middle"
                      fontSize="7"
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
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                  strokeOpacity="0.85"
                />
              )}

              {/* Live Blips: Checkpoints, Enemies, Bosses, Crates */}
              {telemetry.radarBlips.map((b) => {
                const p = worldToRadar(b.x, b.z);
                if (b.kind === 'enemy' || b.kind === 'boss') {
                  return (
                    <circle
                      key={b.id}
                      cx={p.rx}
                      cy={p.ry}
                      r={b.kind === 'boss' ? 4.8 : 3.4}
                      fill="#ff4233"
                      stroke="#ffd27d"
                      strokeWidth="1"
                    />
                  );
                }
                if (b.kind === 'checkpoint' || b.kind === 'objective') {
                  return (
                    <circle
                      key={b.id}
                      cx={p.rx}
                      cy={p.ry}
                      r="4.2"
                      fill="#ffdf7a"
                      stroke="#0b1c17"
                      strokeWidth="1.2"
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
                <path d="M 0 -6 L 4.5 5 L 0 2.5 L -4.5 5 Z" fill="#ffffff" stroke="#0b1c17" strokeWidth="1" />
              </g>
            </svg>
            <div className="absolute top-1 left-1.5 text-[9px] font-mono text-[#e5a93c] font-bold">
              N
            </div>
          </div>

          {/* GTA-Style Bottom-Left Vitals Bars (HP, Turbo, Sonar) */}
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono text-[#9ec4b6] w-10">CASCO</span>
              <div className="flex-1 h-2 rounded-sm bg-[#1a332b] overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    hpPct > 50 ? 'bg-[#48c774]' : hpPct > 25 ? 'bg-[#e5a93c]' : 'bg-[#e04a3a]'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <span className="text-[9px] font-mono tabular-nums text-[#f6efe2] w-7 text-right">
                {telemetry.hullHp}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono text-[#9ec4b6] w-10">TURBO</span>
              <div className="flex-1 h-2 rounded-sm bg-[#1a332b] overflow-hidden">
                <div
                  className="h-full bg-[#e5a93c] transition-all duration-100"
                  style={{ width: `${telemetry.turboCharge}%` }}
                />
              </div>
              <span className="text-[9px] font-mono tabular-nums text-[#f6efe2] w-7 text-right">
                {telemetry.turboCharge}%
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono text-[#9ec4b6] w-10">SONDA</span>
              <div className="flex-1 h-2 rounded-sm bg-[#1a332b] overflow-hidden">
                <div
                  className="h-full bg-[#26c6b8] transition-all duration-100"
                  style={{ width: `${telemetry.sonarCooldownPct}%` }}
                />
              </div>
              <span className="text-[9px] font-mono tabular-nums text-[#f6efe2] w-7 text-right">
                {telemetry.sonarCooldownPct >= 100 ? 'OK' : `${telemetry.sonarCooldownPct}%`}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom-Center: Contextual Interact + Boat Combat Action + Collapsible Dock */}
        <div className="flex-1 flex flex-col items-center gap-2 min-w-0">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {telemetry.interactable && (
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

            {telemetry.playerMode === 'boat' && (
              <button
                type="button"
                tabIndex={-1}
                disabled={telemetry.sonarCooldownPct < 100}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSonicPulseClick();
                }}
                className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#143329]/95 border border-[#26c6b8]/70 text-[#f6efe2] text-xs font-semibold hover:bg-[#1c4a3c] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Radio className="w-4 h-4 text-[#45f2e4]" />
                <span>Pulso Sônico [F]</span>
              </button>
            )}
          </div>

          {/* Collapsible Unified Bottom Control Dock */}
          <div className="pointer-events-auto flex flex-col items-center max-w-[min(780px,92vw)]">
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
                  <span>Mostrar Rotas [H]</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Ocultar Rotas [H]</span>
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="w-full bg-[#0b1c17]/92 border border-[#f6efe2]/15 rounded-lg px-3.5 py-2 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs">
                  <span>
                    <span className="text-[#9cb8ae] mr-1">Carga</span>
                    <span className="font-mono tabular-nums font-semibold text-[#f6efe2]">
                      {cargoKg}/{maxCargoKg}kg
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
                    SHIFT Turbo · F Pulso · Arrastar Câmera
                  </span>
                </div>

                <div className="flex items-center gap-1">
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
                        className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
        <div className="hidden xl:block w-[174px] shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
}

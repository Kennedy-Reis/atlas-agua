import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ATLAS_PAGES,
  MUNICIPALITIES,
  MUNICIPALITY_ORDER,
  WORLD_FOREST_CENTERS,
  WORLD_RIVER_POIS,
} from '../data/worldData';
import { MISSION_PHASES, PHASE_SEQUENCE } from '../game/missionLogic';
import { getDifficultyBadgeColors, MUNICIPALITY_BIOMES } from '../game/survivalLogic';
import type { GuardianSealId, LiveTelemetry, MissionPhaseId, MunicipalityId } from '../types/game';
import { FeedbackNote } from './DialogParts';
import { ModalShell } from './ModalShell';

type AtlasTab = 'missions' | 'map' | 'pages';

interface AtlasModalProps {
  initialTab?: AtlasTab;
  initialPageId?: string;
  missionPhase: MissionPhaseId;
  completedPhases: MissionPhaseId[];
  collectedPageIds: string[];
  seals: Record<GuardianSealId, boolean>;
  trackedMunicipality: MunicipalityId;
  telemetry: LiveTelemetry;
  /** Result of the last action: the HUD toast is covered by the dialog. */
  notice: string | null;
  onTrackMunicipality: (id: MunicipalityId) => void;
  onSelectReplayPhase: (phase: MissionPhaseId) => void;
  onClose: () => void;
}

function worldToMapSvg(x: number, z: number): { cx: number; cy: number } {
  // Expanded world: x roughly [-250..260], z roughly [-240..190] -> SVG 520x320
  const cx = 260 + x * 0.9;
  const cy = 158 + (z + 20) * 0.62;
  return { cx: Math.max(36, Math.min(484, cx)), cy: Math.max(28, Math.min(292, cy)) };
}

export function AtlasModal({
  initialTab = 'missions',
  initialPageId,
  missionPhase,
  completedPhases,
  collectedPageIds,
  seals,
  trackedMunicipality,
  telemetry,
  notice,
  onTrackMunicipality,
  onSelectReplayPhase,
  onClose,
}: AtlasModalProps) {
  const [tab, setTab] = useState<AtlasTab>(initialTab);
  const [selectedPageId, setSelectedPageId] = useState<string>(
    initialPageId || collectedPageIds[0] || ATLAS_PAGES[0].id,
  );
  // Narrow screens show the index or the page, so a tap never opens text out of sight.
  const [readingPage, setReadingPage] = useState(Boolean(initialPageId));
  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (readingPage) pageRef.current?.scrollIntoView({ block: 'start' });
  }, [readingPage, selectedPageId]);

  const selectedPage = ATLAS_PAGES.find((p) => p.id === selectedPageId) ?? ATLAS_PAGES[0];
  const isSelectedUnlocked = collectedPageIds.includes(selectedPage.id);
  const playerSvg = worldToMapSvg(telemetry.playerX, telemetry.playerZ);
  const currentPhaseIdx = PHASE_SEQUENCE.indexOf(missionPhase);
  const tabs: Array<{ id: AtlasTab; label: ReactNode }> = [
    {
      id: 'missions',
      label: (
        <>
          Fases<span className="hidden wide:inline"> &amp; Missões</span>
        </>
      ),
    },
    { id: 'map', label: 'Carta Fluvial' },
    { id: 'pages', label: `Folclore (${collectedPageIds.length}/${ATLAS_PAGES.length})` },
  ];

  return (
    <ModalShell
      title="O Atlas das Águas"
      eyebrow="Campanha Fluvial &amp; Caderno do Professor Samuel Benchimol"
      onClose={onClose}
      closeOnBackdrop
      bodyKey={tab}
      panelClassName="max-w-5xl border border-[#c9b796]"
      backdropClassName="bg-[#071410]/70"
      toolbar={
        <div className="px-2 py-1 wide:px-6 wide:py-3">
          <div className="flex items-center rounded-lg bg-[#e2d5bc] wide:w-fit wide:p-1">
            {tabs.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className={`min-h-[44px] flex-1 wide:flex-none px-2 wide:px-3.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === id ? 'bg-[#143329] text-[#f6efe2]' : 'text-[#4e4030] hover:text-[#1d1710]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {tab === 'pages' && readingPage && (
            <button
              type="button"
              onClick={() => setReadingPage(false)}
              className="md:hidden min-h-[44px] px-2 text-sm font-semibold text-[#1f6a52] hover:underline cursor-pointer"
            >
              ← Todas as páginas
            </button>
          )}
        </div>
      }
      feedback={notice && <FeedbackNote tone="hint">{notice}</FeedbackNote>}
    >
          {tab === 'missions' ? (
            <div className="space-y-3">
              <div className="text-xs text-[#5d4e3b]">
                Avance pelas 5 fases de ação fluvial, perseguições e desafios matemáticos. Você pode repetir fases já desbloqueadas para acumular mais R$ para o Estaleiro.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {PHASE_SEQUENCE.filter((id) => id !== 'livre').map((id, idx) => {
                  const meta = MISSION_PHASES[id];
                  const isActive = missionPhase === id;
                  const isDone = completedPhases.includes(id) || idx < currentPhaseIdx;
                  const unlocked = isActive || isDone;
                  return (
                    <div
                      key={id}
                      className={`p-3 wide:p-4 rounded-lg border flex flex-col justify-between gap-2 ${
                        isActive
                          ? 'bg-[#143329] text-[#f6efe2] border-[#e5a93c]'
                          : unlocked
                            ? 'bg-[#fbf7ee] text-[#241d15] border-[#241d15]/15'
                            : 'bg-[#ebe2d1]/70 text-[#7d6e5a] border-[#241d15]/10 opacity-75'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className={isActive ? 'text-[#e5a93c]' : 'text-[#7b5d33]'}>
                            {meta.chapterName}
                          </span>
                          <span
                            className={
                              isDone
                                ? 'text-[#26c6b8] font-semibold'
                                : isActive
                                  ? 'text-[#ffdf7a] font-semibold'
                                  : ''
                            }
                          >
                            {isDone ? 'Concluída ✓' : isActive ? 'Em Andamento' : 'Bloqueada'}
                          </span>
                        </div>
                        <div className="font-bold text-sm mt-0.5">{meta.title}</div>
                        <p className={`text-xs mt-1 leading-snug ${isActive ? 'text-[#cfe0d8]' : 'text-[#5b4d3e]'}`}>
                          {meta.shortObjective}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-current/10 text-xs font-mono tabular-nums">
                        <span className={isActive ? 'text-[#5ce08b]' : 'text-[#156b46]'}>
                          Recompensa: R$ {meta.rewardCoins} · +{meta.rewardRespect} Resp.
                        </span>
                        {meta.isActionPhase && unlocked && (
                          <button
                            type="button"
                            onClick={() => onSelectReplayPhase(id)}
                            className={`min-h-[44px] shrink-0 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                              isActive
                                ? 'bg-[#e5a93c] text-[#142019]'
                                : 'bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]'
                            }`}
                          >
                            {isActive ? 'Reiniciar Fase' : 'Jogar Novamente'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : tab === 'map' ? (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-3 wide:gap-6 items-start">
              {/* Interactive Illustrated SVG River Chart of Amazonas Municipalities */}
              <div className="lg:col-span-3 rounded-xl border border-[#241d15]/15 bg-[#e6dbc4] p-2 wide:p-4 space-y-2 wide:space-y-3">
                <div className="flex items-center justify-between text-xs text-[#5d4e3b]">
                  <span className="font-semibold">Bacia Amazônica Navegável</span>
                  <span className="font-mono tabular-nums">Norte ↑ · Clique em um município para traçar rumo</span>
                </div>

                <svg viewBox="0 0 520 320" className="w-full h-auto rounded-lg bg-[#d9e5dc]">
                  {/* Rio Negro dark blue-teal channel (NW -> Center) */}
                  <path
                    d="M 62 26 Q 120 56 260 170 T 500 212"
                    fill="none"
                    stroke="#1c4445"
                    strokeWidth="36"
                    strokeLinecap="round"
                    opacity="0.82"
                  />
                  {/* Rio Solimões warm ochre channel (SW -> Encontro das Águas -> Amazonas) */}
                  <path
                    d="M 18 302 Q 89 254 235 190 T 505 212"
                    fill="none"
                    stroke="#b98b56"
                    strokeWidth="34"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                  {/* Encontro das Águas dashed highlight */}
                  <path
                    d="M 96 252 Q 190 208 292 188"
                    fill="none"
                    stroke="#f6efe2"
                    strokeWidth="2"
                    strokeDasharray="5 5"
                  />

                  {/* River labels */}
                  <text x="52" y="40" fill="#f6efe2" fontSize="9.5" fontFamily="IBM Plex Mono">
                    RIO NEGRO
                  </text>
                  <text x="120" y="300" fill="#5e4120" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono">
                    RIO SOLIMÕES
                  </text>
                  <text x="352" y="168" fill="#184749" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono">
                    RIO AMAZONAS
                  </text>

                  {/* Municipality Nodes + Forest Hinterland Lobes */}
                  {MUNICIPALITY_ORDER.map((id) => {
                    const m = MUNICIPALITIES[id];
                    const b = MUNICIPALITY_BIOMES[id];
                    const pt = worldToMapSvg(m.islandCenter[0], m.islandCenter[1]);
                    const fPt = worldToMapSvg(
                      WORLD_FOREST_CENTERS[id][0],
                      WORLD_FOREST_CENTERS[id][1],
                    );
                    const isTracked = trackedMunicipality === id;
                    const done = seals[id];
                    return (
                      <g
                        key={id}
                        onClick={() => onTrackMunicipality(id)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={fPt.cx}
                          cy={fPt.cy}
                          r={13}
                          fill="#205234"
                          fillOpacity="0.65"
                          stroke="#387d52"
                          strokeWidth="1.2"
                        />
                        <circle
                          cx={pt.cx}
                          cy={pt.cy}
                          r={isTracked ? 17 : 14}
                          fill={done ? '#1f7a58' : '#2a453b'}
                          stroke={isTracked ? '#e5a93c' : '#f6efe2'}
                          strokeWidth={isTracked ? 3.5 : 2}
                        />
                        <text
                          x={pt.cx}
                          y={pt.cy + 30}
                          textAnchor="middle"
                          fill="#1d1710"
                          stroke="#e6dbc4"
                          strokeWidth="3.5"
                          paintOrder="stroke"
                          fontSize="12"
                          fontWeight="700"
                        >
                          {m.name} {done ? '✓' : ''}
                        </text>
                        <text
                          x={pt.cx}
                          y={pt.cy + 43}
                          textAnchor="middle"
                          fill="#3f3326"
                          stroke="#e6dbc4"
                          strokeWidth="3"
                          paintOrder="stroke"
                          fontSize="9.5"
                          fontFamily="IBM Plex Mono"
                        >
                          {m.distanceFromManausKm === 0
                            ? 'Base Central'
                            : `${m.distanceFromManausKm} km de Manaus`}
                        </text>
                      </g>
                    );
                  })}

                  {/* River POIs between ports (comunidades, furos, pesqueiros) */}
                  {WORLD_RIVER_POIS.map((poi) => {
                    const pt = worldToMapSvg(poi.pos[0], poi.pos[1]);
                    return (
                      <g key={poi.id}>
                        <circle
                          cx={pt.cx}
                          cy={pt.cy}
                          r={poi.kind === 'comunidade' ? 5 : 4}
                          fill={poi.kind === 'pesca' ? '#7fd4c9' : '#e5c87a'}
                          stroke="#5c4a26"
                          strokeWidth="1"
                        />
                        <text
                          x={pt.cx}
                          y={pt.cy - 8}
                          textAnchor="middle"
                          fill="#3f3326"
                          stroke="#e6dbc4"
                          strokeWidth="2.5"
                          paintOrder="stroke"
                          fontSize="7.5"
                          fontFamily="IBM Plex Mono"
                        >
                          {poi.name.replace('Comunidade ', '').replace('Pesqueiro ', '')}
                        </text>
                      </g>
                    );
                  })}

                  {/* Live Boat / Denis Position */}
                  <g transform={`translate(${playerSvg.cx}, ${playerSvg.cy})`}>
                    <circle r="7" fill="#e5a93c" stroke="#142019" strokeWidth="2" />
                    <text y="-11" textAnchor="middle" fill="#142019" fontSize="9.5" fontWeight="700">
                      Denis
                    </text>
                  </g>
                </svg>
              </div>

              {/* Municipality Guide List */}
              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 wide:gap-3">
                {MUNICIPALITY_ORDER.map((id) => {
                  const m = MUNICIPALITIES[id];
                  const b = MUNICIPALITY_BIOMES[id];
                  const diffColors = getDifficultyBadgeColors(b.difficulty);
                  const done = seals[id];
                  const active = trackedMunicipality === id;
                  return (
                    <div
                      key={id}
                      className={`p-3.5 rounded-lg border ${
                        active
                          ? 'bg-[#143329] text-[#f6efe2] border-[#e5a93c]'
                          : 'bg-[#fbf7ee] text-[#241d15] border-[#241d15]/14'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-bold text-sm">{m.name}</div>
                        <span
                          className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border"
                          style={{
                            backgroundColor: diffColors.bg,
                            color: diffColors.text,
                            borderColor: diffColors.border,
                          }}
                        >
                          {b.difficultyLabel}
                        </span>
                      </div>
                      <div className={`text-xs mt-1 ${active ? 'text-[#cfe0d8]' : 'text-[#5b4d3e]'}`}>
                        {b.hazardSummary}
                      </div>
                      <div className="flex items-center justify-between mt-2.5">
                        <span className={`text-[11px] ${active ? 'text-[#e5a93c]' : 'text-[#7b5d33]'}`}>
                          {done ? 'Selo Conquistado ✓' : `Guardião: ${m.guardianName}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => onTrackMunicipality(id)}
                          className={`min-h-[44px] shrink-0 text-xs font-semibold px-3 rounded-lg cursor-pointer ${
                            active
                              ? 'bg-[#e5a93c] text-[#142019]'
                              : 'bg-[#e6dac3] text-[#241d15] hover:bg-[#dacab0]'
                          }`}
                        >
                          {active ? 'Rumo Ativo' : 'Traçar Rumo'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Pages Index */}
              <div
                className={`md:col-span-5 space-y-2 md:max-h-[58vh] md:overflow-y-auto journal-scroll md:pr-1 ${
                  readingPage ? 'hidden md:block' : ''
                }`}
              >
                {ATLAS_PAGES.map((p) => {
                  const unlocked = collectedPageIds.includes(p.id);
                  const active = selectedPage.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedPageId(p.id);
                        setReadingPage(true);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#143329] text-[#f6efe2] border-[#e5a93c]'
                          : 'bg-[#fbf7ee] text-[#241d15] border-[#241d15]/12 hover:border-[#241d15]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono tabular-nums opacity-75">
                          Página {String(p.number).padStart(2, '0')}
                        </span>
                        <span className={unlocked ? 'text-[#26c6b8]' : 'opacity-60'}>
                          {unlocked ? MUNICIPALITIES[p.municipality].name : 'Ainda não encontrada'}
                        </span>
                      </div>
                      <div className="font-semibold text-sm mt-0.5 truncate">
                        {unlocked ? p.title : `Página oculta em ${MUNICIPALITIES[p.municipality].name}`}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Page Detail */}
              <div
                ref={pageRef}
                className={`md:col-span-7 scroll-mt-6 p-4 wide:p-6 rounded-xl bg-[#fbf7ee] border border-[#241d15]/14 space-y-3 wide:space-y-4 ${
                  readingPage ? '' : 'hidden md:block'
                }`}
              >
                {isSelectedUnlocked ? (
                  <>
                    <div className="flex items-center justify-between text-xs text-[#7b5d33]">
                      <span>
                        {selectedPage.category} · {MUNICIPALITIES[selectedPage.municipality].name}
                      </span>
                      {selectedPage.pillarTag && (
                        <span className="font-semibold text-[#186e66]">{selectedPage.pillarTag}</span>
                      )}
                    </div>
                    <h3
                      className="text-2xl font-bold text-[#1d1710]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {selectedPage.title}
                    </h3>
                    <p className="text-sm font-medium text-[#564737]">{selectedPage.summary}</p>
                    <p className="text-sm leading-relaxed text-[#2d241b]">{selectedPage.legendText}</p>
                    <div className="p-4 rounded-lg bg-[#efe5d2] border border-[#241d15]/10 text-sm italic text-[#2f251b]">
                      {selectedPage.samuelNote}
                    </div>
                    <div className="pt-2 border-t border-[#241d15]/10 text-xs text-[#186e66]">
                      <strong>Conexão Matemática:</strong> {selectedPage.mathInsight}
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-center space-y-3">
                    <div className="text-xs font-mono text-[#7b5d33]">
                      PÁGINA {String(selectedPage.number).padStart(2, '0')} · NÃO DESCOBERTA
                    </div>
                    <h3
                      className="text-xl font-bold text-[#1d1710]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Explore {MUNICIPALITIES[selectedPage.municipality].name}
                    </h3>
                    <p className="text-sm text-[#5b4d3e] max-w-md mx-auto leading-relaxed">
                      Converse com os moradores ribeirinhos ou procure páginas douradas brilhando
                      pelas trilhas de <strong>{MUNICIPALITIES[selectedPage.municipality].name}</strong>{' '}
                      para restaurar esta folha do Atlas do Professor Samuel.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
    </ModalShell>
  );
}

import { useState } from 'react';
import {
  generateCobraGrandeQuestions,
  generateCurupiraFootprints,
  generateCurupiraRoutes,
  generateIaraCrystals,
} from '../data/mathEngine';
import { MUNICIPALITIES } from '../data/worldData';
import { formatDecimalBR } from '../data/format';
import type { AgeProfile, GuardianSealId, MunicipalityId } from '../types/game';
import { amazonAudio } from '../audio/amazonAudio';

interface GuardianPuzzleModalProps {
  municipality: Exclude<MunicipalityId, 'manaus'>;
  ageProfile: AgeProfile;
  adaptiveLevel: 1 | 2 | 3;
  seals: Record<GuardianSealId, boolean>;
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onCompleteSeal: (municipality: Exclude<MunicipalityId, 'manaus'>) => void;
  onClose: () => void;
}

const DIR_LABELS: Record<'N' | 'S' | 'L' | 'O', string> = {
  N: '↑ Norte',
  S: '↓ Sul',
  L: '→ Leste',
  O: '← Oeste',
};

export function GuardianPuzzleModal({
  municipality,
  ageProfile,
  adaptiveLevel,
  seals,
  onRecordAttempt,
  onCompleteSeal,
  onClose,
}: GuardianPuzzleModalProps) {
  const meta = MUNICIPALITIES[municipality];

  // Desafios gerados uma vez por abertura: o nível adaptativo muda a cada
  // tentativa e NÃO pode trocar a pergunta no meio da resolução.
  const [cobraQuestions] = useState(() =>
    generateCobraGrandeQuestions(ageProfile, adaptiveLevel),
  );
  const [cobraStage, setCobraStage] = useState(0);
  const [cobraSolved, setCobraSolved] = useState(false);

  // Curupira state (Stage 0 = Route planning, Stage 1 = Reversed Footprints)
  const [routeChallenge] = useState(() =>
    generateCurupiraRoutes(ageProfile, adaptiveLevel),
  );
  const [footprintChallenge] = useState(() =>
    generateCurupiraFootprints(ageProfile, adaptiveLevel),
  );
  const [curupiraStage, setCurupiraStage] = useState<0 | 1>(0);
  const [pickedPath, setPickedPath] = useState<Array<'N' | 'S' | 'L' | 'O'>>([]);

  // Iara state (Stage 0 = Harmonic Water Crystals, Stage 1 = 4 Pillars Synthesis)
  const [iaraCrystals] = useState(() => generateIaraCrystals(ageProfile, adaptiveLevel));
  const [iaraStage, setIaraStage] = useState<0 | 1>(0);
  const [crystalValues, setCrystalValues] = useState<number[]>(() =>
    iaraCrystals.map(() => 1),
  );
  const [activatedPillars, setActivatedPillars] = useState<string[]>([]);

  // Shared hint & feedback state
  const [hintTier, setHintTier] = useState<0 | 1 | 2>(0);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  const resetStageFeedback = () => {
    setHintTier(0);
    setFeedback(null);
  };

  // ── COBRA GRANDE HANDLER ─────────────────────────────────────────────
  const handleCobraAnswer = (optId: string) => {
    const q = cobraQuestions[cobraStage];
    if (cobraSolved) return;
    if (optId === q.correctOptionId) {
      amazonAudio.playCorrect();
      onRecordAttempt(true, hintTier > 0);
      // A explicação fica na tela até a criança tocar para continuar.
      setCobraSolved(true);
      setFeedback({ kind: 'success', text: q.successNote });
    } else {
      amazonAudio.playWrong();
      onRecordAttempt(false, hintTier > 0);
      setHintTier((t) => (t < 2 ? ((t + 1) as 1 | 2) : 2));
      setFeedback({
        kind: 'error',
        text: 'Quase lá! Observe os dados das boias do Professor Samuel e tente novamente.',
      });
    }
  };

  // ── CURUPIRA HANDLERS ────────────────────────────────────────────────
  const handleRoutePick = (routeId: string) => {
    if (routeId === routeChallenge.bestRouteId) {
      amazonAudio.playCorrect();
      onRecordAttempt(true, hintTier > 0);
      setFeedback({
        kind: 'success',
        text: 'Rota ótima traçada pelos canais de Anavilhanas! Agora decifre as pegadas do Curupira.',
      });
      setTimeout(() => {
        setCurupiraStage(1);
        resetStageFeedback();
      }, 750);
    } else {
      amazonAudio.playWrong();
      onRecordAttempt(false, hintTier > 0);
      setHintTier((t) => (t < 2 ? ((t + 1) as 1 | 2) : 2));
      setFeedback({
        kind: 'error',
        text: 'Esse canal consome mais tempo ou combustível. Compare novamente as três opções.',
      });
    }
  };

  const handleDirectionTap = (dir: 'N' | 'S' | 'L' | 'O') => {
    if (pickedPath.length >= footprintChallenge.correctRealSequence.length) return;
    amazonAudio.playClick();
    setFeedback(null);
    setPickedPath((prev) => [...prev, dir]);
  };

  const handleVerifyFootprints = () => {
    const target = footprintChallenge.correctRealSequence;
    const isExact =
      pickedPath.length === target.length && pickedPath.every((d, i) => d === target[i]);
    if (isExact) {
      amazonAudio.playGuardianAwaken();
      onRecordAttempt(true, hintTier > 0);
      onCompleteSeal('novo_airao');
    } else {
      amazonAudio.playWrong();
      onRecordAttempt(false, hintTier > 0);
      setHintTier((t) => (t < 2 ? ((t + 1) as 1 | 2) : 2));
      setFeedback({
        kind: 'error',
        text: 'As pegadas ainda não coincidem com o caminho invertido. Lembre-se: N↔S e L↔O!',
      });
    }
  };

  // ── IARA HANDLERS ────────────────────────────────────────────────────
  const adjustCrystal = (index: number, delta: number) => {
    const c = iaraCrystals[index];
    setCrystalValues((prev) => {
      const nextVal = Math.max(1, Math.min(c.maxLevel, prev[index] + delta));
      amazonAudio.playCrystalTone(c.frequencyHz, nextVal / c.maxLevel);
      const copy = [...prev];
      copy[index] = nextVal;
      return copy;
    });
    setFeedback(null);
  };

  const handleVerifyCrystals = () => {
    const allMatch = iaraCrystals.every((c, idx) => crystalValues[idx] === c.targetLevel);
    if (allMatch) {
      amazonAudio.playCorrect();
      onRecordAttempt(true, hintTier > 0);
      setFeedback({
        kind: 'success',
        text: 'Os três rios ressoam em acorde perfeito! Agora una os Quatro Pilares, em homenagem às ideias de Samuel Benchimol.',
      });
      setTimeout(() => {
        setIaraStage(1);
        resetStageFeedback();
      }, 850);
    } else {
      amazonAudio.playWrong();
      onRecordAttempt(false, hintTier > 0);
      setHintTier((t) => (t < 2 ? ((t + 1) as 1 | 2) : 2));
      setFeedback({
        kind: 'error',
        text: 'Algum cristal ainda está fora da proporção indicada nas anotações do Professor Samuel.',
      });
    }
  };

  const PILLARS = [
    { id: 'manaus', name: 'Economicamente Viável', origin: 'Manaus · Porto e Bioeconomia' },
    { id: 'careiro', name: 'Ecologicamente Adequado', origin: 'Careiro · Cobra Grande' },
    { id: 'novo_airao', name: 'Socialmente Justo', origin: 'Novo Airão · Curupira' },
    { id: 'parintins', name: 'Politicamente Equilibrado', origin: 'Parintins · Iara' },
  ];

  const handleTogglePillar = (id: string) => {
    amazonAudio.playCrystalTone(330 + activatedPillars.length * 65, 1);
    setActivatedPillars((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const missingPriorSeals =
    municipality === 'parintins' && (!seals.careiro || !seals.novo_airao);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-pad [--pad:1rem] bg-[#071410]/70">
      <div className="w-full max-w-3xl max-h-[min(90vh,100%)] overflow-y-auto journal-scroll bg-[#f6efe2] text-[#241d15] rounded-xl border border-[#c9b796] shadow-2xl p-6 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#241d15]/12 pb-3.5">
          <div>
            <div className="text-xs font-medium text-[#7b5d33]">
              {meta.name} · {meta.guardianName} · {meta.pillarName}
            </div>
            <h2
              className="text-2xl font-bold text-[#1d1710] mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {municipality === 'careiro' && 'Medir o rio com a Cobra Grande'}
              {municipality === 'novo_airao' && 'Trilha de Anavilhanas e o Curupira'}
              {municipality === 'parintins' && 'Iara no Rio Amazonas e o Coração da Amazônia'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-md text-xs font-medium text-[#5c4d3c] hover:bg-[#241d15]/8 cursor-pointer"
          >
            Sair
          </button>
        </div>

        {/* ── CAREIRO: COBRA GRANDE ── */}
        {municipality === 'careiro' && (() => {
          const q = cobraQuestions[cobraStage];
          return (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#6a5944]">
                <span className="font-semibold text-[#1b5e58]">{q.stageTitle}</span>
                <span className="font-mono tabular-nums">
                  Etapa {cobraStage + 1} / {cobraQuestions.length}
                </span>
              </div>

              <p className="text-sm text-[#3c3125] leading-relaxed">{q.folklorePrompt}</p>

              {/* Hydrographic Data Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {q.dataCard.map((d) => (
                  <div
                    key={d.label}
                    className="p-3 rounded-lg bg-[#ede3cf] border border-[#241d15]/10"
                  >
                    <div className="text-[11px] text-[#6b5a45]">{d.label}</div>
                    <div className="text-base font-mono tabular-nums font-bold text-[#143329] mt-0.5">
                      {d.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-base font-semibold text-[#1d1710] pt-1">{q.question}</div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {q.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleCobraAnswer(opt.id)}
                    className="min-h-[52px] p-4 rounded-lg bg-[#fbf7ee] border border-[#241d15]/16 hover:border-[#1f8a80] hover:bg-[#edf7f5] text-center font-mono tabular-nums font-semibold text-base text-[#1d1710] transition-colors cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {cobraSolved && (
                <button
                  type="button"
                  onClick={() => {
                    if (cobraStage < cobraQuestions.length - 1) {
                      setCobraStage((st) => st + 1);
                      setCobraSolved(false);
                      resetStageFeedback();
                    } else {
                      amazonAudio.playGuardianAwaken();
                      onCompleteSeal('careiro');
                    }
                  }}
                  className="min-h-[52px] w-full px-5 rounded-xl bg-[#e5a93c] text-[#142019] font-bold text-base hover:bg-[#f0ba52] cursor-pointer"
                >
                  {cobraStage < cobraQuestions.length - 1
                    ? 'Entendi! Medir a próxima'
                    : 'Acender o Farol do Encontro!'}
                </button>
              )}

              {hintTier >= 1 && (
                <div className="p-3.5 rounded-lg bg-[#e6f3ee] border border-[#2a7b58]/30 text-sm text-[#173f2e] space-y-1">
                  <div>
                    <strong>Dica 1 do Professor Samuel:</strong> {q.hintLevel1}
                  </div>
                  {hintTier >= 2 && (
                    <div>
                      <strong>Dica 2:</strong> {q.hintLevel2}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* ── NOVO AIRÃO: CURUPIRA ── */}
        {municipality === 'novo_airao' && curupiraStage === 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#6a5944]">
              <span className="font-semibold text-[#2a6b3e]">
                Etapa 1 · Planejamento de Rota no Arquipélago de Anavilhanas
              </span>
              <span className="font-mono tabular-nums">1 / 2</span>
            </div>
            <p className="text-sm text-[#3c3125] leading-relaxed">{routeChallenge.prompt}</p>
            <div className="text-xs font-mono text-[#7b5d33]">{routeChallenge.goalLabel}</div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {routeChallenge.routes.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleRoutePick(r.id)}
                  className="text-left p-4 rounded-lg bg-[#fbf7ee] border border-[#241d15]/16 hover:border-[#2a7b58] hover:bg-[#eef7f1] transition-colors cursor-pointer space-y-2"
                >
                  <div className="font-semibold text-sm text-[#1d1710]">{r.name}</div>
                  <div className="text-xs font-mono tabular-nums text-[#174635] space-y-0.5">
                    <div>Distância: {formatDecimalBR(r.distanceKm)} km</div>
                    <div>Velocidade: {formatDecimalBR(r.speedKmH)} km/h</div>
                    <div>Consumo: {formatDecimalBR(r.fuelPerKm)} L/km</div>
                  </div>
                  <p className="text-xs text-[#5d4f3f] leading-snug">{r.note}</p>
                </button>
              ))}
            </div>

            {hintTier >= 1 && (
              <div className="p-3.5 rounded-lg bg-[#e6f3ee] border border-[#2a7b58]/30 text-sm text-[#173f2e] space-y-1">
                <div>
                  <strong>Dica 1:</strong> {routeChallenge.hintLevel1}
                </div>
                {hintTier >= 2 && (
                  <div>
                    <strong>Dica 2:</strong> {routeChallenge.hintLevel2}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {municipality === 'novo_airao' && curupiraStage === 1 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#6a5944]">
              <span className="font-semibold text-[#2a6b3e]">
                Etapa 2 · Enigma das Pegadas Invertidas do Curupira
              </span>
              <span className="font-mono tabular-nums">2 / 2</span>
            </div>
            <p className="text-sm text-[#3c3125] leading-relaxed">{footprintChallenge.prompt}</p>

            {/* Observed footprints */}
            <div className="p-4 rounded-lg bg-[#ede3cf] border border-[#241d15]/10 space-y-2">
              <div className="text-xs font-medium text-[#6b5a45]">
                Pegadas encontradas no solo de Anavilhanas (apontando para trás):
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {footprintChallenge.footprintSequence.map((d, i) => (
                  <div
                    key={`${d}-${i}`}
                    className="px-3.5 py-2 rounded-md bg-[#143329] text-[#f6efe2] font-mono text-sm font-semibold"
                  >
                    {i + 1}. {DIR_LABELS[d]}
                  </div>
                ))}
              </div>
            </div>

            {/* Player's inverted answer */}
            <div className="p-4 rounded-lg bg-[#fbf7ee] border border-[#241d15]/15 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#5c4d3c]">
                  Seu caminho verdadeiro (invertido):
                </span>
                {pickedPath.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPickedPath([])}
                    className="text-xs font-medium text-[#a33b2e] hover:underline cursor-pointer"
                  >
                    Limpar sequência
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 min-h-[2.5rem]">
                {footprintChallenge.correctRealSequence.map((_, i) => (
                  <div
                    key={i}
                    className={`px-3.5 py-2 rounded-md border font-mono text-sm font-semibold ${
                      pickedPath[i]
                        ? 'bg-[#e5a93c]/25 border-[#b87e1b] text-[#1d1710]'
                        : 'bg-[#ede3cf]/50 border-dashed border-[#241d15]/25 text-[#8a7a66]'
                    }`}
                  >
                    {pickedPath[i] ? `${i + 1}. ${DIR_LABELS[pickedPath[i]]}` : `${i + 1}. ?`}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                {(['N', 'S', 'L', 'O'] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => handleDirectionTap(dir)}
                    className="py-2.5 px-3 rounded-lg bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d] font-mono text-sm font-semibold cursor-pointer transition-colors"
                  >
                    {DIR_LABELS[dir]}
                  </button>
                ))}
              </div>
            </div>

            {hintTier >= 1 && (
              <div className="p-3.5 rounded-lg bg-[#e6f3ee] border border-[#2a7b58]/30 text-sm text-[#173f2e] space-y-1">
                <div>
                  <strong>Dica 1:</strong> {footprintChallenge.hintLevel1}
                </div>
                {hintTier >= 2 && (
                  <div>
                    <strong>Dica 2:</strong> {footprintChallenge.hintLevel2}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleVerifyFootprints}
                disabled={pickedPath.length < footprintChallenge.correctRealSequence.length}
                className="px-5 py-2.5 rounded-lg bg-[#e5a93c] text-[#142019] font-semibold text-sm hover:bg-[#f0ba52] disabled:opacity-45 cursor-pointer"
              >
                Confirmar Trilha do Curupira
              </button>
            </div>
          </div>
        )}

        {/* ── PARINTINS: IARA & CORAÇÃO DA AMAZÔNIA ── */}
        {municipality === 'parintins' && iaraStage === 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#6a5944]">
              <span className="font-semibold text-[#186e66]">
                Etapa 1 · Cristais Harmônicos da Iara (Ilha Tupinambarana)
              </span>
              <span className="font-mono tabular-nums">1 / 2</span>
            </div>

            {missingPriorSeals && (
              <div className="p-3 rounded-lg bg-[#fcf1d8] border border-[#d19a34]/50 text-xs text-[#6b4d12]">
                Aviso do Atlas: você já pode afinar os cristais da Iara agora! Para o despertar completo
                dos 4 Selos, visite também Careiro da Várzea e Novo Airão.
              </div>
            )}

            <p className="text-sm text-[#3c3125] leading-relaxed">
              Ajuste o nível d&apos;água de cada cristal conforme a proporção anotada pelo Professor
              Samuel. Estamos em Parintins, na Ilha Tupinambarana, terra do boi Garantido
              (vermelho) e do boi Caprichoso (azul), às margens do Rio Amazonas. Ouça a harmonia
              das águas da Iara enquanto regula cada coluna!
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {iaraCrystals.map((c, idx) => {
                const val = crystalValues[idx];
                const pct = Math.round((val / c.maxLevel) * 100);
                return (
                  <div
                    key={c.id}
                    className="p-4 rounded-lg bg-[#ede3cf] border border-[#241d15]/12 flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="text-[11px] text-[#6b5a45]">{c.riverTheme}</div>
                      <div className="font-semibold text-sm text-[#1d1710]">{c.name}</div>
                      <div className="text-xs font-medium text-[#186e66] mt-1">{c.clueLabel}</div>
                    </div>

                    {/* Visual water level bar */}
                    <div className="h-28 w-full rounded-md bg-[#143329]/15 border border-[#143329]/20 flex flex-col justify-end overflow-hidden relative">
                      <div
                        className="w-full bg-gradient-to-t from-[#188c82] to-[#5ee3d7] transition-all duration-150"
                        style={{ height: `${pct}%` }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center font-mono tabular-nums text-sm font-bold text-[#142019]">
                        {val} / {c.maxLevel}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => adjustCrystal(idx, -1)}
                        className="flex-1 py-2 rounded-md bg-[#143329] text-[#f6efe2] font-mono font-bold hover:bg-[#1e4b3d] cursor-pointer"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustCrystal(idx, 1)}
                        className="flex-1 py-2 rounded-md bg-[#143329] text-[#f6efe2] font-mono font-bold hover:bg-[#1e4b3d] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {hintTier >= 1 && (
              <div className="p-3.5 rounded-lg bg-[#e6f3ee] border border-[#2a7b58]/30 text-sm text-[#173f2e] space-y-1">
                {iaraCrystals.map((c) => (
                  <div key={c.id}>
                    <strong>{c.name}:</strong> {c.hint}
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleVerifyCrystals}
                className="px-5 py-2.5 rounded-lg bg-[#e5a93c] text-[#142019] font-semibold text-sm hover:bg-[#f0ba52] cursor-pointer"
              >
                Tocar Acorde da Iara
              </button>
            </div>
          </div>
        )}

        {municipality === 'parintins' && iaraStage === 1 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#6a5944]">
              <span className="font-semibold text-[#186e66]">
                Etapa 2 · Despertar do Coração da Amazônia
              </span>
              <span className="font-mono tabular-nums">2 / 2</span>
            </div>
            <p className="text-sm text-[#3c3125] leading-relaxed">
              Os cristais cantam em uníssono! Ative agora os{' '}
              <strong>Quatro Pilares (homenagem às ideias de Samuel Benchimol)</strong>{' '}
              no altar da Ilha Tupinambarana para fazer florescer a grande Samaúma do Coração da Amazônia:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PILLARS.map((p) => {
                const on = activatedPillars.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleTogglePillar(p.id)}
                    className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                      on
                        ? 'bg-[#143329] text-[#f6efe2] border-[#e5a93c]'
                        : 'bg-[#fbf7ee] text-[#241d15] border-[#241d15]/16 hover:border-[#e5a93c]'
                    }`}
                  >
                    <div className="text-xs font-mono text-[#e5a93c]">{p.origin}</div>
                    <div className="font-bold text-base mt-0.5">{p.name}</div>
                    <div className={`text-xs mt-1 ${on ? 'text-[#26c6b8]' : 'text-[#6a5944]'}`}>
                      {on ? 'Pilar ressoando no altar ✓' : 'Clique para ativar este pilar'}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={activatedPillars.length < 4}
                onClick={() => {
                  amazonAudio.playHeartAwaken();
                  onCompleteSeal('parintins');
                }}
                className="px-6 py-3 rounded-lg bg-[#e5a93c] text-[#142019] font-semibold text-sm hover:bg-[#f0ba52] disabled:opacity-45 cursor-pointer"
              >
                Despertar o Coração da Amazônia ({activatedPillars.length}/4)
              </button>
            </div>
          </div>
        )}

        {/* Shared Feedback Banner */}
        {feedback && (
          <div
            className={`p-3.5 rounded-lg text-sm border ${
              feedback.kind === 'error'
                ? 'bg-[#f9e1dc] border-[#c93b2b]/40 text-[#7a1f16]'
                : 'bg-[#e1f4ec] border-[#2a7b58]/40 text-[#154531]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Footer with gentle Samuel hint button */}
        <div className="flex items-center justify-between pt-2 border-t border-[#241d15]/10">
          {hintTier < 2 ? (
            <button
              type="button"
              onClick={() => setHintTier((t) => (t < 2 ? ((t + 1) as 1 | 2) : 2))}
              className="text-xs font-semibold text-[#1f6a52] hover:underline cursor-pointer"
            >
              Consultar anotação de dica do Professor Samuel
            </button>
          ) : (
            <span className="text-xs text-[#7a6953]">Dicas completas exibidas acima</span>
          )}
          <span className="text-xs font-mono tabular-nums text-[#7a6953]">
            Nível adaptativo {adaptiveLevel}/3
          </span>
        </div>
      </div>
    </div>
  );
}

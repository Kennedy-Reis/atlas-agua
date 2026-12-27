import { useState, type ReactNode } from 'react';
import {
  generateCobraGrandeQuestions,
  generateCurupiraFootprints,
  generateCurupiraRoutes,
  generateIaraCrystals,
} from '../data/mathEngine';
import { MUNICIPALITIES } from '../data/worldData';
import { formatDecimalBR } from '../data/format';
import type { GradeBand, GuardianSealId, MunicipalityId } from '../types/game';
import { amazonAudio } from '../audio/amazonAudio';
import { FeedbackNote, HintButton } from './DialogParts';
import { ModalShell } from './ModalShell';
import { useDoubleTapGuard } from './useDoubleTapGuard';

type GuardianMunicipality = Exclude<MunicipalityId, 'manaus'>;
type Direction = 'N' | 'S' | 'L' | 'O';

interface GuardianPuzzleModalProps {
  municipality: GuardianMunicipality;
  gradeBand: GradeBand;
  adaptiveLevel: 1 | 2 | 3;
  seals: Record<GuardianSealId, boolean>;
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onCompleteSeal: (municipality: GuardianMunicipality) => void;
  onClose: () => void;
}

const TITLES: Record<GuardianMunicipality, string> = {
  careiro: 'Medir o rio com a Cobra Grande',
  novo_airao: 'Trilha de Anavilhanas e o Curupira',
  parintins: 'Iara no Rio Amazonas e o Coração da Amazônia',
};

const DIR_LABELS: Record<Direction, string> = {
  N: '↑ Norte',
  S: '↓ Sul',
  L: '→ Leste',
  O: '← Oeste',
};

const PILLARS = [
  { id: 'manaus', name: 'Economicamente Viável', origin: 'Manaus · Porto e Bioeconomia' },
  { id: 'careiro', name: 'Ecologicamente Adequado', origin: 'Careiro · Cobra Grande' },
  { id: 'novo_airao', name: 'Socialmente Justo', origin: 'Novo Airão · Curupira' },
  { id: 'parintins', name: 'Politicamente Equilibrado', origin: 'Parintins · Iara' },
];

const primaryButton =
  'min-h-[48px] flex-1 wide:flex-none px-5 py-1.5 rounded-lg bg-[#e5a93c] text-[#142019] font-semibold text-sm wide:text-base hover:bg-[#f0ba52] cursor-pointer disabled:bg-[#e6dac3] disabled:text-[#6b5a45] disabled:cursor-not-allowed';

/** What the current stage puts in each slot of the dialog. */
interface StageView {
  key: string;
  label: string;
  step: number;
  total: number;
  hints: ReactNode[];
  status?: ReactNode;
  footer?: ReactNode;
  body: ReactNode;
}

export function GuardianPuzzleModal({
  municipality,
  gradeBand,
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
    generateCobraGrandeQuestions(gradeBand, adaptiveLevel),
  );
  const [cobraStage, setCobraStage] = useState(0);

  // Curupira state (Stage 0 = Route planning, Stage 1 = Reversed Footprints)
  const [routeChallenge] = useState(() =>
    generateCurupiraRoutes(gradeBand, adaptiveLevel),
  );
  const [footprintChallenge] = useState(() =>
    generateCurupiraFootprints(gradeBand, adaptiveLevel),
  );
  const [curupiraStage, setCurupiraStage] = useState<0 | 1>(0);
  const [pickedPath, setPickedPath] = useState<Direction[]>([]);

  // Iara state (Stage 0 = Harmonic Water Crystals, Stage 1 = 4 Pillars Synthesis)
  const [iaraCrystals] = useState(() => generateIaraCrystals(gradeBand, adaptiveLevel));
  const [iaraStage, setIaraStage] = useState<0 | 1>(0);
  const [crystalValues, setCrystalValues] = useState<number[]>(() =>
    iaraCrystals.map(() => 1),
  );
  const [activatedPillars, setActivatedPillars] = useState<string[]>([]);

  // Shared hint & feedback state
  const [hintTier, setHintTier] = useState<0 | 1 | 2>(0);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  // Etapa resolvida: a explicação fica na tela até a criança tocar para continuar.
  const [solved, setSolved] = useState(false);
  const { arm, guarded } = useDoubleTapGuard();

  const raiseHintTier = () => setHintTier((t) => (t < 2 ? ((t + 1) as 1 | 2) : 2));

  const recordRight = (text: string) => {
    amazonAudio.playCorrect();
    onRecordAttempt(true, hintTier > 0);
    arm();
    setSolved(true);
    setFeedback({ kind: 'success', text });
  };

  const recordWrong = (text: string) => {
    amazonAudio.playWrong();
    onRecordAttempt(false, hintTier > 0);
    raiseHintTier();
    setFeedback({ kind: 'error', text });
  };

  const startNextStage = (advance: () => void) =>
    guarded(() => {
      arm();
      advance();
      setSolved(false);
      setHintTier(0);
      setFeedback(null);
    });

  // ── CAREIRO: COBRA GRANDE ────────────────────────────────────────────
  const cobraView = (): StageView => {
    const q = cobraQuestions[cobraStage];
    const last = cobraStage === cobraQuestions.length - 1;
    const answer = (optId: string) => {
      if (optId === q.correctOptionId) recordRight(q.successNote);
      else recordWrong('Quase lá! Observe os dados das boias do Professor Samuel e tente novamente.');
    };
    return {
      key: `cobra-${cobraStage}`,
      label: q.stageTitle,
      step: cobraStage + 1,
      total: cobraQuestions.length,
      hints: [q.hintLevel1, q.hintLevel2],
      status: (
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1">
          {q.dataCard.map((d) => (
            <div key={d.label}>
              <dt className="text-[11px] leading-tight text-[#6b5a45]">{d.label}</dt>
              <dd className="text-sm wide:text-base font-mono tabular-nums font-bold text-[#143329]">
                {d.value}
              </dd>
            </div>
          ))}
        </dl>
      ),
      footer: !solved ? (
        <div className="grid w-full grid-cols-3 gap-2">
          {q.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={guarded(() => answer(opt.id))}
              className="min-h-[48px] px-1.5 py-1 rounded-lg bg-[#fbf7ee] border-2 border-[#241d15]/20 hover:border-[#1f8a80] hover:bg-[#edf7f5] text-center font-mono tabular-nums font-semibold text-sm wide:text-base leading-tight text-[#1d1710] transition-colors cursor-pointer"
            >
              {opt.label}
            </button>
          ))}
        </div>
      ) : last ? (
        <button
          type="button"
          onClick={guarded(() => {
            amazonAudio.playGuardianAwaken();
            onCompleteSeal('careiro');
          })}
          className={primaryButton}
        >
          Acender o Farol do Encontro!
        </button>
      ) : (
        <button
          type="button"
          onClick={startNextStage(() => setCobraStage(cobraStage + 1))}
          className={primaryButton}
        >
          Entendi! Medir a próxima
        </button>
      ),
      body: (
        <>
          <p className="text-base font-semibold text-[#1d1710]">{q.question}</p>
          <p className="text-sm text-[#3c3125] leading-relaxed">{q.folklorePrompt}</p>
        </>
      ),
    };
  };

  // ── NOVO AIRÃO: CURUPIRA ─────────────────────────────────────────────
  const routeView = (): StageView => ({
    key: 'route',
    label: 'Etapa 1 · Planejamento de Rota no Arquipélago de Anavilhanas',
    step: 1,
    total: 2,
    hints: [routeChallenge.hintLevel1, routeChallenge.hintLevel2],
    status: (
      <div className="text-xs font-mono text-[#5b4522]">{routeChallenge.goalLabel}</div>
    ),
    footer: solved && (
      <button
        type="button"
        onClick={startNextStage(() => setCurupiraStage(1))}
        className={primaryButton}
      >
        Entendi! Seguir as pegadas
      </button>
    ),
    body: (
      <>
        <p className="text-sm text-[#3c3125] leading-relaxed">{routeChallenge.prompt}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 wide:gap-3">
          {routeChallenge.routes.map((r) => {
            const chosen = solved && r.id === routeChallenge.bestRouteId;
            return (
              <button
                key={r.id}
                type="button"
                disabled={solved}
                onClick={guarded(() => {
                  if (r.id === routeChallenge.bestRouteId) {
                    recordRight(
                      'Rota ótima traçada pelos canais de Anavilhanas! Agora decifre as pegadas do Curupira.',
                    );
                  } else {
                    const { timeLimitHours } = routeChallenge;
                    recordWrong(
                      timeLimitHours !== null && r.timeHours > timeLimitHours
                        ? `Esse canal passa do limite de ${formatDecimalBR(timeLimitHours)} h. Gastar pouco não basta se você chega tarde.`
                        : timeLimitHours !== null
                          ? 'Esse canal chega a tempo, mas outro também chega e gasta menos.'
                          : 'Esse canal consome mais tempo ou combustível. Compare novamente as três opções.',
                    );
                  }
                })}
                className={`text-left px-3 py-2 rounded-lg border-2 transition-colors space-y-1 ${
                  chosen
                    ? 'bg-[#dff5e8] border-[#2a7b58]'
                    : 'bg-[#fbf7ee] border-[#241d15]/16 enabled:hover:border-[#2a7b58] enabled:cursor-pointer disabled:opacity-60'
                }`}
              >
                <div className="font-semibold text-sm text-[#1d1710]">{r.name}</div>
                <div className="flex flex-wrap gap-x-2.5 text-xs font-mono tabular-nums font-semibold text-[#174635]">
                  <span>{formatDecimalBR(r.distanceKm)} km</span>
                  <span>{formatDecimalBR(r.speedKmH)} km/h</span>
                  <span>{formatDecimalBR(r.fuelPerKm)} L/km</span>
                </div>
                <p className="text-xs text-[#5d4f3f] leading-snug">{r.note}</p>
              </button>
            );
          })}
        </div>
      </>
    ),
  });

  const footprintView = (): StageView => {
    const target = footprintChallenge.correctRealSequence;
    const addDirection = (dir: Direction) => {
      if (pickedPath.length >= target.length) return;
      amazonAudio.playClick();
      setFeedback(null);
      setPickedPath((prev) => [...prev, dir]);
    };
    const verify = () => {
      const isExact =
        pickedPath.length === target.length && pickedPath.every((d, i) => d === target[i]);
      if (isExact) {
        amazonAudio.playGuardianAwaken();
        onRecordAttempt(true, hintTier > 0);
        onCompleteSeal('novo_airao');
      } else {
        recordWrong('As pegadas ainda não coincidem com o caminho invertido. Lembre-se: N↔S e L↔O!');
      }
    };
    return {
      key: 'footprints',
      label: 'Etapa 2 · Enigma das Pegadas Invertidas do Curupira',
      step: 2,
      total: 2,
      hints: [footprintChallenge.hintLevel1, footprintChallenge.hintLevel2],
      status: (
        <div className="space-y-1">
          <div className="text-[11px] wide:text-xs font-medium text-[#6b5a45]">
            Pegadas encontradas no solo de Anavilhanas (apontando para trás):
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {footprintChallenge.footprintSequence.map((d, i) => (
              <span
                key={`${d}-${i}`}
                className="px-2 py-1 rounded-md bg-[#143329] text-[#f6efe2] font-mono text-xs wide:text-sm font-semibold"
              >
                {i + 1}. {DIR_LABELS[d]}
              </span>
            ))}
          </div>
        </div>
      ),
      footer: (
        <button
          type="button"
          onClick={guarded(verify)}
          disabled={pickedPath.length < target.length}
          className={primaryButton}
        >
          Confirmar Trilha do Curupira ({pickedPath.length}/{target.length})
        </button>
      ),
      body: (
        <>
          <div className="space-y-2">
            <div className="flex min-h-[44px] items-center justify-between gap-2">
              <span className="text-sm font-medium text-[#5c4d3c]">
                Seu caminho verdadeiro (invertido):
              </span>
              {pickedPath.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPickedPath([])}
                  className="min-h-[44px] shrink-0 px-2 text-sm font-semibold text-[#a33b2e] hover:underline cursor-pointer"
                >
                  Limpar sequência
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {target.map((_, i) => (
                <span
                  key={i}
                  className={`px-2 py-1 rounded-md border font-mono text-xs wide:text-sm font-semibold ${
                    pickedPath[i]
                      ? 'bg-[#e5a93c]/25 border-[#b87e1b] text-[#1d1710]'
                      : 'bg-[#ede3cf]/50 border-dashed border-[#241d15]/25 text-[#75664f]'
                  }`}
                >
                  {pickedPath[i] ? `${i + 1}. ${DIR_LABELS[pickedPath[i]]}` : `${i + 1}. ?`}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {(['N', 'S', 'L', 'O'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => addDirection(dir)}
                  className="min-h-[48px] px-1 rounded-lg bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d] font-mono text-xs wide:text-sm font-semibold cursor-pointer transition-colors"
                >
                  {DIR_LABELS[dir]}
                </button>
              ))}
            </div>
          </div>
          <p className="text-sm text-[#3c3125] leading-relaxed">{footprintChallenge.prompt}</p>
        </>
      ),
    };
  };

  // ── PARINTINS: IARA & CORAÇÃO DA AMAZÔNIA ────────────────────────────
  const crystalView = (): StageView => {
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
    const verify = () => {
      if (iaraCrystals.every((c, idx) => crystalValues[idx] === c.targetLevel)) {
        recordRight(
          'Os três rios ressoam em acorde perfeito! Agora una os Quatro Pilares, em homenagem às ideias de Samuel Benchimol.',
        );
      } else {
        recordWrong(
          'Algum cristal ainda está fora da proporção indicada nas anotações do Professor Samuel.',
        );
      }
    };
    return {
      key: 'crystals',
      label: 'Etapa 1 · Cristais Harmônicos da Iara (Ilha Tupinambarana)',
      step: 1,
      total: 2,
      hints: [
        <ul key="crystal-hints" className="space-y-1">
          {iaraCrystals.map((c) => (
            <li key={c.id}>
              <strong>{c.name}:</strong> {c.hint}
            </li>
          ))}
        </ul>,
      ],
      footer: solved ? (
        <button
          type="button"
          onClick={startNextStage(() => setIaraStage(1))}
          className={primaryButton}
        >
          Entendi! Unir os Quatro Pilares
        </button>
      ) : (
        <button type="button" onClick={guarded(verify)} className={primaryButton}>
          Tocar Acorde da Iara
        </button>
      ),
      body: (
        <>
          <div className="grid grid-cols-3 gap-2 wide:gap-4">
            {iaraCrystals.map((c, idx) => {
              const val = crystalValues[idx];
              return (
                <div
                  key={c.id}
                  className="p-2 wide:p-4 rounded-lg bg-[#ede3cf] border border-[#241d15]/12 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="hidden wide:block text-[11px] text-[#6b5a45]">{c.riverTheme}</div>
                    <div className="font-semibold text-xs wide:text-sm leading-tight text-[#1d1710]">
                      {c.name}
                    </div>
                    <div className="text-xs font-medium leading-tight text-[#186e66] mt-1">
                      {c.clueLabel}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {/* Visual water level bar */}
                    <div className="h-16 wide:h-28 w-full rounded-md bg-[#143329]/15 border border-[#143329]/20 flex flex-col justify-end overflow-hidden relative">
                      <div
                        className="w-full bg-gradient-to-t from-[#188c82] to-[#5ee3d7] transition-all duration-150"
                        style={{ height: `${Math.round((val / c.maxLevel) * 100)}%` }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center font-mono tabular-nums text-sm font-bold text-[#142019]">
                        {val} / {c.maxLevel}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={solved}
                        aria-label={`Baixar o ${c.name}`}
                        onClick={() => adjustCrystal(idx, -1)}
                        className="min-h-[44px] flex-1 rounded-md bg-[#143329] text-[#f6efe2] font-mono font-bold hover:bg-[#1e4b3d] disabled:opacity-45 cursor-pointer"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        disabled={solved}
                        aria-label={`Subir o ${c.name}`}
                        onClick={() => adjustCrystal(idx, 1)}
                        className="min-h-[44px] flex-1 rounded-md bg-[#143329] text-[#f6efe2] font-mono font-bold hover:bg-[#1e4b3d] disabled:opacity-45 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-sm text-[#3c3125] leading-relaxed">
            Ajuste o nível d&apos;água de cada cristal conforme a proporção anotada pelo Professor
            Samuel. Estamos em Parintins, na Ilha Tupinambarana, terra do boi Garantido (vermelho) e
            do boi Caprichoso (azul), às margens do Rio Amazonas. Ouça a harmonia das águas da Iara
            enquanto regula cada coluna!
          </p>
          {(!seals.careiro || !seals.novo_airao) && (
            <div className="px-3 py-2 rounded-lg bg-[#fcf1d8] border border-[#d19a34]/50 text-xs text-[#6b4d12]">
              Aviso do Atlas: você já pode afinar os cristais da Iara agora! Para o despertar
              completo dos 4 Selos, visite também Careiro da Várzea e Novo Airão.
            </div>
          )}
        </>
      ),
    };
  };

  const pillarView = (): StageView => ({
    key: 'pillars',
    label: 'Etapa 2 · Despertar do Coração da Amazônia',
    step: 2,
    total: 2,
    hints: [],
    footer: (
      <button
        type="button"
        disabled={activatedPillars.length < PILLARS.length}
        onClick={guarded(() => {
          amazonAudio.playHeartAwaken();
          onCompleteSeal('parintins');
        })}
        className={primaryButton}
      >
        Despertar o Coração da Amazônia ({activatedPillars.length}/{PILLARS.length})
      </button>
    ),
    body: (
      <>
        <p className="text-sm text-[#3c3125] leading-relaxed">
          Os cristais cantam em uníssono! Ative agora os{' '}
          <strong>Quatro Pilares (homenagem às ideias de Samuel Benchimol)</strong> no altar da Ilha
          Tupinambarana para fazer florescer a grande Samaúma do Coração da Amazônia:
        </p>
        <div className="grid grid-cols-2 gap-2 wide:gap-3">
          {PILLARS.map((p) => {
            const on = activatedPillars.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  amazonAudio.playCrystalTone(330 + activatedPillars.length * 65, 1);
                  setActivatedPillars((prev) => (prev.includes(p.id) ? prev : [...prev, p.id]));
                }}
                className={`text-left px-3 py-2 wide:p-4 rounded-lg border-2 transition-colors cursor-pointer ${
                  on
                    ? 'bg-[#143329] text-[#f6efe2] border-[#e5a93c]'
                    : 'bg-[#fbf7ee] text-[#241d15] border-[#241d15]/16 hover:border-[#e5a93c]'
                }`}
              >
                <div className={`text-[11px] font-mono ${on ? 'text-[#e5a93c]' : 'text-[#7b5d33]'}`}>
                  {p.origin}
                </div>
                <div className="font-bold text-sm wide:text-base leading-tight mt-0.5">{p.name}</div>
                <div className={`text-xs mt-1 ${on ? 'text-[#7fe0d6]' : 'text-[#6a5944]'}`}>
                  {on ? 'Ressoando ✓' : 'Toque para ativar'}
                </div>
              </button>
            );
          })}
        </div>
      </>
    ),
  });

  const view =
    municipality === 'careiro'
      ? cobraView()
      : municipality === 'novo_airao'
        ? curupiraStage === 0
          ? routeView()
          : footprintView()
        : iaraStage === 0
          ? crystalView()
          : pillarView();

  const shownHints = solved ? [] : view.hints.slice(0, hintTier);

  return (
    <ModalShell
      title={TITLES[municipality]}
      eyebrow={`${meta.name} · ${meta.guardianName} · ${meta.pillarName} · Nível adaptativo ${adaptiveLevel}/3`}
      headerAside={
        <div className="flex items-center gap-1">
          <span className="font-mono tabular-nums text-sm text-[#6a5944]">
            {view.step} / {view.total}
          </span>
          {view.hints.length > 0 && (
            <HintButton
              label="Consultar anotação de dica do Professor Samuel"
              disabled={solved || hintTier >= view.hints.length}
              onClick={raiseHintTier}
            />
          )}
        </div>
      }
      status={view.status}
      feedback={
        <>
          {feedback && <FeedbackNote tone={feedback.kind}>{feedback.text}</FeedbackNote>}
          {shownHints.length > 0 && (
            <FeedbackNote tone="hint">
              {shownHints.map((hint, i) => (
                <div key={i}>
                  <strong>{i === 0 ? 'Dica 1 do Professor Samuel:' : 'Dica 2:'}</strong> {hint}
                </div>
              ))}
            </FeedbackNote>
          )}
        </>
      }
      footer={view.footer}
      bodyKey={view.key}
      onClose={onClose}
      panelClassName="max-w-3xl border border-[#c9b796]"
      backdropClassName="bg-[#071410]/70"
    >
      <div className="space-y-3 wide:space-y-4">
        <div className="text-sm font-semibold text-[#1b5e58]">{view.label}</div>
        {view.body}
      </div>
    </ModalShell>
  );
}

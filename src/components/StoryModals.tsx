import { useMemo, useState } from 'react';
import { amazonAudio } from '../audio/amazonAudio';
import {
  buildHoldSteps,
  CANONICAL_HOLD_SCENARIO,
  explainWrongChoice,
  formatDimensions,
  generateHoldScenario,
  shouldRecordHoldAttempt,
  solveHold,
} from '../game/holdLogic';
import {
  buildUltimaPagina,
  direcaoDaPegada,
  FAROIS_DA_ROTA,
  generateFeiraJustaDeals,
  generateFestaChallenges,
  generateIaraFishCases,
  generatePegadasSequence,
  generateRotaChallenges,
  MESES_DO_ANO,
  resolveAcelinoCareiroChoice,
  resolveAcelinoChoice,
  resolveAcelinoParintinsChoice,
  type AcelinoOutcome,
  type FeitosDoAluno,
  type FestaChallenge,
  type PegadaDirecao,
  type RotaChallenge,
} from '../game/storyLogic';
import type { AgeProfile } from '../types/game';

/**
 * Telas da história (Fases A, B e C): abertura com o Atlas do avô, a escolha
 * diante do Seu Acelino, a feira justa de Careiro, o tempo do peixe com a
 * Iara em Novo Airão e as celebrações dos faróis. Texto curto, botões
 * grandes, tudo dentro da tela em 412/390.
 */

const shell =
  'fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-[#081713]/75 safe-pad [--pad:0.75rem] sm:[--pad:1rem]';
const card =
  'w-full max-w-md max-h-[min(92dvh,100%)] overflow-y-auto journal-scroll rounded-2xl bg-[#f6efe2] text-[#241d15] border-2 border-[#e5a93c] shadow-2xl p-5 sm:p-6 space-y-4';
const bigButton =
  'min-h-[52px] w-full px-5 rounded-xl font-bold text-base cursor-pointer transition-colors';

export function StoryIntroModal({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const steps = [
    {
      emoji: '📖',
      title: 'O Atlas do avô Samuel',
      text: 'Denis, seu avô navegou este rio a vida inteira anotando tudo num caderno: o Atlas das Águas. Agora ele é seu. (Homenagem a Samuel Benchimol, estudioso da Amazônia.)',
    },
    {
      emoji: '🗼',
      title: 'Os faróis estão apagando',
      text: 'Cada porto tem um farol: aceso, a comunidade mede o rio, respeita o defeso e vende justo. A grande cheia vem em 7 dias. Acenda os faróis, porto a porto!',
    },
    {
      emoji: '🚤',
      title: 'Cuidado com a pressa',
      text: 'O Seu Acelino, da Veloz do Rio, sempre oferece um atalho que paga bem hoje e cobra caro amanhã. O Coração da Amazônia é o acordo entre rio e gente. Vamos começar em Manaus?',
    },
  ];
  const current = steps[step];
  const last = step === steps.length - 1;
  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="A história do Atlas">
      <div className={card}>
        <div className="text-6xl text-center" aria-hidden="true">
          {current.emoji}
        </div>
        <h2
          className="text-2xl font-bold text-center text-[#1d1710]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {current.title}
        </h2>
        <p className="text-base leading-relaxed text-[#2d241b]">{current.text}</p>
        {last && (
          <ul className="space-y-1.5 text-sm text-[#4f4234]">
            {FAROIS_DA_ROTA.map((f, i) => (
              <li key={f.id} className="flex items-center gap-2">
                <span aria-hidden="true">{i < 2 ? '🗼' : '🌫️'}</span>
                <span>
                  <strong>{f.nome}</strong> · {f.mundo}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center justify-center gap-2" aria-hidden="true">
          {steps.map((_, i) => (
            <span
              key={i}
              className={`w-2.5 h-2.5 rounded-full ${i === step ? 'bg-[#b87e1b]' : 'bg-[#241d15]/25'}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            amazonAudio.playClick();
            if (last) onDone();
            else setStep(step + 1);
          }}
          className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
        >
          {last ? 'Receber o Atlas e começar!' : 'Continuar'}
        </button>
      </div>
    </div>
  );
}

export function AcelinoModal({
  coins,
  onResolve,
}: {
  coins: number;
  onResolve: (outcome: AcelinoOutcome) => void;
}) {
  const [outcome, setOutcome] = useState<AcelinoOutcome | null>(null);

  if (outcome) {
    return (
      <div className={shell} role="dialog" aria-modal="true" aria-label="Consequência da escolha">
        <div className={card}>
          <div className="text-6xl text-center" aria-hidden="true">
            {outcome.choice === 'atalho' ? '🛶' : '🌅'}
          </div>
          <h2
            className="text-2xl font-bold text-center text-[#1d1710]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {outcome.titulo}
          </h2>
          <p className="text-base leading-relaxed text-[#2d241b]">{outcome.texto}</p>
          <div className="p-4 rounded-xl bg-[#ede3cf] border border-[#241d15]/12 text-base">
            <div className="font-mono tabular-nums">
              Saldo: R$ {outcome.coinsBefore} → <strong>R$ {outcome.coinsAfter}</strong>
            </div>
            <p className="mt-1.5 text-[#4f4234]">{outcome.licao}</p>
          </div>
          <button
            type="button"
            onClick={() => onResolve(outcome)}
            className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
          >
            Navegar até o Encontro das Águas
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="Seu Acelino oferece um atalho">
      <div className={card}>
        <div className="text-6xl text-center" aria-hidden="true">
          😎
        </div>
        <h2
          className="text-2xl font-bold text-center text-[#1d1710]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Seu Acelino, da Veloz do Rio
        </h2>
        <p className="text-base leading-relaxed text-[#2d241b]">
          “Denis, meu campeão! Leva essas caixas extras por cima da carga e eu te pago{' '}
          <strong>R$ 80 agora</strong>. Limite de peso é coisa de gente devagar. Só desta vez!”
        </p>
        <p className="text-sm text-[#5b4d3e]">
          Seu barco já está no limite certo da prancheta. O que você faz?
        </p>
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              amazonAudio.playWrong();
              setOutcome(resolveAcelinoChoice('atalho', coins));
            }}
            className={`${bigButton} bg-[#f9e1dc] border-2 border-[#c93b2b]/50 text-[#7a1f16] hover:bg-[#f6d2cb]`}
          >
            Aceitar o atalho (+R$ 80 agora)
          </button>
          <button
            type="button"
            onClick={() => {
              amazonAudio.playCorrect();
              setOutcome(resolveAcelinoChoice('caminho_do_rio', coins));
            }}
            className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
          >
            Não, obrigado. Vou pelo caminho do rio
          </button>
        </div>
      </div>
    </div>
  );
}

export function FarolEncontroModal({
  onContinue,
  onOpenPage,
}: {
  onContinue: () => void;
  onOpenPage: () => void;
}) {
  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="Farol do Encontro aceso">
      <div className={card}>
        <div className="text-6xl text-center" aria-hidden="true">
          🗼✨
        </div>
        <h2
          className="text-2xl font-bold text-center text-[#1d1710]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          O Farol do Encontro acendeu!
        </h2>
        <p className="text-base leading-relaxed text-[#2d241b]">
          Você mediu os dois rios, comparou e anotou na régua. A Cobra Grande deslizou para o
          fundo, e o sino do porto tocou. Nova página no seu Atlas: <strong>O Encontro das Águas</strong>.
        </p>
        <div className="p-4 rounded-xl bg-[#e6f3ee] border border-[#2a7b58]/35 text-base text-[#173f2e]">
          Faróis acesos: <strong>2 de 6</strong> · A cheia vem em <strong>5 dias</strong>.
          <br />
          Próximo farol: <strong>Careiro da Várzea</strong>, a feira justa.
        </div>
        <div className="space-y-3">
          <button
            type="button"
            onClick={onOpenPage}
            className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
          >
            Ver a página nova do Atlas
          </button>
          <button
            type="button"
            onClick={onContinue}
            className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
          >
            Continuar navegando
          </button>
        </div>
      </div>
    </div>
  );
}

const optionButton =
  'min-h-[52px] px-4 rounded-xl font-mono tabular-nums font-bold text-lg cursor-pointer transition-colors border-2';

/** Manaus, grades 6-9: space vs weight in the hold, before the cargo clipboard. */
export function HoldChallengeModal({
  onRecordAttempt,
  onSolved,
  onContinue,
  onClose,
}: {
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onSolved: () => void;
  onContinue: () => void;
  onClose: () => void;
}) {
  // The first round always uses the canonical numbers; practice rounds vary.
  const [challenge, setChallenge] = useState(() => solveHold(CANONICAL_HOLD_SCENARIO));
  const steps = useMemo(() => buildHoldSteps(challenge), [challenge]);
  const [stage, setStage] = useState(0);
  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [isPractice, setIsPractice] = useState(false);
  const [attemptRecorded, setAttemptRecorded] = useState(false);
  const [neededHelp, setNeededHelp] = useState(false);
  const step = steps[stage];
  const last = stage === steps.length - 1;

  const goToStage = (nextStage: number) => {
    setStage(nextStage);
    setSolved(false);
    setFeedback(null);
    setShowHint(false);
  };

  const answerStep = (value: number) => {
    const correct = value === step.answer;
    // Adaptive: the challenge counts once, at the final decision of the
    // first round; practice rounds never count (no level farming).
    if (
      shouldRecordHoldAttempt({
        isPractice,
        alreadyRecorded: attemptRecorded,
        isLastStep: last,
        correct,
      })
    ) {
      onRecordAttempt(true, neededHelp || showHint);
      setAttemptRecorded(true);
    }
    if (!correct) {
      setNeededHelp(true);
      amazonAudio.playWrong();
      setFeedback(explainWrongChoice(challenge, step.id, value));
      setShowHint(true);
      return;
    }
    amazonAudio.playCorrect();
    setSolved(true);
    if (last) onSolved();
  };

  const data = [
    { label: 'Porão (medidas internas)', value: formatDimensions(challenge.holdDm) },
    { label: 'Cada caixa', value: formatDimensions(challenge.boxDm) },
    { label: 'Peso de cada caixa', value: `${challenge.boxWeightKg} kg` },
    { label: 'Limite de peso do porão', value: `${challenge.weightLimitKg} kg` },
  ];

  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="O porão do barco">
      <div className={card}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#7b5d33]">Manaus · Farol 1 de 6</div>
            <h2
              className="text-2xl font-bold text-[#1d1710]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Quantas caixas vão no porão?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-3 rounded-lg text-sm font-semibold text-[#5c4d3c] hover:bg-[#241d15]/8 cursor-pointer"
          >
            Sair
          </button>
        </div>

        <p className="text-base leading-relaxed text-[#2d241b]">
          A Dona Raimunda separou caixas iguais de coletes e redes para as comunidades. Planeje o
          porão antes de carregar.
        </p>

        <dl className="p-4 rounded-xl bg-[#ede3cf] border border-[#241d15]/12 space-y-1.5 text-sm">
          {data.map((row) => (
            <div key={row.label} className="flex flex-wrap items-baseline justify-between gap-x-3">
              <dt className="text-[#5b4d3e]">{row.label}</dt>
              <dd className="font-mono tabular-nums font-bold text-[#1d1710]">{row.value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex items-center justify-between text-sm text-[#6a5944]">
          <span className="font-semibold text-[#1b5e58]">{step.title}</span>
          <span className="font-mono tabular-nums">
            {stage + 1} / {steps.length}
          </span>
        </div>
        <p className="text-base font-semibold text-[#1d1710]">{step.question}</p>

        {!solved && (
          <>
            <div className="grid grid-cols-3 gap-2.5">
              {step.options.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => answerStep(value)}
                  className={`${optionButton} bg-[#fbf7ee] border-[#241d15]/20 hover:border-[#1f8a80] text-[#1d1710]`}
                >
                  {value}
                </button>
              ))}
            </div>
            <div aria-live="polite" className="space-y-3">
              {feedback && (
                <div className="p-3.5 rounded-lg bg-[#fbf0d9] border border-[#e5a93c]/60 text-sm text-[#5a4012]">
                  {feedback}
                </div>
              )}
              {showHint && (
                <div className="p-3.5 rounded-lg bg-[#e6f3ee] border border-[#2a7b58]/30 text-sm text-[#173f2e]">
                  <strong>Dica da Dona Raimunda:</strong> {step.hint}
                </div>
              )}
            </div>
            {!showHint && (
              <button
                type="button"
                onClick={() => {
                  setShowHint(true);
                  setNeededHelp(true);
                }}
                className="min-h-[44px] text-sm font-semibold text-[#1f6a52] hover:underline cursor-pointer"
              >
                Pedir uma dica
              </button>
            )}
          </>
        )}

        {solved && (
          <div className="space-y-3">
            <div
              aria-live="polite"
              className="p-4 rounded-xl bg-[#dff5e8] border border-[#66c28e] text-base text-[#145938]"
            >
              <strong>Isso mesmo!</strong> {step.explanation}
            </div>
            {last && (
              <p className="text-sm text-[#5b4d3e]">
                Porão planejado. Agora escolha os instrumentos da viagem: eles vão no convés, que
                tem um limite de peso próprio na prancheta.
              </p>
            )}
            <button
              type="button"
              onClick={() => (last ? onContinue() : goToStage(stage + 1))}
              className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
            >
              {last ? 'Ir para a prancheta' : 'Próximo passo'}
            </button>
            {last && (
              <button
                type="button"
                onClick={() => {
                  amazonAudio.playClick();
                  setChallenge(solveHold(generateHoldScenario()));
                  setIsPractice(true);
                  goToStage(0);
                }}
                className={`${bigButton} bg-[#fbf7ee] border-2 border-[#241d15]/25 text-[#1d1710] hover:border-[#1f8a80]`}
              >
                Praticar com outros números
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Fase B · Careiro: três negócios da banca da Dona Raimunda. */
export function FeiraJustaModal({
  ageProfile,
  onRecordAttempt,
  onComplete,
  onClose,
}: {
  ageProfile: AgeProfile;
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onComplete: () => void;
  onClose: () => void;
}) {
  const deals = useMemo(() => generateFeiraJustaDeals(ageProfile), [ageProfile]);
  const [stage, setStage] = useState(0);
  const [placed, setPlaced] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrong, setWrong] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const deal = deals[stage];
  const last = stage === deals.length - 1;
  const allPlaced = placed >= deal.objetos;

  const next = () => {
    if (last) {
      onComplete();
      return;
    }
    setStage(stage + 1);
    setPlaced(0);
    setSolved(false);
    setWrong(0);
    setShowHint(false);
  };

  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="Feira justa de Careiro">
      <div className={card}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#7b5d33]">
              Careiro da Várzea · Farol 3 de 6
            </div>
            <h2
              className="text-2xl font-bold text-[#1d1710]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              A feira justa da Dona Raimunda
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-3 rounded-lg text-sm font-semibold text-[#5c4d3c] hover:bg-[#241d15]/8 cursor-pointer"
          >
            Sair
          </button>
        </div>

        <div className="flex items-center justify-between text-sm text-[#6a5944]">
          <span className="font-semibold text-[#1b5e58]">{deal.titulo}</span>
          <span className="font-mono tabular-nums">
            {stage + 1} / {deals.length}
          </span>
        </div>

        <p className="text-base leading-relaxed text-[#2d241b]">{deal.prompt}</p>

        {/* Manipular antes de responder: colocar os objetos na banca */}
        <div className="p-4 rounded-xl bg-[#ede3cf] border border-[#241d15]/12 space-y-3">
          <div className="flex flex-wrap items-center gap-2 min-h-[3rem]" aria-live="polite">
            {Array.from({ length: deal.objetos }, (_, i) => (
              <span
                key={i}
                className={`text-4xl transition-opacity ${i < placed ? 'opacity-100' : 'opacity-25'}`}
                aria-hidden="true"
              >
                {deal.emoji}
              </span>
            ))}
            <span className="ml-1 font-mono tabular-nums font-bold text-[#143329]">
              {placed} de {deal.objetos} {deal.itemName}
            </span>
          </div>
          {!allPlaced ? (
            <button
              type="button"
              onClick={() => {
                amazonAudio.playClick();
                setPlaced((p) => Math.min(deal.objetos, p + 1));
              }}
              className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
            >
              Colocar {deal.objetoLabel} na banca ({placed + 1}ª)
            </button>
          ) : (
            <div className="text-center font-mono tabular-nums text-xl font-bold text-[#1d1710]">
              {deal.equacao}
            </div>
          )}
        </div>

        {allPlaced && !solved && (
          <div className="grid grid-cols-3 gap-2.5">
            {deal.options.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  const correct = value === deal.answer;
                  onRecordAttempt(correct, showHint);
                  if (correct) {
                    amazonAudio.playCorrect();
                    setSolved(true);
                  } else {
                    amazonAudio.playWrong();
                    setWrong(wrong + 1);
                    setShowHint(true);
                  }
                }}
                className={`${optionButton} bg-[#fbf7ee] border-[#241d15]/20 hover:border-[#1f8a80] text-[#1d1710]`}
              >
                R$ {value}
              </button>
            ))}
          </div>
        )}

        {wrong > 0 && !solved && (
          <div className="p-3.5 rounded-lg bg-[#f9e1dc] border border-[#c93b2b]/40 text-sm text-[#7a1f16]">
            Quase lá! Olhe as {deal.itemName} na banca e tente de novo — sem vergonha, feira boa
            confere a conta.
          </div>
        )}

        {showHint && !solved && (
          <div className="p-3.5 rounded-lg bg-[#e6f3ee] border border-[#2a7b58]/30 text-sm text-[#173f2e]">
            <strong>Dica da Dona Raimunda:</strong> {deal.hint}
          </div>
        )}

        {solved && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-[#dff5e8] border border-[#66c28e] text-base text-[#145938]">
              <strong>Conta certa!</strong> {deal.explanation}
            </div>
            <button
              type="button"
              onClick={next}
              className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
            >
              {last ? 'Entendi! Fechar a banca' : 'Entendi! Próximo negócio'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** O Acelino volta em Careiro, querendo a banca sem pesar. */
export function AcelinoCareiroModal({
  coins,
  onResolve,
}: {
  coins: number;
  onResolve: (outcome: AcelinoOutcome) => void;
}) {
  const [outcome, setOutcome] = useState<AcelinoOutcome | null>(null);

  if (outcome) {
    return (
      <div className={shell} role="dialog" aria-modal="true" aria-label="Consequência da escolha em Careiro">
        <div className={card}>
          <div className="text-6xl text-center" aria-hidden="true">
            {outcome.choice === 'atalho' ? '🧺' : '🌅'}
          </div>
          <h2
            className="text-2xl font-bold text-center text-[#1d1710]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {outcome.titulo}
          </h2>
          <p className="text-base leading-relaxed text-[#2d241b]">{outcome.texto}</p>
          <div className="p-4 rounded-xl bg-[#ede3cf] border border-[#241d15]/12 text-base">
            <div className="font-mono tabular-nums">
              Saldo: R$ {outcome.coinsBefore} → <strong>R$ {outcome.coinsAfter}</strong>
            </div>
            <p className="mt-1.5 text-[#4f4234]">{outcome.licao}</p>
          </div>
          <button
            type="button"
            onClick={() => onResolve(outcome)}
            className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
          >
            Acender o Farol de Careiro
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="Seu Acelino quer a banca sem pesar">
      <div className={card}>
        <div className="text-6xl text-center" aria-hidden="true">
          😎
        </div>
        <h2
          className="text-2xl font-bold text-center text-[#1d1710]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          O Seu Acelino voltou!
        </h2>
        <p className="text-base leading-relaxed text-[#2d241b]">
          “Denis, campeão da feira! Compro a banca inteira agora, sem pesar nada, e te pago{' '}
          <strong>R$ 120 na hora</strong>. Pesar é coisa de gente devagar. Só desta vez!”
        </p>
        <p className="text-sm text-[#5b4d3e]">
          A banca acabou de vender pesado e justo. O que você faz?
        </p>
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              amazonAudio.playWrong();
              setOutcome(resolveAcelinoCareiroChoice('atalho', coins));
            }}
            className={`${bigButton} bg-[#f9e1dc] border-2 border-[#c93b2b]/50 text-[#7a1f16] hover:bg-[#f6d2cb]`}
          >
            Aceitar o atalho (+R$ 120 agora)
          </button>
          <button
            type="button"
            onClick={() => {
              amazonAudio.playCorrect();
              setOutcome(resolveAcelinoCareiroChoice('caminho_do_rio', coins));
            }}
            className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
          >
            Não, obrigado. Aqui se pesa e se conta
          </button>
        </div>
      </div>
    </div>
  );
}

export function FarolCareiroModal({
  onContinue,
  onOpenPage,
}: {
  onContinue: () => void;
  onOpenPage: () => void;
}) {
  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="Farol de Careiro aceso">
      <div className={card}>
        <div className="text-6xl text-center" aria-hidden="true">
          🗼✨
        </div>
        <h2
          className="text-2xl font-bold text-center text-[#1d1710]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          O Farol de Careiro acendeu!
        </h2>
        <p className="text-base leading-relaxed text-[#2d241b]">
          Você multiplicou, deu troco certo e calculou o lucro justo. A feira vende pesado e
          contado de novo. Nova página no seu Atlas: <strong>As Terras de Várzea do Careiro</strong>.
        </p>
        <div className="p-4 rounded-xl bg-[#e6f3ee] border border-[#2a7b58]/35 text-base text-[#173f2e]">
          Faróis acesos: <strong>3 de 6</strong> · A cheia vem em <strong>4 dias</strong>.
          <br />
          Próximo farol: <strong>Novo Airão e Anavilhanas</strong>, o tempo do peixe com a Iara.
        </div>
        <div className="space-y-3">
          <button
            type="button"
            onClick={onOpenPage}
            className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
          >
            Ver a página nova do Atlas
          </button>
          <button
            type="button"
            onClick={onContinue}
            className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
          >
            Navegar para Novo Airão
          </button>
        </div>
      </div>
    </div>
  );
}

/** Fase B · Novo Airão: medir, conferir o calendário e decidir com a Iara. */
export function IaraDefesoModal({
  onRecordAttempt,
  onComplete,
  onClose,
}: {
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onComplete: (releasedCount: number, rewardCoins: number) => void;
  onClose: () => void;
}) {
  const cases = useMemo(() => generateIaraFishCases(), []);
  const [stage, setStage] = useState(0);
  const [step, setStep] = useState<'decidir' | 'conta' | 'explicacao'>('decidir');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [released, setReleased] = useState(0);
  const [rewardCoins, setRewardCoins] = useState(0);
  const fish = cases[stage];
  const last = stage === cases.length - 1;
  const rulerMax = Math.max(fish.sizeCm, fish.minSizeCm) + 15;

  const decide = (decision: 'soltar' | 'ficar') => {
    const correct = decision === fish.correctDecision;
    onRecordAttempt(correct, false);
    if (!correct) {
      amazonAudio.playWrong();
      setFeedback(
        decision === 'ficar'
          ? 'A Iara balança a cabeça: olhe a régua e o calendário do Atlas antes de ficar com ele.'
          : 'Esse está dentro das regras: medir e conferir também é saber quando pode ficar. Tente de novo.',
      );
      return;
    }
    amazonAudio.playCorrect();
    setFeedback(null);
    if (decision === 'soltar') {
      setReleased((r) => r + 1);
      setRewardCoins((c) => c + fish.releaseRewardCoins);
    }
    setStep('conta');
  };

  const answerMath = (value: number) => {
    const correct = value === fish.mathAnswer;
    onRecordAttempt(correct, false);
    if (!correct) {
      amazonAudio.playWrong();
      setFeedback('Quase lá! Conte na régua, do tamanho dele até a marca do mínimo.');
      return;
    }
    amazonAudio.playCorrect();
    setFeedback(null);
    setStep('explicacao');
  };

  const next = () => {
    if (last) {
      onComplete(released, rewardCoins);
      return;
    }
    setStage(stage + 1);
    setStep('decidir');
    setFeedback(null);
  };

  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="O tempo do peixe com a Iara">
      <div className={card}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#7b5d33]">
              Novo Airão e Anavilhanas · Farol 4 de 6
            </div>
            <h2
              className="text-2xl font-bold text-[#1d1710]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              O tempo do peixe com a Iara
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-3 rounded-lg text-sm font-semibold text-[#5c4d3c] hover:bg-[#241d15]/8 cursor-pointer"
          >
            Sair
          </button>
        </div>

        <div className="flex items-center justify-between text-sm text-[#6a5944]">
          <span className="font-semibold text-[#1b5e58]">
            Peixe {stage + 1} de {cases.length} · calendário do Atlas: {MESES_DO_ANO[fish.month - 1]}
          </span>
          <span aria-hidden="true">🧜‍♀️</span>
        </div>

        <div className="text-center space-y-1">
          <div className="text-6xl" aria-hidden="true">
            {fish.emoji}
          </div>
          <div className="text-xl font-bold text-[#1d1710]">{fish.name}</div>
        </div>

        {/* Régua visual: tamanho do peixe contra o mínimo da espécie */}
        <div className="p-4 rounded-xl bg-[#ede3cf] border border-[#241d15]/12 space-y-2">
          <div className="flex items-center justify-between text-sm font-semibold text-[#2d241b]">
            <span>Ele mede {fish.sizeCm} cm</span>
            <span>Mínimo: {fish.minSizeCm} cm</span>
          </div>
          <div className="relative h-6 rounded-full bg-[#143329]/15 overflow-hidden">
            <div
              className={`h-full rounded-full ${fish.sizeCm >= fish.minSizeCm ? 'bg-[#2a7b58]' : 'bg-[#d97b38]'}`}
              style={{ width: `${Math.round((fish.sizeCm / rulerMax) * 100)}%` }}
            />
            <div
              className="absolute top-0 bottom-0 w-1 bg-[#c93b2b]"
              style={{ left: `${Math.round((fish.minSizeCm / rulerMax) * 100)}%` }}
              aria-hidden="true"
            />
          </div>
          <div className="text-xs text-[#5b4d3e]">
            A linha vermelha é o tamanho mínimo. Defeso dele: {fish.defesoLabel}.
          </div>
          {/* Calendário: meses de defeso marcados */}
          <div className="grid grid-cols-6 gap-1 pt-1" aria-label="Calendário do defeso">
            {MESES_DO_ANO.map((mes, i) => {
              const month = i + 1;
              const inDefeso = fish.defesoMonths.includes(month);
              const isScenario = month === fish.month;
              return (
                <span
                  key={mes}
                  className={`px-1 py-1.5 rounded-md text-center text-[11px] font-semibold ${
                    isScenario
                      ? 'bg-[#e5a93c] text-[#142019] border-2 border-[#142019]'
                      : inDefeso
                        ? 'bg-[#f9e1dc] text-[#7a1f16]'
                        : 'bg-[#fbf7ee] text-[#5b4d3e]'
                  }`}
                >
                  {mes.slice(0, 3)}
                </span>
              );
            })}
          </div>
          <div className="text-xs text-[#5b4d3e]">
            Mês dourado: o do cenário. Meses rosas: defeso, tempo de reproduzir.
          </div>
        </div>

        {step === 'decidir' && (
          <div className="space-y-3">
            <p className="text-base text-[#2d241b]">
              A Iara pergunta: <strong>esse peixe volta para o rio ou fica com você?</strong>
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => decide('soltar')}
                className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
              >
                Soltar com cuidado
              </button>
              <button
                type="button"
                onClick={() => decide('ficar')}
                className={`${bigButton} bg-[#fbf7ee] border-2 border-[#241d15]/25 text-[#1d1710] hover:border-[#1f8a80]`}
              >
                Ficar com ele
              </button>
            </div>
          </div>
        )}

        {step === 'conta' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-lg bg-[#e6f3ee] border border-[#2a7b58]/30 text-base text-[#173f2e]">
              {fish.decisionExplanation}
              {fish.correctDecision === 'soltar' &&
                ` Soltura recompensada: +R$ ${fish.releaseRewardCoins} e selo de Guardião das Águas.`}
            </div>
            <p className="text-base font-semibold text-[#1d1710]">{fish.mathQuestion}</p>
            <div className="grid grid-cols-3 gap-2.5">
              {fish.mathOptions.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => answerMath(value)}
                  className={`${optionButton} bg-[#fbf7ee] border-[#241d15]/20 hover:border-[#1f8a80] text-[#1d1710]`}
                >
                  {value} cm
                </button>
              ))}
            </div>
          </div>
        )}

        {feedback && (
          <div className="p-3.5 rounded-lg bg-[#f9e1dc] border border-[#c93b2b]/40 text-sm text-[#7a1f16]">
            {feedback}
          </div>
        )}

        {step === 'explicacao' && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-[#dff5e8] border border-[#66c28e] text-base text-[#145938]">
              <strong>Conta certa!</strong> {fish.mathExplanation}
            </div>
            <button
              type="button"
              onClick={next}
              className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
            >
              {last ? 'Entendi! Acender o farol' : 'Entendi! Próximo peixe'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function FarolNovoAiraoModal({
  releasedCount,
  onContinue,
  onOpenPage,
}: {
  releasedCount: number;
  onContinue: () => void;
  onOpenPage: () => void;
}) {
  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="Farol de Novo Airão aceso">
      <div className={card}>
        <div className="text-6xl text-center" aria-hidden="true">
          🗼✨
        </div>
        <h2
          className="text-2xl font-bold text-center text-[#1d1710]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          O Farol de Novo Airão acendeu!
        </h2>
        <p className="text-base leading-relaxed text-[#2d241b]">
          Você mediu na régua, conferiu o calendário e soltou {releasedCount} peixes para crescer
          e reproduzir. A Iara cantou baixinho entre as ilhas. Nova página no seu Atlas:{' '}
          <strong>O Boto-Cor-de-Rosa de Novo Airão</strong>.
        </p>
        <div className="p-4 rounded-xl bg-[#e6f3ee] border border-[#2a7b58]/35 text-base text-[#173f2e]">
          Faróis acesos: <strong>4 de 6</strong> · A cheia vem em <strong>3 dias</strong>.
          <br />
          Próximo farol: <strong>Itacoatiara</strong>, rota, relógio e combustível com o Curupira.
        </div>
        <div className="space-y-3">
          <button
            type="button"
            onClick={onOpenPage}
            className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
          >
            Ver a página nova do Atlas
          </button>
          <button
            type="button"
            onClick={onContinue}
            className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
          >
            Continuar navegando
          </button>
        </div>
      </div>
    </div>
  );
}

/** Fluxo de contas da Fase C: manipular o plano, responder, explicação fica até tocar. */
function ChallengeSteps({
  challenges,
  icons,
  onRecordAttempt,
  onComplete,
  completeLabel,
}: {
  challenges: Array<RotaChallenge | FestaChallenge>;
  icons: string[];
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onComplete: () => void;
  completeLabel: string;
}) {
  const [stage, setStage] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrong, setWrong] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const challenge = challenges[stage];
  const last = stage === challenges.length - 1;

  const next = () => {
    if (last) {
      onComplete();
      return;
    }
    setStage(stage + 1);
    setSolved(false);
    setWrong(0);
    setShowHint(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-[#6a5944]">
        <span className="font-semibold text-[#1b5e58]">{challenge.titulo}</span>
        <span className="font-mono tabular-nums">
          {stage + 1} / {challenges.length}
        </span>
      </div>
      <div className="text-center text-5xl" aria-hidden="true">
        {icons[stage]}
      </div>
      <p className="text-base leading-relaxed text-[#2d241b]">{challenge.prompt}</p>
      <div className="p-4 rounded-xl bg-[#ede3cf] border border-[#241d15]/12 text-center font-mono tabular-nums text-xl font-bold text-[#1d1710]">
        {challenge.equacao}
      </div>
      {!solved && (
        <div className="grid grid-cols-3 gap-2.5">
          {challenge.options.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                const correct = value === challenge.answer;
                onRecordAttempt(correct, showHint);
                if (correct) {
                  amazonAudio.playCorrect();
                  setSolved(true);
                } else {
                  amazonAudio.playWrong();
                  setWrong(wrong + 1);
                  setShowHint(true);
                }
              }}
              className={`${optionButton} bg-[#fbf7ee] border-[#241d15]/20 hover:border-[#1f8a80] text-[#1d1710]`}
            >
              {value} {challenge.unit}
            </button>
          ))}
        </div>
      )}
      {wrong > 0 && !solved && (
        <div className="p-3.5 rounded-lg bg-[#f9e1dc] border border-[#c93b2b]/40 text-sm text-[#7a1f16]">
          Quase lá! Confira o plano e tente de novo — errar aqui é barato, no rio é que custa.
        </div>
      )}
      {showHint && !solved && (
        <div className="p-3.5 rounded-lg bg-[#e6f3ee] border border-[#2a7b58]/30 text-sm text-[#173f2e]">
          <strong>Dica:</strong> {challenge.hint}
        </div>
      )}
      {solved && (
        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-[#dff5e8] border border-[#66c28e] text-base text-[#145938]">
            <strong>Conta certa!</strong> {challenge.explanation}
          </div>
          <button
            type="button"
            onClick={next}
            className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
          >
            {last ? completeLabel : 'Entendi! Próximo plano'}
          </button>
        </div>
      )}
    </div>
  );
}

/** Fase C · Itacoatiara: planejar a rota e escapar da Veloz seguindo o Curupira. */
export function RotaCurupiraModal({
  ageProfile,
  onRecordAttempt,
  onComplete,
  onClose,
}: {
  ageProfile: AgeProfile;
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onComplete: () => void;
  onClose: () => void;
}) {
  const challenges = useMemo(() => generateRotaChallenges(ageProfile), [ageProfile]);
  const pegadas = useMemo(() => generatePegadasSequence(), []);
  const [phase, setPhase] = useState<'contas' | 'perseguicao'>('contas');
  const [pegadaIndex, setPegadaIndex] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [escaped, setEscaped] = useState(false);
  const pegada = pegadas[pegadaIndex];

  const chooseDirection = (direction: PegadaDirecao) => {
    if (direction !== direcaoDaPegada(pegada)) {
      amazonAudio.playWrong();
      setPegadaIndex(0);
      setFeedback(
        'A lancha da Veloz encostou! Você voltou ao início da perseguição. Lembre: os pés do Curupira são virados para trás — a pegada aponta para o lado contrário do caminho.',
      );
      return;
    }
    amazonAudio.playCorrect();
    setFeedback(null);
    if (pegadaIndex === pegadas.length - 1) {
      setEscaped(true);
    } else {
      setPegadaIndex(pegadaIndex + 1);
    }
  };

  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="A rota e o relógio com o Curupira">
      <div className={card}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#7b5d33]">Itacoatiara · Farol 5 de 6</div>
            <h2
              className="text-2xl font-bold text-[#1d1710]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              A rota e o relógio com o Curupira
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-3 rounded-lg text-sm font-semibold text-[#5c4d3c] hover:bg-[#241d15]/8 cursor-pointer"
          >
            Sair
          </button>
        </div>
        <p className="text-base leading-relaxed text-[#2d241b]">
          Remédio e material escolar para a comunidade, antes da chuva. O Curupira embaralha as
          pegadas de quem corta caminho: <strong>planeje antes de acelerar</strong>.
        </p>

        {phase === 'contas' && (
          <ChallengeSteps
            challenges={challenges}
            icons={['🧭', '⛽', '🗺️']}
            onRecordAttempt={onRecordAttempt}
            onComplete={() => setPhase('perseguicao')}
            completeLabel="Plano pronto! Navegar"
          />
        )}

        {phase === 'perseguicao' && !escaped && (
          <div className="space-y-4">
            <div className="text-center space-y-1">
              <div className="text-5xl" aria-hidden="true">🚤💨</div>
              <p className="text-base font-bold text-[#7a1f16]">
                A lancha da Veloz do Rio vem atrás, querendo te empurrar pelo furo!
              </p>
              <p className="text-sm text-[#5b4d3e]">
                Siga as pegadas do Curupira. Os pés dele são virados para trás: a pegada aponta
                para o lado <strong>contrário</strong> do caminho certo.
              </p>
            </div>
            <div
              className="relative h-8 rounded-full bg-[#143329]/15 overflow-hidden"
              aria-label={`Perseguição: ${pegadaIndex} de ${pegadas.length} pegadas`}
            >
              <div
                className="h-full bg-[#2a7b58] transition-all"
                style={{ width: `${(pegadaIndex / pegadas.length) * 100}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-[#1d1710]">
                🛶 Pegada {pegadaIndex + 1} de {pegadas.length}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-[#ede3cf] border border-[#241d15]/12 text-center space-y-1">
              <div className="text-5xl" aria-hidden="true">
                {pegada === 'esquerda' ? '👣⬅️' : '👣➡️'}
              </div>
              <p className="text-base text-[#2d241b]">
                A pegada aponta para a <strong>{pegada}</strong>. Para onde você vira o barco?
              </p>
            </div>
            {feedback && (
              <div className="p-3.5 rounded-lg bg-[#f9e1dc] border border-[#c93b2b]/40 text-sm text-[#7a1f16]">
                {feedback}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => chooseDirection('esquerda')}
                className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
              >
                ⬅️ Virar à esquerda
              </button>
              <button
                type="button"
                onClick={() => chooseDirection('direita')}
                className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
              >
                Virar à direita ➡️
              </button>
            </div>
          </div>
        )}

        {escaped && (
          <div className="space-y-3">
            <div className="text-center text-6xl" aria-hidden="true">🌧️🛶</div>
            <div className="p-4 rounded-xl bg-[#dff5e8] border border-[#66c28e] text-base text-[#145938]">
              Você leu as pegadas invertidas, a lancha da Veloz ficou presa no banco de areia do
              furo e o remédio chegou antes da chuva. <strong>Planejar venceu a pressa.</strong>
            </div>
            <button
              type="button"
              onClick={onComplete}
              className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
            >
              Acender o Farol de Itacoatiara
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function FarolItacoatiaraModal({
  onContinue,
  onOpenPage,
}: {
  onContinue: () => void;
  onOpenPage: () => void;
}) {
  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="Farol de Itacoatiara aceso">
      <div className={card}>
        <div className="text-6xl text-center" aria-hidden="true">🗼✨</div>
        <h2
          className="text-2xl font-bold text-center text-[#1d1710]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          O Farol de Itacoatiara acendeu!
        </h2>
        <p className="text-base leading-relaxed text-[#2d241b]">
          Você calculou tempo, fração do tanque e comparou rotas: o mais curto nem sempre é o
          mais rápido. Nova página no seu Atlas: <strong>O Curupira e as Pegadas Invertidas</strong>.
        </p>
        <div className="p-4 rounded-xl bg-[#e6f3ee] border border-[#2a7b58]/35 text-base text-[#173f2e]">
          Faróis acesos: <strong>5 de 6</strong> · A cheia vem em <strong>2 dias</strong>.
          <br />
          Último farol: <strong>Parintins</strong>, repartir a festa entre Garantido e Caprichoso.
        </div>
        <div className="space-y-3">
          <button
            type="button"
            onClick={onOpenPage}
            className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
          >
            Ver a página nova do Atlas
          </button>
          <button
            type="button"
            onClick={onContinue}
            className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
          >
            Navegar para Parintins
          </button>
        </div>
      </div>
    </div>
  );
}

/** Fase C · Parintins: divisão, área e partilha proporcional entre os bois. */
export function FestaParintinsModal({
  ageProfile,
  onRecordAttempt,
  onComplete,
  onClose,
}: {
  ageProfile: AgeProfile;
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onComplete: () => void;
  onClose: () => void;
}) {
  const challenges = useMemo(() => generateFestaChallenges(ageProfile), [ageProfile]);
  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="Repartir a festa de Parintins">
      <div className={card}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#7b5d33]">Parintins · Farol 6 de 6</div>
            <h2
              className="text-2xl font-bold text-[#1d1710]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Repartir a festa dos dois bois
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-3 rounded-lg text-sm font-semibold text-[#5c4d3c] hover:bg-[#241d15]/8 cursor-pointer"
          >
            Sair
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 text-center">
          <div className="p-3 rounded-xl bg-[#f9e1dc] border-2 border-[#c93b2b]/50">
            <div className="text-4xl" aria-hidden="true">🐂</div>
            <div className="font-bold text-[#7a1f16]">Garantido</div>
            <div className="text-sm text-[#7a1f16]">vermelho e branco</div>
          </div>
          <div className="p-3 rounded-xl bg-[#dcebf9] border-2 border-[#2268b8]/50">
            <div className="text-4xl" aria-hidden="true">🐂</div>
            <div className="font-bold text-[#173f6e]">Caprichoso</div>
            <div className="text-sm text-[#173f6e]">azul e preto</div>
          </div>
        </div>
        <p className="text-base leading-relaxed text-[#2d241b]">
          Não há para sobrar: a festa só acontece se as duas torcidas tiverem o que precisam,
          repartido com justiça e o mesmo respeito pelos dois bois.
        </p>
        <ChallengeSteps
          challenges={challenges}
          icons={['🧵', '🏟️', '🥪']}
          onRecordAttempt={onRecordAttempt}
          onComplete={onComplete}
          completeLabel="Entendi! A festa está repartida"
        />
      </div>
    </div>
  );
}

/** O Acelino fecha o arco: quer comprar a festa inteira. */
export function AcelinoParintinsModal({
  coins,
  onResolve,
}: {
  coins: number;
  onResolve: (outcome: AcelinoOutcome) => void;
}) {
  const [outcome, setOutcome] = useState<AcelinoOutcome | null>(null);

  if (outcome) {
    return (
      <div className={shell} role="dialog" aria-modal="true" aria-label="Consequência da escolha em Parintins">
        <div className={card}>
          <div className="text-6xl text-center" aria-hidden="true">
            {outcome.choice === 'atalho' ? '🎭' : '🌅'}
          </div>
          <h2
            className="text-2xl font-bold text-center text-[#1d1710]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {outcome.titulo}
          </h2>
          <p className="text-base leading-relaxed text-[#2d241b]">{outcome.texto}</p>
          <div className="p-4 rounded-xl bg-[#ede3cf] border border-[#241d15]/12 text-base">
            <div className="font-mono tabular-nums">
              Saldo: R$ {outcome.coinsBefore} → <strong>R$ {outcome.coinsAfter}</strong>
            </div>
            <p className="mt-1.5 text-[#4f4234]">{outcome.licao}</p>
          </div>
          <button
            type="button"
            onClick={() => onResolve(outcome)}
            className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
          >
            Acender o último farol
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="Seu Acelino quer comprar a festa">
      <div className={card}>
        <div className="text-6xl text-center" aria-hidden="true">😎</div>
        <h2
          className="text-2xl font-bold text-center text-[#1d1710]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          O Seu Acelino, pela última vez
        </h2>
        <p className="text-base leading-relaxed text-[#2d241b]">
          “Denis, campeão dos faróis! Compro a festa inteira por <strong>R$ 200 agora</strong> e
          cobro ingresso das torcidas. Repartir é coisa de gente devagar. Só desta vez!”
        </p>
        <p className="text-sm text-[#5b4d3e]">
          Tecido, praça e lanche já estão repartidos com justiça. O que você faz?
        </p>
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              amazonAudio.playWrong();
              setOutcome(resolveAcelinoParintinsChoice('atalho', coins));
            }}
            className={`${bigButton} bg-[#f9e1dc] border-2 border-[#c93b2b]/50 text-[#7a1f16] hover:bg-[#f6d2cb]`}
          >
            Aceitar o atalho (+R$ 200 agora)
          </button>
          <button
            type="button"
            onClick={() => {
              amazonAudio.playCorrect();
              setOutcome(resolveAcelinoParintinsChoice('caminho_do_rio', coins));
            }}
            className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
          >
            Não, obrigado. A festa é de todo mundo
          </button>
        </div>
      </div>
    </div>
  );
}

export function FarolParintinsModal({
  onContinue,
  onOpenPage,
}: {
  onContinue: () => void;
  onOpenPage: () => void;
}) {
  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="Farol de Parintins aceso">
      <div className={card}>
        <div className="text-6xl text-center" aria-hidden="true">🗼🎉</div>
        <h2
          className="text-2xl font-bold text-center text-[#1d1710]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          O último farol acendeu!
        </h2>
        <p className="text-base leading-relaxed text-[#2d241b]">
          Garantido e Caprichoso entraram na praça, vermelho e azul, com tudo repartido. Você
          dividiu, mediu a área e repartiu na proporção: igual e justo nem sempre são a mesma
          conta. Nova página no seu Atlas: <strong>Parintins e a Ilha Tupinambarana</strong>.
        </p>
        <div className="p-4 rounded-xl bg-[#e6f3ee] border border-[#2a7b58]/35 text-base text-[#173f2e]">
          Faróis acesos: <strong>6 de 6</strong> · A cheia chegou e as comunidades estão prontas.
          <br />
          Agora volte a <strong>Manaus</strong> e entregue o Atlas ao avô.
        </div>
        <div className="space-y-3">
          <button
            type="button"
            onClick={onOpenPage}
            className={`${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`}
          >
            Ver a página nova do Atlas
          </button>
          <button
            type="button"
            onClick={onContinue}
            className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
          >
            Voltar a Manaus na cheia
          </button>
        </div>
      </div>
    </div>
  );
}

/** Epílogo: faróis acesos no mapa e a última página com os feitos reais. */
export function FinalAtlasModal({
  feitos,
  onRioLivre,
}: {
  feitos: FeitosDoAluno;
  onRioLivre: () => void;
}) {
  const pagina = buildUltimaPagina(feitos);
  return (
    <div className={shell} role="dialog" aria-modal="true" aria-label="A última página do Atlas">
      <div className={card}>
        <div className="text-6xl text-center" aria-hidden="true">🌅📖</div>
        <h2
          className="text-2xl font-bold text-center text-[#1d1710]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Manaus na cheia, faróis acesos
        </h2>
        <ul className="space-y-1.5 text-sm text-[#4f4234]">
          {FAROIS_DA_ROTA.map((f) => (
            <li key={f.id} className="flex items-center gap-2">
              <span aria-hidden="true">🗼✨</span>
              <span>
                <strong>{f.nome}</strong> · {f.mundo}
              </span>
            </li>
          ))}
        </ul>
        <div className="p-4 rounded-xl bg-[#fbf7ee] border-2 border-[#e5a93c] space-y-2">
          <div className="text-xs font-semibold text-[#7b5d33]">
            A última página do Atlas, escrita por Denis
          </div>
          {pagina.map((linha) => (
            <p key={linha} className="text-base leading-relaxed text-[#2d241b]">
              {linha}
            </p>
          ))}
        </div>
        <p className="text-base leading-relaxed text-[#2d241b]">
          O avô ouviu a rota inteira da varanda e sorriu: o rio se lê porto a porto — e agora
          você sabe ler. A história terminou, o mundo continua.
        </p>
        <button
          type="button"
          onClick={onRioLivre}
          className={`${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`}
        >
          Entrar no Rio Livre
        </button>
      </div>
    </div>
  );
}

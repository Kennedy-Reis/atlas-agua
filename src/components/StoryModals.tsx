import { useMemo, useState, type ReactNode } from 'react';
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
  generateFinalLock,
  isLockFlooded,
  LIGHTHOUSES_PER_TURN,
  LOCK_FLOOD_MARKS,
  type LockChallenge,
} from '../game/finalLockLogic';
import { MISSION_PHASES } from '../game/missionLogic';
import {
  buildUltimaPagina,
  FAROIS_DA_ROTA,
  generateFeiraJustaDeals,
  generateFestaChallenges,
  generateIaraFishCases,
  generatePegadasSequence,
  generateRotaChallenges,
  MESES_DO_ANO,
  nextFootprintIndex,
  resolveAcelinoCareiroChoice,
  resolveAcelinoChoice,
  resolveAcelinoParintinsChoice,
  type AcelinoOutcome,
  type FeitosDoAluno,
  type FestaChallenge,
  type PegadaDirecao,
  type RotaChallenge,
} from '../game/storyLogic';
import type { GradeBand } from '../types/game';
import { FeedbackNote, HintButton } from './DialogParts';
import { ModalShell } from './ModalShell';
import { useDoubleTapGuard } from './useDoubleTapGuard';

/**
 * Telas da história (Fases A, B e C): abertura com o Atlas do avô, a escolha
 * diante do Seu Acelino, a feira justa de Careiro, o tempo do peixe com a
 * Iara em Novo Airão e as celebrações dos faróis. Texto curto, botões
 * grandes e sempre visíveis no rodapé.
 */

const bigButton =
  'min-h-[48px] flex-auto px-4 py-1.5 rounded-xl font-bold text-sm wide:text-base cursor-pointer transition-colors';
const goldButton = `${bigButton} bg-[#e5a93c] text-[#142019] hover:bg-[#f0ba52]`;
const greenButton = `${bigButton} bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]`;
const plainButton = `${bigButton} bg-[#fbf7ee] border-2 border-[#241d15]/25 text-[#1d1710] hover:border-[#1f8a80]`;
const optionButton =
  'min-h-[48px] px-2 rounded-xl font-mono tabular-nums font-bold text-base wide:text-lg cursor-pointer transition-colors border-2 bg-[#fbf7ee] border-[#241d15]/20 hover:border-[#1f8a80] text-[#1d1710]';

interface StoryDialogProps {
  title: string;
  eyebrow?: string;
  headerAside?: ReactNode;
  status?: ReactNode;
  feedback?: ReactNode;
  footer: ReactNode;
  bodyKey?: string;
  /** Omit for mandatory steps. */
  onClose?: () => void;
  children: ReactNode;
}

/** Backdrop taps never close a story step: it is a choice, a calculation or shown only once. */
function StoryDialog({ children, ...shell }: StoryDialogProps) {
  return (
    <ModalShell
      {...shell}
      panelClassName="max-w-2xl wide:max-w-lg border-2 border-[#e5a93c]"
      backdropClassName="bg-[#081713]/75"
    >
      <div className="space-y-3 wide:space-y-4">{children}</div>
    </ModalShell>
  );
}

function BigEmoji({ children }: { children: string }) {
  return (
    <div className="text-5xl wide:text-6xl text-center" aria-hidden="true">
      {children}
    </div>
  );
}

function LighthouseList({ iconFor }: { iconFor: (index: number) => string }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs wide:text-sm text-[#4f4234]">
      {FAROIS_DA_ROTA.map((f, i) => (
        <li key={f.id} className="flex items-start gap-1.5">
          <span aria-hidden="true">{iconFor(i)}</span>
          <span>
            <strong>{f.nome}</strong> · {f.mundo}
          </span>
        </li>
      ))}
    </ul>
  );
}

function StageCount({ current, total }: { current: number; total: number }) {
  return (
    <span className="font-mono tabular-nums text-sm text-[#6a5944]">
      {current} / {total}
    </span>
  );
}

function AnswerOptions({
  options,
  format = String,
  onAnswer,
}: {
  options: number[];
  format?: (value: number) => string;
  onAnswer: (value: number) => () => void;
}) {
  return (
    <div className="grid w-full grid-cols-3 gap-2">
      {options.map((value) => (
        <button key={value} type="button" onClick={onAnswer(value)} className={optionButton}>
          {format(value)}
        </button>
      ))}
    </div>
  );
}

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
    <StoryDialog
      title={current.title}
      headerAside={<StageCount current={step + 1} total={steps.length} />}
      bodyKey={String(step)}
      footer={
        <button
          type="button"
          onClick={() => {
            amazonAudio.playClick();
            if (last) onDone();
            else setStep(step + 1);
          }}
          className={greenButton}
        >
          {last ? 'Receber o Atlas e começar!' : 'Continuar'}
        </button>
      }
    >
      <BigEmoji>{current.emoji}</BigEmoji>
      <p className="text-base leading-relaxed text-[#2d241b]">{current.text}</p>
      {last && <LighthouseList iconFor={(i) => (i < 2 ? '🗼' : '🌫️')} />}
    </StoryDialog>
  );
}

/** Mandatory choice between the shortcut and the river's way, then its consequence. */
function AcelinoChoiceDialog({
  title,
  offer,
  situation,
  shortcutLabel,
  refuseLabel,
  shortcutEmoji,
  finishLabel,
  resolve,
  onResolve,
}: {
  title: string;
  offer: ReactNode;
  situation: string;
  shortcutLabel: string;
  refuseLabel: string;
  shortcutEmoji: string;
  finishLabel: string;
  resolve: (choice: AcelinoOutcome['choice']) => AcelinoOutcome;
  onResolve: (outcome: AcelinoOutcome) => void;
}) {
  const [outcome, setOutcome] = useState<AcelinoOutcome | null>(null);
  const { arm, guarded } = useDoubleTapGuard();

  if (outcome) {
    return (
      <StoryDialog
        title={outcome.titulo}
        bodyKey="outcome"
        footer={
          <button type="button" onClick={guarded(() => onResolve(outcome))} className={goldButton}>
            {finishLabel}
          </button>
        }
      >
        <BigEmoji>{outcome.choice === 'atalho' ? shortcutEmoji : '🌅'}</BigEmoji>
        <p className="text-base leading-relaxed text-[#2d241b]">{outcome.texto}</p>
        <div className="p-3 wide:p-4 rounded-xl bg-[#ede3cf] border border-[#241d15]/12 text-base">
          <div className="font-mono tabular-nums">
            Saldo: R$ {outcome.coinsBefore} → <strong>R$ {outcome.coinsAfter}</strong>
          </div>
          <p className="mt-1.5 text-[#4f4234]">{outcome.licao}</p>
        </div>
      </StoryDialog>
    );
  }

  return (
    <StoryDialog
      title={title}
      bodyKey="choice"
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              amazonAudio.playWrong();
              arm();
              setOutcome(resolve('atalho'));
            }}
            className={`${bigButton} bg-[#f9e1dc] border-2 border-[#c93b2b]/50 text-[#7a1f16] hover:bg-[#f6d2cb]`}
          >
            {shortcutLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              amazonAudio.playCorrect();
              arm();
              setOutcome(resolve('caminho_do_rio'));
            }}
            className={greenButton}
          >
            {refuseLabel}
          </button>
        </>
      }
    >
      <BigEmoji>😎</BigEmoji>
      <p className="text-base leading-relaxed text-[#2d241b]">{offer}</p>
      <p className="text-sm text-[#5b4d3e]">{situation}</p>
    </StoryDialog>
  );
}

interface AcelinoModalProps {
  coins: number;
  onResolve: (outcome: AcelinoOutcome) => void;
}

export function AcelinoModal({ coins, onResolve }: AcelinoModalProps) {
  return (
    <AcelinoChoiceDialog
      title="Seu Acelino, da Veloz do Rio"
      offer={
        <>
          “Denis, meu campeão! Leva essas caixas extras por cima da carga e eu te pago{' '}
          <strong>R$ 80 agora</strong>. Limite de peso é coisa de gente devagar. Só desta vez!”
        </>
      }
      situation="Seu barco já está no limite certo da prancheta. O que você faz?"
      shortcutLabel="Aceitar o atalho (+R$ 80 agora)"
      refuseLabel="Não, obrigado. Vou pelo caminho do rio"
      shortcutEmoji="🛶"
      finishLabel="Navegar até o Encontro das Águas"
      resolve={(choice) => resolveAcelinoChoice(choice, coins)}
      onResolve={onResolve}
    />
  );
}

/** A lit lighthouse: what was learned, the route so far and where to go next. */
function LighthouseDialog({
  title,
  emoji = '🗼✨',
  progress,
  continueLabel,
  onContinue,
  onOpenPage,
  mandatory = false,
  children,
}: {
  title: string;
  emoji?: string;
  progress: ReactNode;
  continueLabel: string;
  onContinue: () => void;
  onOpenPage: () => void;
  /** The story only goes on through the buttons, so no close button. */
  mandatory?: boolean;
  children: ReactNode;
}) {
  return (
    <StoryDialog
      title={title}
      onClose={mandatory ? undefined : onContinue}
      footer={
        <>
          <button type="button" onClick={onOpenPage} className={greenButton}>
            Ver a página nova do Atlas
          </button>
          <button type="button" onClick={onContinue} className={goldButton}>
            {continueLabel}
          </button>
        </>
      }
    >
      <BigEmoji>{emoji}</BigEmoji>
      <p className="text-base leading-relaxed text-[#2d241b]">{children}</p>
      <div className="p-3 wide:p-4 rounded-xl bg-[#e6f3ee] border border-[#2a7b58]/35 text-sm wide:text-base text-[#173f2e]">
        {progress}
      </div>
    </StoryDialog>
  );
}

interface FarolModalProps {
  onContinue: () => void;
  onOpenPage: () => void;
}

export function FarolEncontroModal(props: FarolModalProps) {
  return (
    <LighthouseDialog
      {...props}
      title="O Farol do Encontro acendeu!"
      continueLabel="Continuar navegando"
      progress={
        <>
          Faróis acesos: <strong>2 de 6</strong> · A cheia vem em <strong>5 dias</strong>.
          <br />
          Próximo farol: <strong>Careiro da Várzea</strong>, a feira justa.
        </>
      }
    >
      Você mediu os dois rios, comparou e anotou na régua. A Cobra Grande deslizou para o fundo, e
      o sino do porto tocou. Nova página no seu Atlas: <strong>O Encontro das Águas</strong>.
    </LighthouseDialog>
  );
}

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
  const { arm, guarded } = useDoubleTapGuard();
  const step = steps[stage];
  const last = stage === steps.length - 1;

  const goToStage = (nextStage: number) => {
    arm();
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
    arm();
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
    <StoryDialog
      title="Quantas caixas vão no porão?"
      eyebrow="Manaus · Farol 1 de 6"
      headerAside={
        <div className="flex items-center gap-1">
          <StageCount current={stage + 1} total={steps.length} />
          <HintButton
            label="Pedir uma dica"
            disabled={showHint || solved}
            onClick={() => {
              setShowHint(true);
              setNeededHelp(true);
            }}
          />
        </div>
      }
      bodyKey={`${isPractice}-${stage}`}
      onClose={onClose}
      status={
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
          {data.map((row) => (
            <div key={row.label}>
              <dt className="text-[11px] leading-tight text-[#5b4d3e]">{row.label}</dt>
              <dd className="font-mono tabular-nums text-xs wide:text-sm font-bold text-[#1d1710]">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      }
      feedback={
        solved ? (
          <FeedbackNote tone="success">
            <strong>Isso mesmo!</strong> {step.explanation}
          </FeedbackNote>
        ) : (
          <>
            {feedback && <FeedbackNote tone="warning">{feedback}</FeedbackNote>}
            {showHint && (
              <FeedbackNote tone="hint">
                <strong>Dica da Dona Raimunda:</strong> {step.hint}
              </FeedbackNote>
            )}
          </>
        )
      }
      footer={
        !solved ? (
          <AnswerOptions
            options={step.options}
            onAnswer={(value) => guarded(() => answerStep(value))}
          />
        ) : (
          <>
            {last && (
              <button
                type="button"
                onClick={guarded(() => {
                  amazonAudio.playClick();
                  setChallenge(solveHold(generateHoldScenario()));
                  setIsPractice(true);
                  goToStage(0);
                })}
                className={plainButton}
              >
                Praticar com outros números
              </button>
            )}
            <button
              type="button"
              onClick={guarded(() => (last ? onContinue() : goToStage(stage + 1)))}
              className={goldButton}
            >
              {last ? 'Ir para a prancheta' : 'Próximo passo'}
            </button>
          </>
        )
      }
    >
      <div className="text-sm font-semibold text-[#1b5e58]">{step.title}</div>
      <p className="text-base font-semibold text-[#1d1710]">{step.question}</p>
      {solved && last ? (
        <p className="text-sm text-[#5b4d3e]">
          Porão planejado. Agora escolha os instrumentos da viagem: eles vão no convés, que tem um
          limite de peso próprio na prancheta.
        </p>
      ) : (
        stage === 0 && (
          <p className="text-sm leading-relaxed text-[#2d241b]">
            A Dona Raimunda separou caixas iguais de coletes e redes para as comunidades. Planeje o
            porão antes de carregar.
          </p>
        )
      )}
    </StoryDialog>
  );
}

/** Fase B · Careiro: três negócios da banca da Dona Raimunda. */
export function FeiraJustaModal({
  gradeBand,
  onRecordAttempt,
  onComplete,
  onClose,
}: {
  gradeBand: GradeBand;
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onComplete: () => void;
  onClose: () => void;
}) {
  const deals = useMemo(() => generateFeiraJustaDeals(gradeBand), [gradeBand]);
  const [stage, setStage] = useState(0);
  const [placed, setPlaced] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrong, setWrong] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const { arm, guarded } = useDoubleTapGuard();
  const deal = deals[stage];
  const last = stage === deals.length - 1;
  const allPlaced = placed >= deal.objetos;

  const next = () => {
    if (last) {
      onComplete();
      return;
    }
    arm();
    setStage(stage + 1);
    setPlaced(0);
    setSolved(false);
    setWrong(0);
    setShowHint(false);
  };

  const answer = (value: number) => {
    const correct = value === deal.answer;
    onRecordAttempt(correct, showHint);
    if (correct) {
      amazonAudio.playCorrect();
      arm();
      setSolved(true);
    } else {
      amazonAudio.playWrong();
      setWrong(wrong + 1);
      setShowHint(true);
    }
  };

  // Objects first, then the answers, then the way forward.
  const footer = solved ? (
    <button type="button" onClick={guarded(next)} className={goldButton}>
      {last ? 'Entendi! Fechar a banca' : 'Entendi! Próximo negócio'}
    </button>
  ) : allPlaced ? (
    <AnswerOptions
      options={deal.options}
      format={(value) => (deal.unit === 'R$' ? `R$ ${value}` : `${value} ${deal.unit}`)}
      onAnswer={(value) => guarded(() => answer(value))}
    />
  ) : (
    <button
      type="button"
      onClick={() => {
        amazonAudio.playClick();
        // The last object brings the answers to this same spot.
        if (placed + 1 >= deal.objetos) arm();
        setPlaced((p) => Math.min(deal.objetos, p + 1));
      }}
      className={greenButton}
    >
      Colocar {deal.objetoLabel} na banca ({placed + 1}ª)
    </button>
  );

  return (
    <StoryDialog
      title="A feira justa da Dona Raimunda"
      eyebrow="Careiro da Várzea · Farol 3 de 6"
      headerAside={<StageCount current={stage + 1} total={deals.length} />}
      bodyKey={String(stage)}
      onClose={onClose}
      feedback={
        solved ? (
          <FeedbackNote tone="success">
            <strong>Conta certa!</strong> {deal.explanation}
          </FeedbackNote>
        ) : (
          <>
            {wrong > 0 && (
              <FeedbackNote tone="error">
                Quase lá! Confira os dados da banca e tente de novo — sem vergonha, feira boa
                confere a conta.
              </FeedbackNote>
            )}
            {showHint && (
              <FeedbackNote tone="hint">
                <strong>Dica da Dona Raimunda:</strong> {deal.hint}
              </FeedbackNote>
            )}
          </>
        )
      }
      footer={footer}
    >
      <div className="text-sm font-semibold text-[#1b5e58]">{deal.titulo}</div>
      <p className="text-base leading-relaxed text-[#2d241b]">{deal.prompt}</p>

      {/* Manipular antes de responder: colocar os objetos na banca */}
      <div className="p-3 wide:p-4 rounded-xl bg-[#ede3cf] border border-[#241d15]/12 space-y-2">
        {deal.objetos > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 wide:gap-2" aria-live="polite">
            {Array.from({ length: deal.objetos }, (_, i) => (
              <span
                key={i}
                className={`text-3xl wide:text-4xl transition-opacity ${i < placed ? 'opacity-100' : 'opacity-25'}`}
                aria-hidden="true"
              >
                {deal.emoji}
              </span>
            ))}
            <span className="ml-1 font-mono tabular-nums font-bold text-[#143329]">
              {placed} de {deal.objetos} {deal.itemName}
            </span>
          </div>
        )}
        {allPlaced && (
          <div className="text-center font-mono tabular-nums text-xl font-bold text-[#1d1710]">
            {deal.equacao}
          </div>
        )}
      </div>
    </StoryDialog>
  );
}

/** O Acelino volta em Careiro, querendo a banca sem pesar. */
export function AcelinoCareiroModal({ coins, onResolve }: AcelinoModalProps) {
  return (
    <AcelinoChoiceDialog
      title="O Seu Acelino voltou!"
      offer={
        <>
          “Denis, campeão da feira! Compro a banca inteira agora, sem pesar nada, e te pago{' '}
          <strong>R$ 120 na hora</strong>. Pesar é coisa de gente devagar. Só desta vez!”
        </>
      }
      situation="A banca acabou de vender pesado e justo. O que você faz?"
      shortcutLabel="Aceitar o atalho (+R$ 120 agora)"
      refuseLabel="Não, obrigado. Aqui se pesa e se conta"
      shortcutEmoji="🧺"
      finishLabel="Acender o Farol de Careiro"
      resolve={(choice) => resolveAcelinoCareiroChoice(choice, coins)}
      onResolve={onResolve}
    />
  );
}

export function FarolCareiroModal(props: FarolModalProps) {
  return (
    <LighthouseDialog
      {...props}
      title="O Farol de Careiro acendeu!"
      continueLabel="Navegar para Novo Airão"
      progress={
        <>
          Faróis acesos: <strong>3 de 6</strong> · A cheia vem em <strong>4 dias</strong>.
          <br />
          Próximo farol: <strong>Novo Airão e Anavilhanas</strong>, o tempo do peixe com a Iara.
        </>
      }
    >
      Você achou o preço certo de cada negócio e um lucro justo. A feira vende pesado e contado de
      novo. Nova página no seu Atlas: <strong>As Terras de Várzea do Careiro</strong>.
    </LighthouseDialog>
  );
}

/** Fase B · Novo Airão: medir, conferir o calendário e decidir com a Iara. */
export function IaraDefesoModal({
  gradeBand,
  onRecordAttempt,
  onComplete,
  onClose,
}: {
  gradeBand: GradeBand;
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onComplete: (releasedCount: number, rewardCoins: number) => void;
  onClose: () => void;
}) {
  const cases = useMemo(() => generateIaraFishCases(gradeBand), [gradeBand]);
  const [stage, setStage] = useState(0);
  const [step, setStep] = useState<'decidir' | 'conta' | 'explicacao'>('decidir');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [released, setReleased] = useState(0);
  const [rewardCoins, setRewardCoins] = useState(0);
  const { arm, guarded } = useDoubleTapGuard();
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
    arm();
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
      setFeedback(`Quase lá! ${fish.mathHint}`);
      return;
    }
    amazonAudio.playCorrect();
    arm();
    setFeedback(null);
    setStep('explicacao');
  };

  const next = () => {
    if (last) {
      onComplete(released, rewardCoins);
      return;
    }
    arm();
    setStage(stage + 1);
    setStep('decidir');
    setFeedback(null);
  };

  return (
    <StoryDialog
      title="O tempo do peixe com a Iara"
      eyebrow="Novo Airão e Anavilhanas · Farol 4 de 6"
      headerAside={<StageCount current={stage + 1} total={cases.length} />}
      bodyKey={`${stage}-${step}`}
      onClose={onClose}
      status={
        /* Régua visual: tamanho do peixe contra o mínimo da espécie */
        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm font-semibold text-[#2d241b]">
            <span>Ele mede {fish.sizeCm} cm</span>
            <span>Mínimo: {fish.minSizeCm} cm</span>
          </div>
          <div className="relative h-4 wide:h-6 rounded-full bg-[#143329]/15 overflow-hidden">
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
        </div>
      }
      feedback={
        <>
          {feedback && <FeedbackNote tone="error">{feedback}</FeedbackNote>}
          {step === 'conta' && (
            <FeedbackNote tone="hint">
              {fish.decisionExplanation}
              {fish.correctDecision === 'soltar' &&
                ` Soltura recompensada: +R$ ${fish.releaseRewardCoins} e selo de Guardião das Águas.`}
            </FeedbackNote>
          )}
          {step === 'explicacao' && (
            <FeedbackNote tone="success">
              <strong>Conta certa!</strong> {fish.mathExplanation}
            </FeedbackNote>
          )}
        </>
      }
      footer={
        step === 'decidir' ? (
          <>
            <button type="button" onClick={guarded(() => decide('soltar'))} className={greenButton}>
              Soltar com cuidado
            </button>
            <button type="button" onClick={guarded(() => decide('ficar'))} className={plainButton}>
              Ficar com ele
            </button>
          </>
        ) : step === 'conta' ? (
          <AnswerOptions
            options={fish.mathOptions}
            format={(value) => (fish.mathUnit === '%' ? `${value}%` : `${value} ${fish.mathUnit}`)}
            onAnswer={(value) => guarded(() => answerMath(value))}
          />
        ) : (
          <button type="button" onClick={guarded(next)} className={goldButton}>
            {last ? 'Entendi! Acender o farol' : 'Entendi! Próximo peixe'}
          </button>
        )
      }
    >
      <div className="flex items-center gap-3">
        <span className="text-5xl" aria-hidden="true">
          {fish.emoji}
        </span>
        <div>
          <div className="text-lg font-bold text-[#1d1710]">{fish.name}</div>
          <p className="text-base text-[#2d241b]">
            {step === 'decidir' ? (
              <>
                A Iara pergunta: <strong>esse peixe volta para o rio ou fica com você?</strong>
              </>
            ) : (
              <strong>{fish.mathQuestion}</strong>
            )}
          </p>
        </div>
      </div>

      {/* Calendário: meses de defeso marcados */}
      <div className="space-y-1.5">
        <div className="text-sm font-semibold text-[#1b5e58]">
          Calendário do Atlas: {MESES_DO_ANO[fish.month - 1]}
        </div>
        <div className="grid grid-cols-6 gap-1" aria-label="Calendário do defeso">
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
    </StoryDialog>
  );
}

export function FarolNovoAiraoModal({
  releasedCount,
  ...props
}: FarolModalProps & { releasedCount: number }) {
  return (
    <LighthouseDialog
      {...props}
      title="O Farol de Novo Airão acendeu!"
      continueLabel="Continuar navegando"
      progress={
        <>
          Faróis acesos: <strong>4 de 6</strong> · A cheia vem em <strong>3 dias</strong>.
          <br />
          Próximo farol: <strong>Itacoatiara</strong>, rota, relógio e combustível com o Curupira.
        </>
      }
    >
      Você mediu na régua, conferiu o calendário e soltou {releasedCount} peixes para crescer e
      reproduzir. A Iara cantou baixinho entre as ilhas. Nova página no seu Atlas:{' '}
      <strong>O Boto-Cor-de-Rosa de Novo Airão</strong>.
    </LighthouseDialog>
  );
}

/**
 * Fluxo de contas da Fase C: ler o plano, responder, explicação fica até tocar.
 * Returns the pieces for the dialog slots, so answers and feedback stay pinned.
 */
function useChallengeSteps({
  challenges,
  icons,
  onRecordAttempt,
  onComplete,
  completeLabel,
  nextLabel = 'Entendi! Próximo plano',
  wrongText = 'Quase lá! Confira o plano e tente de novo — errar aqui é barato, no rio é que custa.',
}: {
  challenges: Array<RotaChallenge | FestaChallenge | LockChallenge>;
  icons: string[];
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onComplete: () => void;
  completeLabel: string;
  nextLabel?: string;
  wrongText?: string;
}) {
  const [stage, setStage] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrong, setWrong] = useState(0);
  const [showHint, setShowHint] = useState(false);
  // The first answers may take the place of the button that opened the calculation.
  const { arm, guarded } = useDoubleTapGuard({ armedOnMount: true });
  const challenge = challenges[stage];
  const last = stage === challenges.length - 1;

  const next = () => {
    if (last) {
      onComplete();
      return;
    }
    arm();
    setStage(stage + 1);
    setSolved(false);
    setWrong(0);
    setShowHint(false);
  };

  const answer = (value: number) => {
    const correct = value === challenge.answer;
    onRecordAttempt(correct, showHint);
    if (correct) {
      amazonAudio.playCorrect();
      arm();
      setSolved(true);
    } else {
      amazonAudio.playWrong();
      setWrong(wrong + 1);
      setShowHint(true);
    }
  };

  return {
    stage,
    solved,
    progress: <StageCount current={stage + 1} total={challenges.length} />,
    body: (
      <>
        <div className="flex items-center gap-2 text-sm font-semibold text-[#1b5e58]">
          <span className="text-3xl" aria-hidden="true">
            {icons[stage]}
          </span>
          {challenge.titulo}
        </div>
        <p className="text-base leading-relaxed text-[#2d241b]">{challenge.prompt}</p>
        <div className="p-3 rounded-xl bg-[#ede3cf] border border-[#241d15]/12 text-center font-mono tabular-nums text-lg wide:text-xl font-bold text-[#1d1710]">
          {challenge.equacao}
        </div>
      </>
    ),
    feedback: solved ? (
      <FeedbackNote tone="success">
        <strong>Conta certa!</strong> {challenge.explanation}
      </FeedbackNote>
    ) : (
      <>
        {wrong > 0 && <FeedbackNote tone="error">{wrongText}</FeedbackNote>}
        {showHint && (
          <FeedbackNote tone="hint">
            <strong>Dica:</strong> {challenge.hint}
          </FeedbackNote>
        )}
      </>
    ),
    footer: solved ? (
      <button type="button" onClick={guarded(next)} className={goldButton}>
        {last ? completeLabel : nextLabel}
      </button>
    ) : (
      <AnswerOptions
        options={challenge.options}
        format={(value) => `${value} ${challenge.unit}`}
        onAnswer={(value) => guarded(() => answer(value))}
      />
    ),
  };
}

const ITACOATIARA_EYEBROW = 'Itacoatiara · Farol 5 de 6';

const ITACOATIARA_ARRIVAL = [
  {
    emoji: '🪨🗼',
    title: 'Chegada a Itacoatiara',
    text: 'O nome vem do tupi e quer dizer “pedra pintada”. No trapiche, a enfermeira Jacira acena: “O farol apagou, e o remédio do Uatumã precisa sair antes da chuva!”',
    next: 'Quem conhece o caminho?',
  },
  {
    emoji: '👣🌿',
    title: 'O Curupira aparece',
    text: '“A Veloz do Rio quer chegar primeiro, sem medir nada. Eu embaralho as pegadas de quem corta caminho. Planeje a rota, e eu te mostro a saída.”',
    next: 'Planejar a rota',
  },
];

interface RotaCurupiraProps {
  gradeBand: GradeBand;
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onComplete: () => void;
  onClose: () => void;
}

/** Itacoatiara: a short arrival, then the route plan. */
export function RotaCurupiraModal(props: RotaCurupiraProps) {
  const [step, setStep] = useState(0);
  // It opens by itself while the player is steering, so the first tap may not be meant for it.
  const { arm, guarded } = useDoubleTapGuard({ armedOnMount: true });

  if (step >= ITACOATIARA_ARRIVAL.length) return <RotaCurupiraPlan {...props} />;
  const { emoji, title, text, next } = ITACOATIARA_ARRIVAL[step];
  return (
    <StoryDialog
      title={title}
      eyebrow={ITACOATIARA_EYEBROW}
      headerAside={<StageCount current={step + 1} total={ITACOATIARA_ARRIVAL.length} />}
      bodyKey={`arrival-${step}`}
      onClose={props.onClose}
      footer={
        <button
          type="button"
          onClick={guarded(() => {
            amazonAudio.playClick();
            arm();
            setStep(step + 1);
          })}
          className={goldButton}
        >
          {next}
        </button>
      }
    >
      <BigEmoji>{emoji}</BigEmoji>
      <p className="text-base leading-relaxed text-[#2d241b]">{text}</p>
    </StoryDialog>
  );
}

/** Plan the route, then read the Curupira's reversed footprints. The chase comes next. */
export function RotaCurupiraPlan({
  gradeBand,
  onRecordAttempt,
  onComplete,
  onClose,
}: RotaCurupiraProps) {
  const challenges = useMemo(() => generateRotaChallenges(gradeBand), [gradeBand]);
  const pegadas = useMemo(() => generatePegadasSequence(), []);
  const [phase, setPhase] = useState<'plan' | 'footprints'>('plan');
  const [pegadaIndex, setPegadaIndex] = useState(0);
  const [missed, setMissed] = useState(false);
  const { arm, guarded } = useDoubleTapGuard();
  const pegada = pegadas[pegadaIndex];
  const steps = useChallengeSteps({
    challenges,
    icons: ['🧭', '⛽', '🗺️', '🚤'],
    onRecordAttempt,
    onComplete: () => {
      arm();
      setPhase('footprints');
    },
    completeLabel: 'Plano pronto! Seguir as pegadas',
  });

  const chooseDirection = (direction: PegadaDirecao) => {
    const next = nextFootprintIndex(pegadas, pegadaIndex, direction);
    const repeated = next === pegadaIndex;
    setMissed(repeated);
    if (repeated) {
      amazonAudio.playWrong();
      return;
    }
    amazonAudio.playCorrect();
    if (next === pegadas.length) onComplete();
    else setPegadaIndex(next);
  };

  const shell = {
    title: 'A rota e o relógio com o Curupira',
    eyebrow: ITACOATIARA_EYEBROW,
    onClose,
  };

  if (phase === 'plan') {
    return (
      <StoryDialog
        {...shell}
        headerAside={steps.progress}
        bodyKey={`plan-${steps.stage}`}
        feedback={steps.feedback}
        footer={steps.footer}
      >
        {steps.body}
      </StoryDialog>
    );
  }

  return (
    <StoryDialog
      {...shell}
      bodyKey="footprints"
      status={
        <div
          className="relative h-7 rounded-full bg-[#143329]/15 overflow-hidden"
          aria-label={`Trilha do Curupira: ${pegadaIndex} de ${pegadas.length} pegadas`}
        >
          <div
            className="h-full bg-[#2a7b58] transition-all"
            style={{ width: `${(pegadaIndex / pegadas.length) * 100}%` }}
          />
          <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-[#1d1710]">
            🛶 Pegada {pegadaIndex + 1} de {pegadas.length}
          </span>
        </div>
      }
      feedback={
        missed && (
          <FeedbackNote tone="error">
            Por aí não! Olhe a mesma pegada e vire para o lado contrário.
          </FeedbackNote>
        )
      }
      footer={
        <>
          <button
            type="button"
            onClick={guarded(() => chooseDirection('esquerda'))}
            className={greenButton}
          >
            ⬅️ Virar à esquerda
          </button>
          <button
            type="button"
            onClick={guarded(() => chooseDirection('direita'))}
            className={greenButton}
          >
            Virar à direita ➡️
          </button>
        </>
      }
    >
      <div className="p-3 rounded-xl bg-[#ede3cf] border border-[#241d15]/12 text-center space-y-1">
        <div className="text-5xl" aria-hidden="true">
          {pegada === 'esquerda' ? '👣⬅️' : '👣➡️'}
        </div>
        <p className="text-base text-[#2d241b]">
          A pegada aponta para a <strong>{pegada}</strong>. Para onde você vira o barco?
        </p>
      </div>
      <p className="text-sm text-[#5b4d3e]">
        Siga as pegadas do Curupira. Os pés dele são virados para trás: a pegada aponta para o lado{' '}
        <strong>contrário</strong> do caminho certo.
      </p>
    </StoryDialog>
  );
}

/** Mandatory: also where a reload in the middle of the chase brings the player back. */
export function ChaseBriefingModal({ onStart }: { onStart: () => void }) {
  const { guarded } = useDoubleTapGuard({ armedOnMount: true });
  const { targetCount, timeLimitSec } = MISSION_PHASES.itacoatiara_chase;
  return (
    <StoryDialog
      title="A Veloz do Rio vem atrás!"
      eyebrow={ITACOATIARA_EYEBROW}
      footer={
        <button type="button" onClick={guarded(onStart)} className={goldButton}>
          Começar a perseguição
        </button>
      }
    >
      <BigEmoji>🚤💨</BigEmoji>
      <p className="text-base leading-relaxed text-[#2d241b]">
        Leve o remédio até a comunidade do Uatumã: são{' '}
        <strong>
          {targetCount} portais em {timeLimitSec} segundos
        </strong>
        . Duas lanchas querem te parar, e o Pulso Sônico afasta as duas.
      </p>
    </StoryDialog>
  );
}

/** Mandatory, with a single way on: the chase restarts and the route plan is not asked again. */
export function ChaseLostModal({
  reason,
  onRetry,
}: {
  reason: 'hull' | 'timer';
  onRetry: () => void;
}) {
  const { guarded } = useDoubleTapGuard({ armedOnMount: true });
  return (
    <StoryDialog
      title={reason === 'hull' ? 'As lanchas te cercaram' : 'A chuva chegou primeiro'}
      footer={
        <button type="button" onClick={guarded(onRetry)} className={goldButton}>
          Voltar ao início da perseguição
        </button>
      }
    >
      <BigEmoji>{reason === 'hull' ? '🚤🛶' : '🌧️🛶'}</BigEmoji>
      <p className="text-base leading-relaxed text-[#2d241b]">
        {reason === 'hull'
          ? 'A Veloz do Rio bateu demais no casco, e o Curupira puxou seu barco de volta para Itacoatiara. O casco está consertado e o plano da rota continua valendo.'
          : 'O tempo acabou antes do Uatumã, e o Curupira guiou seu barco de volta para Itacoatiara. O remédio está seco e o plano da rota continua valendo.'}
      </p>
    </StoryDialog>
  );
}

export function FarolItacoatiaraModal(props: FarolModalProps) {
  const { rewardCoins, rewardRespect } = MISSION_PHASES.itacoatiara_chase;
  return (
    <LighthouseDialog
      {...props}
      title="O Farol de Itacoatiara acendeu!"
      continueLabel="Navegar para Parintins"
      progress={
        <>
          Recompensa:{' '}
          <strong>
            +R$ {rewardCoins} e +{rewardRespect} de Respeito
          </strong>
          .
          <br />
          Faróis acesos: <strong>5 de 6</strong> · A cheia vem em <strong>2 dias</strong>.
          <br />
          Último farol: <strong>Parintins</strong>, repartir a festa entre Garantido e Caprichoso.
        </>
      }
    >
      O remédio chegou ao Uatumã antes da chuva: planejar venceu a pressa. No seu Atlas, leia a
      página <strong>O Curupira e as Pegadas Invertidas</strong>.
    </LighthouseDialog>
  );
}

/** Fase C · Parintins: divisão, área e partilha proporcional entre os bois. */
export function FestaParintinsModal({
  gradeBand,
  onRecordAttempt,
  onComplete,
  onClose,
}: {
  gradeBand: GradeBand;
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onComplete: () => void;
  onClose: () => void;
}) {
  const challenges = useMemo(() => generateFestaChallenges(gradeBand), [gradeBand]);
  const steps = useChallengeSteps({
    challenges,
    icons: ['🧵', '🏟️', '🥪'],
    onRecordAttempt,
    onComplete,
    completeLabel: 'Entendi! A festa está repartida',
  });
  return (
    <StoryDialog
      title="Repartir a festa dos dois bois"
      eyebrow="Parintins · Farol 6 de 6"
      headerAside={steps.progress}
      bodyKey={String(steps.stage)}
      onClose={onClose}
      feedback={steps.feedback}
      footer={steps.footer}
    >
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="px-2 py-1.5 rounded-xl bg-[#f9e1dc] border-2 border-[#c93b2b]/50 text-[#7a1f16]">
          <div className="font-bold">
            <span aria-hidden="true">🐂 </span>Garantido
          </div>
          <div className="text-xs">vermelho e branco</div>
        </div>
        <div className="px-2 py-1.5 rounded-xl bg-[#dcebf9] border-2 border-[#2268b8]/50 text-[#173f6e]">
          <div className="font-bold">
            <span aria-hidden="true">🐂 </span>Caprichoso
          </div>
          <div className="text-xs">azul e preto</div>
        </div>
      </div>
      {steps.stage === 0 && (
        <p className="text-sm leading-relaxed text-[#2d241b]">
          Não há para sobrar: a festa só acontece se as duas torcidas tiverem o que precisam,
          repartido com justiça e o mesmo respeito pelos dois bois.
        </p>
      )}
      {steps.body}
    </StoryDialog>
  );
}

/** O Acelino fecha o arco: quer comprar a festa inteira. */
export function AcelinoParintinsModal({ coins, onResolve }: AcelinoModalProps) {
  return (
    <AcelinoChoiceDialog
      title="O Seu Acelino, pela última vez"
      offer={
        <>
          “Denis, campeão dos faróis! Compro a festa inteira por <strong>R$ 200 agora</strong> e
          cobro ingresso das torcidas. Repartir é coisa de gente devagar. Só desta vez!”
        </>
      }
      situation="Tecido, praça e lanche já estão repartidos com justiça. O que você faz?"
      shortcutLabel="Aceitar o atalho (+R$ 200 agora)"
      refuseLabel="Não, obrigado. A festa é de todo mundo"
      shortcutEmoji="🎭"
      finishLabel="Acender o último farol"
      resolve={(choice) => resolveAcelinoParintinsChoice(choice, coins)}
      onResolve={onResolve}
    />
  );
}

export function FarolParintinsModal(props: FarolModalProps) {
  return (
    <LighthouseDialog
      {...props}
      mandatory
      title="O último farol acendeu!"
      emoji="🗼🎉"
      continueLabel="Voltar a Manaus na cheia"
      progress={
        <>
          Faróis acesos: <strong>6 de 6</strong> · A cheia chegou e as comunidades estão prontas.
          <br />
          Falta abrir a <strong>trava do Atlas</strong>, em Manaus.
        </>
      }
    >
      Garantido e Caprichoso entraram na praça, vermelho e azul, com tudo repartido. Você dividiu,
      mediu a área e repartiu na proporção: igual e justo nem sempre são a mesma conta. Nova página
      no seu Atlas: <strong>Parintins e a Ilha Tupinambarana</strong>.
    </LighthouseDialog>
  );
}

const LOCK_TITLE = 'A trava do Atlas';
const LOCK_EYEBROW = 'Manaus · Seis faróis acesos';

interface FinalLockTurnsProps {
  gradeBand: GradeBand;
  onRecordAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onOpened: () => void;
  onFlooded: (missedExplanation: string) => void;
  onClose: () => void;
}

/** Manaus, after the sixth lighthouse: the last calculation before the ending. */
export function FinalLockModal(props: Omit<FinalLockTurnsProps, 'onFlooded'>) {
  const [phase, setPhase] = useState<'intro' | 'turning' | 'flooded'>('intro');
  const [missedExplanation, setMissedExplanation] = useState('');
  const { guarded } = useDoubleTapGuard({ armedOnMount: true });

  if (phase === 'turning') {
    // Mounted again on every try: back to the first turn, with new numbers.
    return (
      <FinalLockTurns
        {...props}
        onFlooded={(explanation) => {
          setMissedExplanation(explanation);
          setPhase('flooded');
        }}
      />
    );
  }
  if (phase === 'flooded') {
    return (
      <FinalLockFlooded
        missedExplanation={missedExplanation}
        onRetry={() => setPhase('turning')}
        onClose={props.onClose}
      />
    );
  }
  return (
    <StoryDialog
      title={LOCK_TITLE}
      eyebrow={LOCK_EYEBROW}
      onClose={props.onClose}
      footer={
        <button
          type="button"
          onClick={guarded(() => {
            amazonAudio.playClick();
            setPhase('turning');
          })}
          className={goldButton}
        >
          Girar a trava
        </button>
      }
    >
      <BigEmoji>🔒📖</BigEmoji>
      <p className="text-base leading-relaxed text-[#2d241b]">
        A última página abre com três voltas, e cada volta junta o que dois faróis ensinaram. A água
        está subindo: com <strong>{LOCK_FLOOD_MARKS} erros</strong>, a trava volta ao início.
      </p>
    </StoryDialog>
  );
}

/** One try at the lock: three turns, and the water rises with every mistake. */
export function FinalLockTurns({
  gradeBand,
  onRecordAttempt,
  onOpened,
  onFlooded,
  onClose,
}: FinalLockTurnsProps) {
  const challenges = useMemo(() => generateFinalLock(gradeBand), [gradeBand]);
  const [mistakes, setMistakes] = useState(0);
  const steps = useChallengeSteps({
    challenges,
    icons: ['📦', '🐟', '⛽'],
    onRecordAttempt: (wasCorrect, usedHint) => {
      onRecordAttempt(wasCorrect, usedHint);
      if (wasCorrect) return;
      setMistakes(mistakes + 1);
      if (isLockFlooded(mistakes + 1)) onFlooded(challenges[steps.stage].explanation);
    },
    onComplete: onOpened,
    completeLabel: 'Abrir a última página',
    nextLabel: 'Entendi! Próxima volta',
    wrongText: 'A água subiu uma marca. Releia os dados com calma e tente de novo.',
  });
  const lit = (steps.stage + (steps.solved ? 1 : 0)) * LIGHTHOUSES_PER_TURN;

  return (
    <StoryDialog
      title={LOCK_TITLE}
      eyebrow={LOCK_EYEBROW}
      headerAside={steps.progress}
      bodyKey={String(steps.stage)}
      onClose={onClose}
      status={
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm font-semibold text-[#2d241b]">
          <span role="img" aria-label={`Luzes na trava: ${lit} de ${FAROIS_DA_ROTA.length}`}>
            {FAROIS_DA_ROTA.map((_, i) => (i < lit ? '🗼' : '🔒')).join(' ')}
          </span>
          <span>
            <span aria-hidden="true">🌊 </span>Água: {mistakes} de {LOCK_FLOOD_MARKS} marcas
          </span>
        </div>
      }
      feedback={steps.feedback}
      footer={steps.footer}
    >
      {steps.body}
    </StoryDialog>
  );
}

/** The water reached the lock: only the lock restarts, never the lighthouses. */
export function FinalLockFlooded({
  missedExplanation,
  onRetry,
  onClose,
}: {
  missedExplanation: string;
  onRetry: () => void;
  onClose: () => void;
}) {
  const { guarded } = useDoubleTapGuard({ armedOnMount: true });
  return (
    <StoryDialog
      title="A água alcançou a trava"
      eyebrow={LOCK_EYEBROW}
      onClose={onClose}
      feedback={
        <FeedbackNote tone="hint">
          <strong>A conta era assim:</strong> {missedExplanation}
        </FeedbackNote>
      }
      footer={
        <button type="button" onClick={guarded(onRetry)} className={goldButton}>
          Voltar ao início da trava
        </button>
      }
    >
      <BigEmoji>🌊🔒</BigEmoji>
      <p className="text-base leading-relaxed text-[#2d241b]">
        A trava voltou à primeira volta, com números novos. Os seis faróis continuam acesos, e
        nenhuma conta deles se repete.
      </p>
    </StoryDialog>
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
    <StoryDialog
      title="Manaus na cheia, faróis acesos"
      footer={
        <button type="button" onClick={onRioLivre} className={goldButton}>
          Entrar no Rio Livre
        </button>
      }
    >
      <BigEmoji>🌅📖</BigEmoji>
      <LighthouseList iconFor={() => '🗼✨'} />
      <div className="p-3 wide:p-4 rounded-xl bg-[#fbf7ee] border-2 border-[#e5a93c] space-y-2">
        <div className="text-xs font-semibold text-[#7b5d33]">
          A trava abriu: a última página do Atlas, escrita por Denis
        </div>
        {pagina.map((linha) => (
          <p key={linha} className="text-base leading-relaxed text-[#2d241b]">
            {linha}
          </p>
        ))}
      </div>
      <p className="text-base leading-relaxed text-[#2d241b]">
        O avô ouviu a rota inteira da varanda e sorriu: o rio se lê porto a porto — e agora você
        sabe ler. A história terminou, o mundo continua.
      </p>
    </StoryDialog>
  );
}

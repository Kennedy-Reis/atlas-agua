import { useState } from 'react';
import { amazonAudio } from '../audio/amazonAudio';
import {
  FAROIS_DA_ROTA,
  resolveAcelinoChoice,
  type AcelinoOutcome,
} from '../game/storyLogic';

/**
 * Telas da história (Fase A): abertura com o Atlas do avô, a escolha diante
 * do Seu Acelino e a celebração do farol aceso. Texto curto, botões grandes,
 * tudo dentro da tela em 412/390.
 */

const shell =
  'fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-[#081713]/75 p-3 sm:p-4';
const card =
  'w-full max-w-md max-h-[92dvh] overflow-y-auto journal-scroll rounded-2xl bg-[#f6efe2] text-[#241d15] border-2 border-[#e5a93c] shadow-2xl p-5 sm:p-6 space-y-4';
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

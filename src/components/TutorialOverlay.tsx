import { useState } from 'react';
import { ModalShell } from './ModalShell';

interface TutorialOverlayProps {
  onDone: () => void;
}

const STEPS = [
  {
    emoji: '🛶',
    title: 'Acenda os faróis do rio',
    text: 'Você é o Denis. Com o Atlas do avô Samuel, navegue porto a porto e reacenda os faróis antes da grande cheia, em 7 dias.',
  },
  {
    emoji: '👆',
    title: 'Como se mover',
    text: 'No celular, empurre o círculo amarelo para andar e navegar, e segure TURBO para ir mais rápido. No computador, use WASD ou as setas. Arraste a tela para olhar em volta.',
  },
  {
    emoji: '🐟',
    title: 'Pesque, negocie, aprenda',
    text: 'Pesque respeitando o defeso e o tamanho mínimo, solte o peixe pequeno para ganhar respeito, e venda na feira de cada porto. A conta da feira é a conta de verdade!',
  },
  {
    emoji: '🦎',
    title: 'A conta nasce da viagem',
    text: 'Carregar pede soma. Medir o rio pede comparação. Vender pede troco. Nenhuma conta solta: o número aparece porque o barco precisa.',
  },
];

/** Tutorial curto e jogável de entrada: 4 cartões grandes, linguagem de criança. */
export function TutorialOverlay({ onDone }: TutorialOverlayProps) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <ModalShell
      title={current.title}
      eyebrow="Como jogar"
      headerAside={
        <span className="font-mono tabular-nums text-sm text-[#6a5944]">
          {step + 1} / {STEPS.length}
        </span>
      }
      onClose={onDone}
      bodyKey={String(step)}
      panelClassName="max-w-2xl wide:max-w-md border-2 border-[#e5a93c]"
      backdropClassName="bg-[#081713]/70"
      footer={
        <>
          <button
            type="button"
            onClick={onDone}
            className="min-h-[48px] px-5 rounded-lg bg-[#e6dac3] text-[#241d15] text-sm font-semibold hover:bg-[#dacab0] cursor-pointer"
          >
            Pular
          </button>
          <button
            type="button"
            onClick={() => (last ? onDone() : setStep(step + 1))}
            className="min-h-[48px] flex-1 px-5 rounded-lg bg-[#e5a93c] text-[#142019] font-bold text-base hover:bg-[#f0ba52] cursor-pointer"
          >
            {last ? 'Começar a aventura!' : 'Próximo'}
          </button>
        </>
      }
    >
      <div className="space-y-3 text-center">
        <div className="text-5xl wide:text-6xl" aria-hidden="true">
          {current.emoji}
        </div>
        <p className="text-base leading-relaxed text-[#2d241b]">{current.text}</p>
      </div>
    </ModalShell>
  );
}

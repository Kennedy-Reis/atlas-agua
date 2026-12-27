import { useState } from 'react';

interface TutorialOverlayProps {
  onDone: () => void;
}

const STEPS = [
  {
    emoji: '🛶',
    title: 'Você é o capitão do rio',
    text: 'Navegue de barco entre os portos da Amazônia: Manaus, Careiro da Várzea, Novo Airão e Parintins. Cada porto novo abre um trecho novo do rio.',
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
    title: 'Guardiões e matemática',
    text: 'Cobra Grande, Curupira e Iara guardam selos. Para passar, você resolve contas dentro da aventura: carga do barco, rota, combustível e orçamento.',
  },
];

/** Tutorial curto e jogável de entrada: 4 cartões grandes, linguagem de criança. */
export function TutorialOverlay({ onDone }: TutorialOverlayProps) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-[#081713]/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Como jogar"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#102921] border-2 border-[#e5a93c]/60 shadow-2xl p-6 text-center space-y-4">
        <div className="text-6xl" aria-hidden="true">
          {current.emoji}
        </div>
        <h2
          className="text-2xl font-bold text-[#f6efe2]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {current.title}
        </h2>
        <p className="text-base leading-relaxed text-[#e8dec9]">{current.text}</p>
        <div className="flex items-center justify-center gap-2" aria-hidden="true">
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={`w-2.5 h-2.5 rounded-full ${i === step ? 'bg-[#e5a93c]' : 'bg-[#f6efe2]/30'}`}
            />
          ))}
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onDone}
            className="min-h-[52px] px-5 rounded-lg bg-[#17382d] border border-[#f6efe2]/25 text-[#f6efe2] font-semibold cursor-pointer"
          >
            Pular
          </button>
          <button
            type="button"
            onClick={() => (last ? onDone() : setStep(step + 1))}
            className="min-h-[52px] flex-1 px-5 rounded-lg bg-[#e5a93c] text-[#142019] font-bold text-base cursor-pointer"
          >
            {last ? 'Começar a aventura!' : 'Próximo'}
          </button>
        </div>
      </div>
    </div>
  );
}

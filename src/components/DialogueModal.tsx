import { useState } from 'react';
import { DIALOGUES } from '../data/worldData';
import { canOpenFinalLock } from '../game/finalLockLogic';
import type { DialogueActionType, GuardianSealId, StoryState } from '../types/game';
import { ModalShell } from './ModalShell';

interface StoryTalk {
  lines: string[];
  /** Omitted when the next step is somewhere else. */
  actionType?: DialogueActionType;
  actionLabel?: string;
}

/** What a character says when the story is waiting for something; null for the usual lines. */
function getStoryTalk(speakerId: string, story: StoryState | undefined): StoryTalk | null {
  if (!story) return null;
  // Fase B: depois do Encontro, Careiro é a feira justa; depois da feira,
  // Novo Airão é o tempo do peixe com a Iara.
  if (speakerId === 'seu_raimundo' && story.farolEncontroAceso && !story.farolCareiroAceso) {
    return {
      lines: [
        'O Farol do Encontro está aceso, Denis! Agora o farol daqui é o da feira: preço sem peso e peso sem preço apagaram o combinado.',
        'A Dona Raimunda veio organizar a banca com você: multiplicar, dar troco certo e lucrar justo. E cuidado: o Seu Acelino anda rondando a feira…',
      ],
      actionType: 'feira_justa',
      actionLabel: 'Organizar a feira justa',
    };
  }
  if (speakerId === 'mestre_joaquim' && story.farolCareiroAceso && !story.farolNovoAiraoAceso) {
    return {
      lines: [
        'O Farol de Careiro acendeu, Denis! Aqui em Novo Airão o farol apagou porque pescaram no defeso, sem medir e sem esperar.',
        'A Iara guarda o tempo do peixe entre as ilhas de Anavilhanas. Meça na régua, confira o calendário e decida: soltar ou ficar.',
      ],
      actionType: 'iara_defeso',
      actionLabel: 'Aprender o tempo do peixe com a Iara',
    };
  }
  // Itacoatiara has no port to walk in: the ports on each side point to it.
  if (story.farolNovoAiraoAceso && !story.farolItacoatiaraAceso) {
    if (speakerId === 'mestre_joaquim') {
      return {
        lines: [
          'O farol daqui está aceso, Denis! O próximo é o de Itacoatiara: desça o rio, passe por Manaus e siga o feixe dourado.',
          'O Curupira espera lá com a rota do Uatumã. Ele só mostra a saída a quem planeja antes de acelerar.',
        ],
      };
    }
    if (speakerId === 'cantadora_iracema') {
      return {
        lines: [
          'A festa espera por você, Denis, mas falta um farol no caminho: o de Itacoatiara, entre Manaus e Parintins. Siga o feixe dourado e volte com ele aceso!',
        ],
      };
    }
  }
  if (
    speakerId === 'cantadora_iracema' &&
    story.farolItacoatiaraAceso &&
    !story.farolParintinsAceso
  ) {
    return {
      lines: [
        'Vi daqui a luz de Itacoatiara, Denis! Só falta o farol de Parintins, e ele acende quando a festa é repartida com justiça entre Garantido e Caprichoso.',
      ],
      actionType: 'guardian_puzzle',
      actionLabel: 'Repartir a festa dos dois bois',
    };
  }
  if (speakerId === 'dona_raimunda' && canOpenFinalLock(story)) {
    return {
      lines: [
        'Os seis faróis estão acesos, meu neto! Só a trava do seu avô ainda prende a última página do Atlas. Ela gira com o que cada farol te ensinou.',
      ],
      actionType: 'final_lock',
      actionLabel: 'Abrir a trava do Atlas',
    };
  }
  return null;
}

interface DialogueModalProps {
  speakerId: string;
  seals: Record<GuardianSealId, boolean>;
  story?: StoryState;
  onClose: () => void;
  onTriggerAction: (actionType: DialogueActionType, municipality: GuardianSealId) => void;
}

export function DialogueModal({
  speakerId,
  seals,
  story,
  onClose,
  onTriggerAction,
}: DialogueModalProps) {
  const speaker = DIALOGUES[speakerId];
  const [lineIndex, setLineIndex] = useState(0);

  if (!speaker) return null;

  const sealDone = seals[speaker.municipality];
  const storyTalk = getStoryTalk(speakerId, story);
  const lines = storyTalk?.lines ?? (sealDone ? speaker.afterSealLines : speaker.greeting);
  const { actionType, actionLabel } = storyTalk ?? speaker;
  const isLastLine = lineIndex >= lines.length - 1;

  return (
    <ModalShell
      title={speaker.name}
      eyebrow={speaker.role}
      onClose={onClose}
      closeOnBackdrop
      bodyKey={String(lineIndex)}
      placement="bottom"
      panelClassName="max-w-2xl border border-[#c9b796]"
      backdropClassName="bg-[#071410]/45"
      footer={
        <>
          <div className="mr-auto text-xs font-mono tabular-nums text-[#7a6953]">
            Diálogo {lineIndex + 1} / {lines.length}
          </div>
          {!isLastLine ? (
            <button
              type="button"
              onClick={() => setLineIndex((i) => Math.min(lines.length - 1, i + 1))}
              className="min-h-[48px] px-5 rounded-lg bg-[#143329] text-[#f6efe2] text-sm font-semibold hover:bg-[#1c4639] transition-colors cursor-pointer whitespace-nowrap"
            >
              Continuar
            </button>
          ) : (
            <>
              {sealDone && speaker.municipality !== 'manaus' && (
                <button
                  type="button"
                  onClick={() => onTriggerAction('refuel', speaker.municipality)}
                  className="min-h-[48px] px-4 rounded-lg bg-[#e9dec8] text-[#241d15] text-sm font-medium hover:bg-[#dfd0b3] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Reabastecer Barco
                </button>
              )}
              {actionType && actionLabel && (
                <button
                  type="button"
                  onClick={() => onTriggerAction(actionType, speaker.municipality)}
                  className="min-h-[48px] px-5 py-1.5 rounded-lg bg-[#e5a93c] text-[#17211a] text-sm font-semibold hover:bg-[#f0ba52] transition-colors cursor-pointer"
                >
                  {actionLabel}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] px-4 rounded-lg bg-[#143329] text-[#f6efe2] text-sm font-medium hover:bg-[#1c4639] transition-colors cursor-pointer whitespace-nowrap"
              >
                Voltar à Ilha
              </button>
            </>
          )}
        </>
      }
    >
      <p className="text-base leading-relaxed text-[#2d241b] min-h-[4.5rem]">{lines[lineIndex]}</p>
    </ModalShell>
  );
}

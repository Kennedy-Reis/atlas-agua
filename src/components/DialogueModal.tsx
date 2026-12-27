import { useState } from 'react';
import { DIALOGUES } from '../data/worldData';
import { canOpenFinalLock } from '../game/finalLockLogic';
import type { DialogueActionType, GuardianSealId, StoryState } from '../types/game';
import { ModalShell } from './ModalShell';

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
  // Fase B: depois do Encontro, Careiro é a feira justa; depois da feira,
  // Novo Airão é o tempo do peixe com a Iara.
  const feiraPendente = Boolean(
    speakerId === 'seu_raimundo' && story?.farolEncontroAceso && !story.farolCareiroAceso,
  );
  const iaraPendente = Boolean(
    speakerId === 'mestre_joaquim' && story?.farolCareiroAceso && !story.farolNovoAiraoAceso,
  );
  const finalLockWaiting = speakerId === 'dona_raimunda' && canOpenFinalLock(story);
  const lines = feiraPendente
    ? [
        'O Farol do Encontro está aceso, Denis! Agora o farol daqui é o da feira: preço sem peso e peso sem preço apagaram o combinado.',
        'A Dona Raimunda veio organizar a banca com você: multiplicar, dar troco certo e lucrar justo. E cuidado: o Seu Acelino anda rondando a feira…',
      ]
    : iaraPendente
      ? [
          'O Farol de Careiro acendeu, Denis! Aqui em Novo Airão o farol apagou porque pescaram no defeso, sem medir e sem esperar.',
          'A Iara guarda o tempo do peixe entre as ilhas de Anavilhanas. Meça na régua, confira o calendário e decida: soltar ou ficar.',
        ]
      : finalLockWaiting
        ? [
            'Os seis faróis estão acesos, meu neto! Só a trava do seu avô ainda prende a última página do Atlas. Ela gira com o que cada farol te ensinou.',
          ]
        : sealDone
          ? speaker.afterSealLines
          : speaker.greeting;
  const actionType = feiraPendente
    ? 'feira_justa'
    : iaraPendente
      ? 'iara_defeso'
      : finalLockWaiting
        ? 'final_lock'
        : speaker.actionType;
  const actionLabel = feiraPendente
    ? 'Organizar a feira justa'
    : iaraPendente
      ? 'Aprender o tempo do peixe com a Iara'
      : finalLockWaiting
        ? 'Abrir a trava do Atlas'
        : speaker.actionLabel;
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

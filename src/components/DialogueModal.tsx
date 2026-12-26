import { useState } from 'react';
import { DIALOGUES } from '../data/worldData';
import type { GuardianSealId } from '../types/game';

interface DialogueModalProps {
  speakerId: string;
  seals: Record<GuardianSealId, boolean>;
  onClose: () => void;
  onTriggerAction: (
    actionType: 'boat_prep' | 'guardian_puzzle' | 'refuel' | 'workshop',
    municipality: GuardianSealId,
  ) => void;
}

export function DialogueModal({
  speakerId,
  seals,
  onClose,
  onTriggerAction,
}: DialogueModalProps) {
  const speaker = DIALOGUES[speakerId];
  const [lineIndex, setLineIndex] = useState(0);

  if (!speaker) return null;

  const sealDone = seals[speaker.municipality];
  const lines = sealDone ? speaker.afterSealLines : speaker.greeting;
  const isLastLine = lineIndex >= lines.length - 1;

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center p-4 md:p-8 bg-[#071410]/45">
      <div className="w-full max-w-2xl bg-[#f6efe2] text-[#241d15] rounded-xl border border-[#c9b796] shadow-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 border-b border-[#241d15]/10 pb-3">
          <div>
            <div className="text-xs font-medium text-[#7b5d33]">{speaker.role}</div>
            <h2
              className="text-xl font-bold text-[#1d1710]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {speaker.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-[#6b5a45] hover:text-[#1d1710] px-2.5 py-1 rounded hover:bg-[#241d15]/5 cursor-pointer"
          >
            Fechar
          </button>
        </div>

        <p className="text-base leading-relaxed text-[#2d241b] min-h-[4.5rem]">
          {lines[lineIndex]}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="text-xs font-mono tabular-nums text-[#7a6953]">
            Diálogo {lineIndex + 1} / {lines.length}
          </div>

          <div className="flex items-center gap-2.5">
            {!isLastLine ? (
              <button
                type="button"
                onClick={() => setLineIndex((i) => Math.min(lines.length - 1, i + 1))}
                className="px-5 py-2.5 rounded-lg bg-[#143329] text-[#f6efe2] text-sm font-semibold hover:bg-[#1c4639] transition-colors cursor-pointer whitespace-nowrap"
              >
                Continuar
              </button>
            ) : (
              <>
                {sealDone && speaker.municipality !== 'manaus' && (
                  <button
                    type="button"
                    onClick={() => onTriggerAction('refuel', speaker.municipality)}
                    className="px-4 py-2.5 rounded-lg bg-[#e9dec8] text-[#241d15] text-sm font-medium hover:bg-[#dfd0b3] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Reabastecer Barco
                  </button>
                )}
                {speaker.actionType && speaker.actionLabel && (
                  <button
                    type="button"
                    onClick={() => onTriggerAction(speaker.actionType!, speaker.municipality)}
                    className="px-5 py-2.5 rounded-lg bg-[#e5a93c] text-[#17211a] text-sm font-semibold hover:bg-[#f0ba52] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {speaker.actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-lg bg-[#143329] text-[#f6efe2] text-sm font-medium hover:bg-[#1c4639] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Voltar à Ilha
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

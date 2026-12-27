import type { ReactNode } from 'react';
import { Lightbulb } from 'lucide-react';

export type FeedbackTone = 'error' | 'warning' | 'hint' | 'success';

const TONE_CLASSES: Record<FeedbackTone, string> = {
  error: 'bg-[#f9e1dc] border-[#c93b2b]/40 text-[#7a1f16]',
  warning: 'bg-[#fbf0d9] border-[#e5a93c]/60 text-[#5a4012]',
  hint: 'bg-[#e6f3ee] border-[#2a7b58]/30 text-[#173f2e]',
  success: 'bg-[#dff5e8] border-[#66c28e] text-[#145938]',
};

/** One message in the feedback slot of ModalShell. */
export function FeedbackNote({ tone, children }: { tone: FeedbackTone; children: ReactNode }) {
  return (
    <div
      data-tone={tone}
      className={`rounded-lg border px-3 py-2 text-sm leading-snug ${TONE_CLASSES[tone]}`}
    >
      {children}
    </div>
  );
}

/** Hint request for the dialog header, so it stays reachable without taking footer space. */
export function HintButton({
  label,
  disabled = false,
  onClick,
}: {
  /** Full accessible name; the visible text is always "Dica". */
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-sm font-semibold text-[#1f6a52] hover:bg-[#241d15]/8 disabled:opacity-45 cursor-pointer disabled:cursor-default"
    >
      <Lightbulb className="h-4 w-4" aria-hidden="true" />
      Dica
    </button>
  );
}

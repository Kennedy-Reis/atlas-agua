import type { LandmarkId } from '../data/manausLandmarks';
import { getLandmark } from '../game/landmarkLogic';
import { ModalShell } from './ModalShell';

/** One short idea about a real place, on a single screen. */
export function LandmarkModal({
  landmarkId,
  onClose,
}: {
  landmarkId: LandmarkId;
  onClose: () => void;
}) {
  const { name, info } = getLandmark(landmarkId);
  return (
    <ModalShell
      title={name}
      eyebrow="Lugares de Manaus"
      onClose={onClose}
      closeOnBackdrop
      placement="bottom"
      panelClassName="max-w-2xl border border-[#c9b796]"
      backdropClassName="bg-[#071410]/45"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] px-5 rounded-lg bg-[#143329] text-[#f6efe2] text-sm font-semibold hover:bg-[#1c4639] transition-colors cursor-pointer whitespace-nowrap"
        >
          Continuar explorando
        </button>
      }
    >
      <p className="text-base leading-relaxed text-[#2d241b]">{info}</p>
    </ModalShell>
  );
}

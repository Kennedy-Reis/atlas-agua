import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { EXPEDITION_ITEMS } from '../data/worldData';
import { getBoatPrepRules } from '../data/mathEngine';
import type { GradeBand } from '../types/game';
import { amazonAudio } from '../audio/amazonAudio';
import { FeedbackNote, HintButton, type FeedbackTone } from './DialogParts';
import { ModalShell } from './ModalShell';

interface BoatPrepModalProps {
  gradeBand: GradeBand;
  adaptiveLevel: 1 | 2 | 3;
  initialSelectedIds: string[];
  onClose: () => void;
  onConfirmExpedition: (
    selectedIds: string[],
    totalWeightKg: number,
    maxCargoKg: number,
    totalCostCoins: number,
    fuelBonus: number,
    usedHint: boolean,
  ) => void;
}

/** Total against its limit, readable by color, bar and text. */
function LimitGauge({
  label,
  total,
  limit,
  unit,
  detail,
}: {
  label: string;
  total: number;
  limit: number;
  unit?: string;
  detail: string;
}) {
  const over = total > limit;
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-xs">
        <span className="font-medium">{label}</span>
        <span
          className={`font-mono tabular-nums text-sm font-bold ${over ? 'text-[#b83227]' : 'text-[#1b6346]'}`}
        >
          {total} / {limit}
          {unit && ` ${unit}`}
        </span>
      </div>
      <div className="my-1 h-2 w-full overflow-hidden rounded-full bg-[#241d15]/12">
        <div
          className={`h-full transition-all duration-200 ${over ? 'bg-[#c93b2b]' : 'bg-[#2a7b58]'}`}
          style={{ width: `${Math.min(100, Math.round((total / limit) * 100))}%` }}
        />
      </div>
      <div className={`text-[11px] leading-tight ${over ? 'font-semibold text-[#b83227]' : 'text-[#5b4d3e]'}`}>
        {detail}
      </div>
    </div>
  );
}

export function BoatPrepModal({
  gradeBand,
  adaptiveLevel,
  initialSelectedIds,
  onClose,
  onConfirmExpedition,
}: BoatPrepModalProps) {
  const rules = useMemo(
    () => getBoatPrepRules(gradeBand, adaptiveLevel),
    [gradeBand, adaptiveLevel],
  );
  const [selected, setSelected] = useState<string[]>(initialSelectedIds);
  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);

  const selectedItems = EXPEDITION_ITEMS.filter((i) => selected.includes(i.id));
  const totalWeight = selectedItems.reduce((acc, i) => acc + i.weightKg, 0);
  const totalCost = selectedItems.reduce((acc, i) => acc + i.cost, 0);
  const fuelBonus = selectedItems.reduce((acc, i) => acc + (i.fuelBonus ?? 0), 0);

  const missingEssential = rules.requiredIds.some((id) => !selected.includes(id));
  const optionalCount = selectedItems.filter((i) => !i.essential).length;

  // Everything that keeps the button disabled is explained right above it.
  const problems: Array<{ tone: FeedbackTone; text: string }> = [];
  if (totalWeight > rules.maxCargoKg) {
    problems.push({
      tone: 'error',
      text: `O barco está sobrecarregado em ${totalWeight - rules.maxCargoKg} kg! Retire algum item pesado para manter a linha d'água segura.`,
    });
  }
  if (totalCost > rules.budget) {
    problems.push({
      tone: 'error',
      text: `Você ultrapassou o orçamento em ${totalCost - rules.budget} moedas. Ajuste as escolhas para manter a expedição economicamente viável.`,
    });
  }
  if (problems.length === 0 && missingEssential) {
    problems.push({
      tone: 'warning',
      text: 'Faltam instrumentos essenciais do Professor Samuel (Bússola Solar, Sonda Hidrométrica e Lanterna de Igapó).',
    });
  } else if (problems.length === 0 && optionalCount < rules.minOptionalCount) {
    problems.push({
      tone: 'warning',
      text:
        rules.minOptionalCount === 1
          ? 'Inclua pelo menos 1 suprimento ou item cultural extra para a viagem entre os municípios.'
          : `Inclua pelo menos ${rules.minOptionalCount} itens extras para a viagem.`,
    });
  } else if (problems.length === 0 && fuelBonus < rules.minFuelBonus) {
    problems.push({
      tone: 'warning',
      text: 'Essa carga cabe, mas ainda dá para levar mais combustível nos mesmos limites. O que você trocaria?',
    });
  }
  const ready = problems.length === 0;

  const toggleItem = (id: string) => {
    amazonAudio.playClick();
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleConfirm = () => {
    if (!ready) return;
    amazonAudio.playGuardianAwaken();
    onConfirmExpedition(
      selected,
      totalWeight,
      rules.maxCargoKg,
      totalCost,
      fuelBonus,
      usedHint,
    );
  };

  return (
    <ModalShell
      title="Some as caixas e acenda o farol"
      eyebrow="Manaus · Farol de Manaus · Carregar sem passar do limite"
      headerAside={
        <HintButton
          label={showHint ? 'Esconder dica do Professor Samuel' : 'Pedir dica do Professor Samuel'}
          onClick={() => {
            setShowHint(!showHint);
            setUsedHint(true);
          }}
        />
      }
      onClose={onClose}
      panelClassName="max-w-4xl border border-[#c9b796]"
      backdropClassName="bg-[#071410]/65"
      status={
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-4 wide:gap-8">
            <LimitGauge
              label="Peso"
              total={totalWeight}
              limit={rules.maxCargoKg}
              unit="kg"
              detail={
                totalWeight > rules.maxCargoKg
                  ? `passou ${totalWeight - rules.maxCargoKg} kg do limite`
                  : `faltam ${rules.maxCargoKg - totalWeight} kg para o limite`
              }
            />
            <LimitGauge
              label="Orçamento"
              total={totalCost}
              limit={rules.budget}
              detail={
                totalCost > rules.budget
                  ? `passou ${totalCost - rules.budget} moedas do limite`
                  : `sobram ${rules.budget - totalCost} moedas`
              }
            />
          </div>
          {/* The weight sum the player is building, box by box */}
          <div className="text-xs wide:text-sm text-[#143329]">
            {selectedItems.length === 0 ? (
              'Toque nas caixas para colocar no barco e veja a soma crescer.'
            ) : (
              <span className="font-mono tabular-nums">
                {selectedItems.map((i) => i.weightKg).join(' + ')} = <strong>{totalWeight} kg</strong>
              </span>
            )}
          </div>
        </div>
      }
      feedback={
        <>
          {ready ? (
            <FeedbackNote tone="success">
              Carga pronta: o peso e a compra cabem nos limites.
            </FeedbackNote>
          ) : (
            problems.map((problem) => (
              <FeedbackNote key={problem.text} tone={problem.tone}>
                {problem.text}
              </FeedbackNote>
            ))
          )}
          {showHint && (
            <FeedbackNote tone="hint">
              <strong>Nota do Professor Samuel:</strong> Os 3 instrumentos essenciais somam juntos{' '}
              <span className="font-mono tabular-nums font-semibold">26 kg</span> e{' '}
              <span className="font-mono tabular-nums font-semibold">50 moedas</span>. Restam{' '}
              <span className="font-mono tabular-nums font-semibold">{rules.maxCargoKg - 26} kg</span> e{' '}
              <span className="font-mono tabular-nums font-semibold">{rules.budget - 50} moedas</span>{' '}
              para escolher suprimentos leves — evite a Âncora Pesada de 28 kg!
            </FeedbackNote>
          )}
        </>
      }
      footer={
        <button
          type="button"
          disabled={!ready}
          onClick={handleConfirm}
          className="min-h-[48px] flex-1 wide:flex-none px-5 rounded-lg bg-[#143329] text-[#f6efe2] text-sm font-semibold hover:bg-[#1e4b3d] transition-colors cursor-pointer disabled:bg-[#d8cbb2] disabled:text-[#6b5a45] disabled:cursor-not-allowed"
        >
          Confirmar carga e acender o farol
        </button>
      }
    >
      <div className="space-y-3">
        <p className="text-xs wide:text-sm text-[#4f4234]">{rules.guidance}</p>

        <div className="grid grid-cols-2 wide:lg:grid-cols-3 gap-2 wide:gap-3">
          {EXPEDITION_ITEMS.map((item) => {
            const isSelected = selected.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleItem(item.id)}
                className={`flex min-h-[64px] flex-col justify-between gap-1 rounded-lg border-2 px-2.5 py-2 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#143329] text-[#f6efe2] border-[#e5a93c]'
                    : 'bg-[#fbf7ee] text-[#241d15] border-[#241d15]/14 hover:border-[#241d15]/35'
                }`}
              >
                <span className="flex items-start justify-between gap-1.5">
                  <span className="text-sm font-semibold leading-tight">{item.name}</span>
                  {isSelected && (
                    <Check className="h-4 w-4 shrink-0 text-[#e5a93c]" aria-hidden="true" />
                  )}
                </span>
                <span className="flex flex-wrap items-baseline justify-between gap-x-2 text-xs">
                  <span
                    className={`font-mono tabular-nums font-semibold ${
                      isSelected ? 'text-[#e5a93c]' : 'text-[#7b5d33]'
                    }`}
                  >
                    {item.weightKg} kg · {item.cost} moedas
                  </span>
                  {item.essential && (
                    <span className={isSelected ? 'text-[#7fe0d6]' : 'text-[#2a7b58]'}>Essencial</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <details className="rounded-lg bg-[#efe5d2] px-3 text-sm text-[#4f4234]">
          <summary className="flex min-h-[44px] items-center font-semibold text-[#1f6a52] cursor-pointer">
            Para que serve cada item?
          </summary>
          <ul className="space-y-1.5 pb-3 text-xs wide:text-sm">
            {EXPEDITION_ITEMS.map((item) => (
              <li key={item.id}>
                <strong>{item.name}:</strong> {item.description}
              </li>
            ))}
          </ul>
        </details>
      </div>
    </ModalShell>
  );
}

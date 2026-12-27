import { useMemo, useState } from 'react';
import { EXPEDITION_ITEMS } from '../data/worldData';
import { getBoatPrepRules } from '../data/mathEngine';
import type { AgeProfile } from '../types/game';
import { amazonAudio } from '../audio/amazonAudio';

interface BoatPrepModalProps {
  ageProfile: AgeProfile;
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

export function BoatPrepModal({
  ageProfile,
  adaptiveLevel,
  initialSelectedIds,
  onClose,
  onConfirmExpedition,
}: BoatPrepModalProps) {
  const rules = useMemo(
    () => getBoatPrepRules(ageProfile, adaptiveLevel),
    [ageProfile, adaptiveLevel],
  );
  const [selected, setSelected] = useState<string[]>(initialSelectedIds);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);

  const selectedItems = EXPEDITION_ITEMS.filter((i) => selected.includes(i.id));
  const totalWeight = selectedItems.reduce((acc, i) => acc + i.weightKg, 0);
  const totalCost = selectedItems.reduce((acc, i) => acc + i.cost, 0);
  const fuelBonus = selectedItems.reduce((acc, i) => acc + (i.fuelBonus ?? 0), 0);

  const overWeight = totalWeight > rules.maxCargoKg;
  const overBudget = totalCost > rules.budget;
  const missingEssential = rules.requiredIds.filter((id) => !selected.includes(id));
  const optionalCount = selectedItems.filter((i) => !i.essential).length;

  const toggleItem = (id: string) => {
    amazonAudio.playClick();
    setFeedback(null);
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleConfirm = () => {
    if (missingEssential.length > 0) {
      amazonAudio.playWrong();
      setFeedback(
        'Faltam instrumentos essenciais do Professor Samuel (Bússola Solar, Sonda Hidrométrica e Lanterna de Igapó).',
      );
      return;
    }
    if (optionalCount < rules.minOptionalCount) {
      amazonAudio.playWrong();
      setFeedback('Inclua pelo menos 1 suprimento ou item cultural extra para a viagem entre os municípios.');
      return;
    }
    if (overWeight) {
      amazonAudio.playWrong();
      setFeedback(
        `O barco está sobrecarregado em ${totalWeight - rules.maxCargoKg} kg! Retire algum item pesado para manter a linha d'água segura.`,
      );
      return;
    }
    if (overBudget) {
      amazonAudio.playWrong();
      setFeedback(
        `Você ultrapassou o orçamento em ${totalCost - rules.budget} moedas. Ajuste as escolhas para manter a expedição economicamente viável.`,
      );
      return;
    }

    amazonAudio.playGuardianAwaken();
    onConfirmExpedition(
      selected,
      totalWeight,
      rules.maxCargoKg,
      totalCost,
      fuelBonus,
      showHint,
    );
  };

  const weightPct = Math.min(100, Math.round((totalWeight / rules.maxCargoKg) * 100));
  const budgetPct = Math.min(100, Math.round((totalCost / rules.budget) * 100));

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-pad [--pad:1rem] bg-[#071410]/65">
      <div className="w-full max-w-4xl max-h-[min(90vh,100%)] overflow-y-auto journal-scroll bg-[#f6efe2] text-[#241d15] rounded-xl border border-[#c9b796] shadow-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[#241d15]/12 pb-4">
          <div>
            <div className="text-xs font-medium text-[#7b5d33]">
              Manaus · Farol de Manaus · Carregar sem passar do limite
            </div>
            <h2
              className="text-2xl font-bold text-[#1d1710] mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Some as caixas e acenda o farol
            </h2>
            <p className="text-sm text-[#4f4234] mt-1">{rules.guidance}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-3 py-1.5 rounded-md text-xs font-medium text-[#5c4d3c] hover:bg-[#241d15]/8 cursor-pointer"
          >
            Fechar
          </button>
        </div>

        {/* Live Mathematical Gauges (Weight & Budget — color + explicit text labels) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-[#ede3cf] border border-[#241d15]/10 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span>Capacidade do Casco (Peso)</span>
              <span
                className={`font-mono tabular-nums font-bold ${
                  overWeight ? 'text-[#b83227]' : 'text-[#1b6346]'
                }`}
              >
                {totalWeight} / {rules.maxCargoKg} kg · {overWeight ? 'SOBRECARGA' : 'EQUILIBRADO'}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#241d15]/12 overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  overWeight ? 'bg-[#c93b2b]' : 'bg-[#2a7b58]'
                }`}
                style={{ width: `${weightPct}%` }}
              />
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#ede3cf] border border-[#241d15]/10 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span>Orçamento da Feira de Manaus</span>
              <span
                className={`font-mono tabular-nums font-bold ${
                  overBudget ? 'text-[#b83227]' : 'text-[#7b5d33]'
                }`}
              >
                {totalCost} / {rules.budget} moedas · {overBudget ? 'ACIMA DO LIMITE' : 'VIÁVEL'}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#241d15]/12 overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  overBudget ? 'bg-[#c93b2b]' : 'bg-[#c98b27]'
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* A soma que a criança está fazendo, objeto a objeto */}
        <div className="p-3.5 rounded-lg bg-[#143329] text-[#f6efe2] text-sm sm:text-base">
          {selectedItems.length === 0 ? (
            <span>Toque nas caixas para colocar no barco e veja a soma crescer.</span>
          ) : (
            <span className="font-mono tabular-nums">
              {selectedItems.map((i) => i.weightKg).join(' + ')} ={' '}
              <strong className="text-[#e5a93c]">{totalWeight} kg</strong>
              {' · '}
              {overWeight
                ? `passou ${totalWeight - rules.maxCargoKg} kg do limite de ${rules.maxCargoKg} kg`
                : `faltam ${rules.maxCargoKg - totalWeight} kg para o limite de ${rules.maxCargoKg} kg`}
            </span>
          )}
        </div>

        {/* Expedition Supplies Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {EXPEDITION_ITEMS.map((item) => {
            const isSelected = selected.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className={`min-h-[44px] text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#143329] text-[#f6efe2] border-[#e5a93c]'
                    : 'bg-[#fbf7ee] text-[#241d15] border-[#241d15]/14 hover:border-[#241d15]/35'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-sm leading-tight">{item.name}</span>
                  <span
                    className={`text-xs font-mono tabular-nums shrink-0 ${
                      isSelected ? 'text-[#e5a93c]' : 'text-[#7b5d33]'
                    }`}
                  >
                    {item.cost}m · {item.weightKg}kg
                  </span>
                </div>
                <div
                  className={`text-[11px] mt-1 ${
                    isSelected ? 'text-[#26c6b8]' : 'text-[#2a7b58]'
                  }`}
                >
                  {item.essential ? 'Essencial da expedição' : 'Suprimento opcional'}
                </div>
                <p
                  className={`text-xs mt-1.5 leading-snug ${
                    isSelected ? 'text-[#dce7e1]' : 'text-[#5b4d3e]'
                  }`}
                >
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>

        {feedback && (
          <div className="p-3.5 rounded-lg bg-[#f9e1dc] border border-[#c93b2b]/40 text-sm text-[#7a1f16]">
            {feedback}
          </div>
        )}

        {showHint && (
          <div className="p-3.5 rounded-lg bg-[#e6f3ee] border border-[#2a7b58]/35 text-sm text-[#173f2e]">
            <strong>Nota do Professor Samuel:</strong> Os 3 instrumentos essenciais somam juntos{' '}
            <span className="font-mono tabular-nums font-semibold">26 kg</span> e{' '}
            <span className="font-mono tabular-nums font-semibold">50 moedas</span>. Restam{' '}
            <span className="font-mono tabular-nums font-semibold">{rules.maxCargoKg - 26} kg</span> e{' '}
            <span className="font-mono tabular-nums font-semibold">{rules.budget - 50} moedas</span>{' '}
            para escolher suprimentos leves — evite a Âncora Pesada de 28 kg!
          </div>
        )}

        <div className="sticky bottom-0 bg-[#f6efe2] flex flex-wrap items-center justify-between gap-3 pt-3 pb-1 border-t border-[#241d15]/10">
          <button
            type="button"
            onClick={() => setShowHint(true)}
            className="min-h-[44px] text-sm font-semibold text-[#1f6a52] hover:underline cursor-pointer"
          >
            Pedir dica do Professor Samuel
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-4 py-2.5 rounded-lg bg-[#e6dac3] text-[#241d15] text-sm font-medium hover:bg-[#dacab0] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="min-h-[48px] px-5 py-2.5 rounded-lg bg-[#143329] text-[#f6efe2] text-sm font-semibold hover:bg-[#1e4b3d] transition-colors cursor-pointer"
            >
              Confirmar carga e acender o farol
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

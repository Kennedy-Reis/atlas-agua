import { Apple, Backpack, CheckCircle2, Fish, FlaskConical, Utensils, Weight } from 'lucide-react';
import { EXPEDITION_ITEMS, MUNICIPALITIES } from '../data/worldData';
import {
  getMarketPrice,
  TRADE_ITEM_ORDER,
  TRADE_ITEMS,
  type TradeItemMeta,
} from '../game/economyLogic';
import type { GearState, InventoryMap, MunicipalityId, TimeOfDayPreset, TradeItemId } from '../types/game';

interface InventoryModalProps {
  municipality: MunicipalityId;
  timeOfDay: TimeOfDayPreset;
  coins: number;
  currentCargoKg: number;
  maxCargoKg: number;
  selectedExpeditionItemIds: string[];
  inventory: InventoryMap;
  gear: GearState;
  foodCount: number;
  antidoteCount: number;
  baitCount: number;
  isPoisoned: boolean;
  onEatInventoryItem: (itemId: TradeItemId) => void;
  onUseFood: () => void;
  onUseAntidote: () => void;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<TradeItemMeta['category'], string> = {
  peixe: 'Peixe',
  fruta: 'Fruta',
  floresta: 'Floresta',
};

export function InventoryModal({
  municipality,
  timeOfDay,
  coins,
  currentCargoKg,
  maxCargoKg,
  selectedExpeditionItemIds,
  inventory,
  gear,
  foodCount,
  antidoteCount,
  baitCount,
  isPoisoned,
  onEatInventoryItem,
  onUseFood,
  onUseAntidote,
  onClose,
}: InventoryModalProps) {
  const cargoPct = Math.min(100, Math.round((currentCargoKg / Math.max(1, maxCargoKg)) * 100));
  const ownedTradeIds = TRADE_ITEM_ORDER.filter((id) => (inventory[id] ?? 0) > 0);
  const expeditionItems = EXPEDITION_ITEMS.filter((i) => selectedExpeditionItemIds.includes(i.id));

  const gearList = [
    { label: `Vara de Pesca Nível ${gear.rodLevel}`, owned: true, weight: gear.rodLevel > 1 ? 1.5 : 0 },
    { label: `Mochila Nível ${gear.backpackLevel} (${maxCargoKg} kg máx.)`, owned: true, weight: 0 },
    { label: 'Rede de Lance', owned: gear.hasNet, weight: 2.5 },
    { label: 'Facão da Mata', owned: gear.hasMachete, weight: 1.5 },
    { label: 'Lanterna Potente', owned: gear.hasStrongFlashlight, weight: 1.0 },
    { label: 'Botas de Várzea', owned: gear.hasBoots, weight: 1.5 },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-pad [--pad:1rem] bg-[#071410]/74">
      <div className="w-full max-w-3xl max-h-[min(88vh,100%)] overflow-hidden flex flex-col bg-[#f6efe2] text-[#241d15] rounded-xl border border-[#c9b796] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#241d15]/12 bg-[#efe5d2]">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#7b5d33]">
              <Backpack className="w-3.5 h-3.5" />
              <span>Mochila de Expedição &amp; Carga do Barco</span>
            </div>
            <h2
              className="text-2xl font-bold text-[#1d1710]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Inventário
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-base font-mono tabular-nums font-bold text-[#156b46]">
                R$ {coins}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-[#6a5944]">
                {MUNICIPALITIES[municipality].name}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md text-xs font-semibold text-[#5c4d3c] hover:bg-[#241d15]/10 cursor-pointer"
            >
              Fechar [I]
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto journal-scroll p-6 space-y-5">
          {/* Weight Capacity Bar */}
          <div className="p-4 rounded-xl bg-[#ede3cf] space-y-2">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="flex items-center gap-1.5 font-semibold text-[#241d15]">
                <Weight className="w-4 h-4 text-[#186e66]" />
                Peso Total da Carga
              </span>
              <span className={cargoPct >= 90 ? 'text-[#b53726] font-bold' : 'text-[#143329] font-bold'}>
                {currentCargoKg} / {maxCargoKg} kg ({cargoPct}%)
              </span>
            </div>
            <div className="w-full h-2.5 rounded bg-[#d5c7ab] overflow-hidden">
              <div
                className={`h-full transition-all ${
                  cargoPct >= 90 ? 'bg-[#d94436]' : cargoPct >= 70 ? 'bg-[#d99a2b]' : 'bg-[#2ea865]'
                }`}
                style={{ width: `${cargoPct}%` }}
              />
            </div>
          </div>

          {/* Consumables Quick Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-lg bg-[#fbf7ee] border border-[#241d15]/14 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Apple className="w-3.5 h-3.5 text-[#c97a16]" />
                  <span>Frutas/Comida</span>
                </div>
                <div className="text-[11px] font-mono text-[#6b5a45]">
                  Qtd: {foodCount} · {(foodCount * 0.5).toFixed(1)} kg
                </div>
              </div>
              <button
                type="button"
                disabled={foodCount <= 0}
                onClick={onUseFood}
                className="px-2.5 py-1.5 rounded bg-[#143329] text-[#f6efe2] text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
              >
                Comer
              </button>
            </div>

            <div className="p-3 rounded-lg bg-[#fbf7ee] border border-[#241d15]/14 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <FlaskConical className="w-3.5 h-3.5 text-[#1a7a42]" />
                  <span>Kits de socorro</span>
                </div>
                <div className="text-[11px] font-mono text-[#6b5a45]">
                  Qtd: {antidoteCount} · {(antidoteCount * 0.4).toFixed(1)} kg
                </div>
              </div>
              <button
                type="button"
                disabled={antidoteCount <= 0 || !isPoisoned}
                onClick={onUseAntidote}
                className="px-2.5 py-1.5 rounded bg-[#1a7a42] text-white text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
              >
                Curar
              </button>
            </div>

            <div className="p-3 rounded-lg bg-[#fbf7ee] border border-[#241d15]/14 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Fish className="w-3.5 h-3.5 text-[#186e66]" />
                  <span>Iscas de Pesca</span>
                </div>
                <div className="text-[11px] font-mono text-[#6b5a45]">
                  Qtd: {baitCount} · {(baitCount * 0.2).toFixed(1)} kg
                </div>
              </div>
              <span className="text-[10px] font-mono text-[#186e66] font-semibold">Nos decks</span>
            </div>
          </div>

          {/* Fish, Fruits & Forest Finds Table */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#5c4d3c]">
              Peixes, Frutas &amp; Achados da Floresta
            </div>
            {ownedTradeIds.length > 0 ? (
              <div className="rounded-lg border border-[#241d15]/14 overflow-hidden bg-[#fbf7ee]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#ede3cf] text-[#5c4d3c] font-mono text-[11px]">
                    <tr>
                      <th className="py-2 px-3">Item</th>
                      <th className="py-2 px-2">Tipo</th>
                      <th className="py-2 px-2 text-right">Qtd</th>
                      <th className="py-2 px-2 text-right">Peso</th>
                      <th className="py-2 px-2 text-right">Feira Hoje</th>
                      <th className="py-2 px-3 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#241d15]/10">
                    {ownedTradeIds.map((id) => {
                      const meta = TRADE_ITEMS[id];
                      const qty = inventory[id] ?? 0;
                      const totalKg = (meta.weightKg * qty).toFixed(1);
                      const quote = getMarketPrice(id, municipality, timeOfDay);
                      return (
                        <tr key={id}>
                          <td className="py-2.5 px-3 font-semibold text-[#1d1710]">{meta.name}</td>
                          <td className="py-2.5 px-2 text-[#6b5a45]">{CATEGORY_LABELS[meta.category]}</td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums font-bold">
                            ×{qty}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#5c4d3c]">
                            {totalKg} kg
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#156b46] font-semibold">
                            R$ {quote.unitPrice}/un
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {meta.hungerRestore ? (
                              <button
                                type="button"
                                onClick={() => onEatInventoryItem(id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#e5a93c] hover:bg-[#f0ba52] text-[#142019] font-semibold text-[11px] cursor-pointer"
                              >
                                <Utensils className="w-3 h-3" />
                                <span>Comer (+{meta.hungerRestore})</span>
                              </button>
                            ) : (
                              <span className="text-[11px] text-[#7b5d33]">Vender na Feira</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-[#fbf7ee] border border-[#241d15]/12 text-xs text-[#6b5a45] text-center">
                Nenhum peixe, fruta ou achado na mochila no momento. Explore pontos de pesca e trilhas!
              </div>
            )}
          </div>

          {/* Active Gear & Samuel's Expedition Instruments */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#5c4d3c]">Equipamentos de Exploração</div>
              <div className="space-y-1.5">
                {gearList.map((g) => (
                  <div
                    key={g.label}
                    className={`px-3 py-2 rounded-md border text-xs flex items-center justify-between ${
                      g.owned
                        ? 'bg-[#e3f3ea] border-[#75c498] text-[#14472d]'
                        : 'bg-[#f1e8d8] border-[#241d15]/10 text-[#8a7a66]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className={`w-3.5 h-3.5 ${g.owned ? 'text-[#1c8a4f]' : 'opacity-30'}`} />
                      {g.label}
                    </span>
                    <span className="font-mono text-[11px]">
                      {g.owned ? (g.weight > 0 ? `${g.weight} kg` : 'Equipado') : 'Na Feira'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#5c4d3c]">Instrumentos da Expedição</div>
              <div className="space-y-1.5">
                {expeditionItems.map((item) => (
                  <div
                    key={item.id}
                    className="px-3 py-2 rounded-md bg-[#fbf7ee] border border-[#241d15]/12 text-xs flex items-center justify-between"
                  >
                    <span className="font-medium text-[#1d1710]">{item.name}</span>
                    <span className="font-mono text-[11px] text-[#6b5a45]">{item.weightKg} kg</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

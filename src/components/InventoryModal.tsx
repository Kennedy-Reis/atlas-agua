import type { ReactNode } from 'react';
import { Apple, Backpack, CheckCircle2, Fish, FlaskConical, Utensils, Weight } from 'lucide-react';
import { EXPEDITION_ITEMS, MUNICIPALITIES } from '../data/worldData';
import {
  getMarketPrice,
  TRADE_ITEM_ORDER,
  TRADE_ITEMS,
  type TradeItemMeta,
} from '../game/economyLogic';
import type { GearState, InventoryMap, MunicipalityId, TimeOfDayPreset, TradeItemId } from '../types/game';
import { FeedbackNote } from './DialogParts';
import { ModalShell } from './ModalShell';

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
  /** Result of the last action: the HUD toast is covered by the dialog. */
  notice: string | null;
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

function ConsumableCard({
  icon,
  name,
  count,
  weightKg,
  action,
}: {
  icon: ReactNode;
  name: string;
  count: number;
  weightKg: number;
  action?: ReactNode;
}) {
  return (
    <div className="p-2 wide:p-3 rounded-lg bg-[#fbf7ee] border border-[#241d15]/14 flex flex-col wide:flex-row wide:items-center justify-between gap-1.5">
      <div>
        <div className="flex items-center gap-1.5 text-xs font-bold">
          {icon}
          <span>{name}</span>
        </div>
        <div className="text-[11px] font-mono text-[#6b5a45]">
          Qtd: {count} · {(count * weightKg).toFixed(1)} kg
        </div>
      </div>
      {action}
    </div>
  );
}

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
  notice,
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
    <ModalShell
      title="Inventário"
      eyebrow={
        <span className="flex items-center gap-2">
          <Backpack className="w-3.5 h-3.5 shrink-0" />
          <span>Mochila de Expedição &amp; Carga do Barco</span>
        </span>
      }
      headerAside={
        <>
          <div className="text-sm wide:text-base font-mono tabular-nums font-bold text-[#156b46] leading-tight">
            R$ {coins}
          </div>
          <div className="text-[11px] text-[#6a5944]">{MUNICIPALITIES[municipality].name}</div>
        </>
      }
      onClose={onClose}
      closeOnBackdrop
      panelClassName="max-w-3xl border border-[#c9b796]"
      backdropClassName="bg-[#071410]/74"
      status={
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold">
              <Weight className="w-4 h-4 text-[#186e66]" />
              Peso Total da Carga
            </span>
            <span
              className={`font-mono tabular-nums font-bold ${cargoPct >= 90 ? 'text-[#b53726]' : 'text-[#143329]'}`}
            >
              {currentCargoKg} / {maxCargoKg} kg ({cargoPct}%)
            </span>
          </div>
          <div className="w-full h-2 rounded bg-[#d5c7ab] overflow-hidden">
            <div
              className={`h-full transition-all ${
                cargoPct >= 90 ? 'bg-[#d94436]' : cargoPct >= 70 ? 'bg-[#d99a2b]' : 'bg-[#2ea865]'
              }`}
              style={{ width: `${cargoPct}%` }}
            />
          </div>
        </div>
      }
      feedback={notice && <FeedbackNote tone="hint">{notice}</FeedbackNote>}
    >
      <div className="space-y-4 wide:space-y-5">
        <div className="grid grid-cols-3 gap-2">
          <ConsumableCard
            icon={<Apple className="w-3.5 h-3.5 shrink-0 text-[#c97a16]" />}
            name="Frutas/Comida"
            count={foodCount}
            weightKg={0.5}
            action={
              <button
                type="button"
                disabled={foodCount <= 0}
                onClick={onUseFood}
                className="min-h-[44px] px-2.5 rounded-lg bg-[#143329] text-[#f6efe2] text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Comer
              </button>
            }
          />
          <ConsumableCard
            icon={<FlaskConical className="w-3.5 h-3.5 shrink-0 text-[#1a7a42]" />}
            name="Kits de socorro"
            count={antidoteCount}
            weightKg={0.4}
            action={
              <button
                type="button"
                disabled={antidoteCount <= 0 || !isPoisoned}
                onClick={onUseAntidote}
                className="min-h-[44px] px-2.5 rounded-lg bg-[#1a7a42] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Curar
              </button>
            }
          />
          <ConsumableCard
            icon={<Fish className="w-3.5 h-3.5 shrink-0 text-[#186e66]" />}
            name="Iscas de Pesca"
            count={baitCount}
            weightKg={0.2}
            action={
              <span className="text-[11px] font-mono text-[#186e66] font-semibold">Nos decks</span>
            }
          />
        </div>

        {/* Fish, Fruits & Forest Finds */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#5c4d3c]">
            Peixes, Frutas &amp; Achados da Floresta
          </div>
          {ownedTradeIds.length > 0 ? (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ownedTradeIds.map((id) => {
                const meta = TRADE_ITEMS[id];
                const qty = inventory[id] ?? 0;
                const quote = getMarketPrice(id, municipality, timeOfDay);
                return (
                  <li
                    key={id}
                    className="p-2.5 rounded-lg bg-[#fbf7ee] border border-[#241d15]/14 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1d1710]">
                        {meta.name}{' '}
                        <span className="font-mono tabular-nums text-xs text-[#186e66]">×{qty}</span>
                      </div>
                      <div className="text-xs font-mono tabular-nums text-[#6b5a45]">
                        {CATEGORY_LABELS[meta.category]} · {(meta.weightKg * qty).toFixed(1)} kg ·{' '}
                        <span className="font-semibold text-[#156b46]">
                          {quote.sellable ? `R$ ${quote.unitPrice}/un` : 'não se vende'}
                        </span>
                      </div>
                    </div>
                    {meta.hungerRestore ? (
                      <button
                        type="button"
                        onClick={() => onEatInventoryItem(id)}
                        className="min-h-[44px] shrink-0 inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#e5a93c] hover:bg-[#f0ba52] text-[#142019] font-semibold text-xs cursor-pointer"
                      >
                        <Utensils className="w-3.5 h-3.5" />
                        <span>Comer (+{meta.hungerRestore})</span>
                      </button>
                    ) : (
                      quote.sellable && (
                        <span className="shrink-0 text-[11px] text-[#7b5d33]">Vender na Feira</span>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="p-3 rounded-lg bg-[#fbf7ee] border border-[#241d15]/12 text-xs text-[#6b5a45] text-center">
              Nenhum peixe, fruta ou achado na mochila no momento. Explore pontos de pesca e trilhas!
            </div>
          )}
        </div>

        {/* Active Gear & Samuel's Expedition Instruments */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#5c4d3c]">Equipamentos de Exploração</div>
          <div className="grid grid-cols-2 wide:md:grid-cols-3 gap-1.5">
            {gearList.map((g) => (
              <div
                key={g.label}
                className={`px-2.5 py-1.5 rounded-md border text-xs ${
                  g.owned
                    ? 'bg-[#e3f3ea] border-[#75c498] text-[#14472d]'
                    : 'bg-[#f1e8d8] border-[#241d15]/10 text-[#75664f]'
                }`}
              >
                <div className="flex items-start gap-1.5 font-medium">
                  <CheckCircle2
                    className={`w-3.5 h-3.5 mt-px shrink-0 ${g.owned ? 'text-[#1c8a4f]' : 'opacity-30'}`}
                  />
                  {g.label}
                </div>
                <div className="pl-5 font-mono text-[11px]">
                  {g.owned ? (g.weight > 0 ? `${g.weight} kg` : 'Equipado') : 'Na Feira'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {expeditionItems.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#5c4d3c]">Instrumentos da Expedição</div>
            <div className="grid grid-cols-2 wide:md:grid-cols-3 gap-1.5">
              {expeditionItems.map((item) => (
                <div
                  key={item.id}
                  className="px-2.5 py-1.5 rounded-md bg-[#fbf7ee] border border-[#241d15]/12 text-xs"
                >
                  <div className="font-medium text-[#1d1710]">{item.name}</div>
                  <div className="font-mono text-[11px] text-[#6b5a45]">{item.weightKg} kg</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

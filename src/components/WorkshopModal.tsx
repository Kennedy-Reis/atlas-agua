import type { ReactNode } from 'react';
import { Apple, FlaskConical, Fuel, Wrench, Zap, Shield, Radio } from 'lucide-react';
import {
  canPurchaseUpgrade,
  computeBoatStats,
  getRankTitle,
  UPGRADE_SPECS,
} from '../game/missionLogic';
import type { BoatUpgrades } from '../types/game';
import { FeedbackNote } from './DialogParts';
import { ModalShell } from './ModalShell';

interface WorkshopModalProps {
  coins: number;
  respect: number;
  upgrades: BoatUpgrades;
  cargoRatio: number;
  hullHp: number;
  maxHullHp: number;
  fuel: number;
  maxFuel: number;
  foodCount: number;
  antidoteCount: number;
  /** Result of the last action: the HUD toast is covered by the dialog. */
  notice: string | null;
  onBuyUpgrade: (key: keyof BoatUpgrades) => void;
  onBuySurvivalSupply: (kind: 'food' | 'antidote') => void;
  onRepairAndRefuel: () => void;
  onClose: () => void;
}

const ICONS = {
  engineLevel: Zap,
  hullLevel: Shield,
  sonarLevel: Radio,
};

const buyButton =
  'min-h-[48px] w-28 shrink-0 px-2 rounded-lg bg-[#143329] text-[#f6efe2] text-xs font-semibold hover:bg-[#1e4b3d] transition-colors cursor-pointer disabled:bg-[#e6dac3] disabled:text-[#6b5a45] disabled:cursor-not-allowed';

function SupplyCard({
  icon,
  name,
  count,
  effect,
  price,
  coins,
  onBuy,
}: {
  icon: ReactNode;
  name: string;
  count: number;
  effect: string;
  price: number;
  coins: number;
  onBuy: () => void;
}) {
  return (
    <div className="p-2.5 wide:p-3.5 rounded-lg bg-[#fbf7ee] border border-[#241d15]/14 flex items-center justify-between gap-3">
      <div className="min-w-0 space-y-0.5">
        <div className="flex flex-wrap items-center gap-1.5 font-bold text-sm text-[#1d1710]">
          {icon}
          <span>{name}</span>
          <span className="font-mono text-xs text-[#174635]">(x{count})</span>
        </div>
        <p className="text-xs text-[#5c4d3c]">{effect}</p>
      </div>
      <button type="button" disabled={coins < price} onClick={onBuy} className={buyButton}>
        {coins < price ? `Precisa de R$ ${price}` : `+2 · R$ ${price}`}
      </button>
    </div>
  );
}

export function WorkshopModal({
  coins,
  respect,
  upgrades,
  cargoRatio,
  hullHp,
  maxHullHp,
  fuel,
  maxFuel,
  foodCount,
  antidoteCount,
  notice,
  onBuyUpgrade,
  onBuySurvivalSupply,
  onRepairAndRefuel,
  onClose,
}: WorkshopModalProps) {
  const stats = computeBoatStats(upgrades, cargoRatio);
  const needsService = hullHp < maxHullHp || fuel < maxFuel;
  const repairCost = 25;
  const specs = [
    { label: 'Velocidade', value: `${Math.round(stats.maxSpeed)} nós` },
    { label: 'Casco', value: `${hullHp} / ${maxHullHp}` },
    { label: 'Raio do Pulso', value: `${Math.floor(stats.sonarRadius)} m` },
    { label: 'Recarga', value: `${stats.sonarCooldownSec.toFixed(1)}s` },
  ];

  return (
    <ModalShell
      title="Melhorias da Embarcação"
      eyebrow={
        <span className="flex items-center gap-2">
          <Wrench className="w-3.5 h-3.5 shrink-0" />
          <span>Estaleiro &amp; Oficina Fluvial · Barco &ldquo;Esperança do Negro&rdquo;</span>
        </span>
      }
      headerAside={
        <>
          <div className="hidden wide:block text-xs text-[#6a5944]">{getRankTitle(respect)}</div>
          <div className="text-sm wide:text-lg font-mono tabular-nums font-bold text-[#156b46]">
            R$ {coins}
          </div>
        </>
      }
      onClose={onClose}
      closeOnBackdrop
      panelClassName="max-w-3xl border border-[#c9b796]"
      backdropClassName="bg-[#071410]/72"
      status={
        <dl className="grid grid-cols-4 gap-2 text-center">
          {specs.map((spec) => (
            <div key={spec.label}>
              <dt className="text-[11px] leading-tight text-[#6b5a45]">{spec.label}</dt>
              <dd className="text-sm wide:text-base font-mono tabular-nums font-bold text-[#143329]">
                {spec.value}
              </dd>
            </div>
          ))}
        </dl>
      }
      feedback={notice && <FeedbackNote tone="hint">{notice}</FeedbackNote>}
      footer={
        <button
          type="button"
          disabled={!needsService || coins < repairCost}
          onClick={onRepairAndRefuel}
          className="min-h-[48px] flex-1 wide:flex-none px-4 rounded-lg bg-[#e5a93c] text-[#142019] text-sm font-semibold hover:bg-[#f0ba52] cursor-pointer disabled:bg-[#e6dac3] disabled:text-[#6b5a45] disabled:cursor-not-allowed"
        >
          {!needsService
            ? 'Barco 100% Revisado'
            : coins < repairCost
              ? `Reparar Casco + Tanque: precisa de R$ ${repairCost}`
              : `Reparar Casco + Tanque (R$ ${repairCost})`}
        </button>
      }
    >
      <div className="space-y-3 wide:space-y-5">
        <div className="grid grid-cols-1 wide:md:grid-cols-3 gap-2 wide:gap-3.5">
          {UPGRADE_SPECS.map((spec) => {
            const Icon = ICONS[spec.key];
            const currentLvl = upgrades[spec.key];
            const check = canPurchaseUpgrade(coins, upgrades, spec.key);
            const isMax = currentLvl >= 3;

            return (
              <div
                key={spec.key}
                className="p-2.5 wide:p-4 rounded-lg bg-[#fbf7ee] border border-[#241d15]/14 flex items-center wide:flex-col wide:items-stretch justify-between gap-3"
              >
                <div className="min-w-0 flex-1 wide:flex-none space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-[#1d1710]">
                      <Icon className="w-4 h-4 shrink-0 text-[#186e66]" />
                      {spec.name}
                    </span>
                    <span className="shrink-0 text-xs font-mono tabular-nums font-semibold text-[#8f6118]">
                      {currentLvl}/3
                    </span>
                  </div>
                  <p className="hidden wide:block text-xs text-[#5c4d3c] leading-snug">{spec.role}</p>

                  {/* Level pips */}
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3].map((lvl) => (
                      <div
                        key={lvl}
                        className={`h-1.5 flex-1 rounded-sm ${
                          lvl <= currentLvl ? 'bg-[#e5a93c]' : 'bg-[#241d15]/12'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="text-[11px] font-mono text-[#174635]">
                    Atual: {spec.descriptions[currentLvl - 1]}
                  </div>
                  {currentLvl < 3 && (
                    <div className="text-[11px] font-mono text-[#7b5d33]">
                      Próximo: {currentLvl === 1 ? spec.descriptions[1] : spec.descriptions[2]}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isMax || !check.allowed}
                  onClick={() => onBuyUpgrade(spec.key)}
                  className={`${buyButton} wide:w-full`}
                >
                  {isMax
                    ? 'Nível Máximo Alcançado'
                    : check.allowed
                      ? `Melhorar · R$ ${check.cost}`
                      : `Precisa de R$ ${check.cost}`}
                </button>
              </div>
            );
          })}
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#5c4d3c]">
            Suprimentos de Sobrevivência na Floresta
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 wide:gap-3">
            <SupplyCard
              icon={<Apple className="w-4 h-4 text-[#c97a16]" />}
              name="Cesta de Açaí &amp; Frutas"
              count={foodCount}
              effect="Tecla [1] · Restaura +55 Fome e +10 Vida na mata."
              price={20}
              coins={coins}
              onBuy={() => onBuySurvivalSupply('food')}
            />
            <SupplyCard
              icon={<FlaskConical className="w-4 h-4 text-[#1a7a42]" />}
              name="Kit de socorro"
              count={antidoteCount}
              effect="Tecla [2] · Cura veneno de Jararaca e +15 Vida."
              price={25}
              coins={coins}
              onBuy={() => onBuySurvivalSupply('antidote')}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#5c4d3c]">
          <Fuel className="w-4 h-4 shrink-0 text-[#186e66]" />
          <span>
            Atracar em qualquer porto repara o casco de graça. O botão abaixo faz a manutenção
            rápida em alto-rio.
          </span>
        </div>
      </div>
    </ModalShell>
  );
}

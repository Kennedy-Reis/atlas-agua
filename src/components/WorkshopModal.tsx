import { Apple, FlaskConical, Wrench, Zap, Shield, Radio, Fuel } from 'lucide-react';
import {
  canPurchaseUpgrade,
  computeBoatStats,
  getRankTitle,
  UPGRADE_SPECS,
} from '../game/missionLogic';
import type { BoatUpgrades } from '../types/game';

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
  onBuyUpgrade,
  onBuySurvivalSupply,
  onRepairAndRefuel,
  onClose,
}: WorkshopModalProps) {
  const stats = computeBoatStats(upgrades, cargoRatio);
  const needsService = hullHp < maxHullHp || fuel < maxFuel;
  const repairCost = 25;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-pad [--pad:1rem] bg-[#071410]/72">
      <div className="w-full max-w-3xl max-h-[min(90vh,100%)] overflow-y-auto journal-scroll bg-[#f6efe2] text-[#241d15] rounded-xl border border-[#c9b796] shadow-2xl p-6 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#241d15]/12 pb-3.5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#7b5d33]">
              <Wrench className="w-3.5 h-3.5" />
              <span>Estaleiro & Oficina Fluvial · Barco &ldquo;Esperança do Negro&rdquo;</span>
            </div>
            <h2
              className="text-2xl font-bold text-[#1d1710] mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Melhorias da Embarcação
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs text-[#6a5944]">{getRankTitle(respect)}</div>
              <div className="text-lg font-mono tabular-nums font-bold text-[#156b46]">
                R$ {coins}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md text-xs font-semibold text-[#5c4d3c] hover:bg-[#241d15]/8 cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>

        {/* Live Specs Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          <div className="p-3 rounded-lg bg-[#ede3cf]">
            <div className="text-[11px] text-[#6b5a45]">Velocidade Máx.</div>
            <div className="text-base font-mono tabular-nums font-bold text-[#143329]">
              {Math.round(stats.maxSpeed)} nós
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#ede3cf]">
            <div className="text-[11px] text-[#6b5a45]">Integridade Casco</div>
            <div className="text-base font-mono tabular-nums font-bold text-[#143329]">
              {hullHp} / {maxHullHp}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#ede3cf]">
            <div className="text-[11px] text-[#6b5a45]">Raio do Pulso</div>
            <div className="text-base font-mono tabular-nums font-bold text-[#186e66]">
              {Math.floor(stats.sonarRadius)} m
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#ede3cf]">
            <div className="text-[11px] text-[#6b5a45]">Recarga Pulso</div>
            <div className="text-base font-mono tabular-nums font-bold text-[#186e66]">
              {stats.sonarCooldownSec.toFixed(1)}s
            </div>
          </div>
        </div>

        {/* Upgrade Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {UPGRADE_SPECS.map((spec) => {
            const Icon = ICONS[spec.key];
            const currentLvl = upgrades[spec.key];
            const check = canPurchaseUpgrade(coins, upgrades, spec.key);
            const isMax = currentLvl >= 3;

            return (
              <div
                key={spec.key}
                className="p-4 rounded-lg bg-[#fbf7ee] border border-[#241d15]/14 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Icon className="w-4 h-4 text-[#186e66]" />
                    <span className="text-xs font-mono tabular-nums font-semibold text-[#8f6118]">
                      Nível {currentLvl}/3
                    </span>
                  </div>
                  <div className="font-bold text-sm text-[#1d1710]">{spec.name}</div>
                  <p className="text-xs text-[#5c4d3c] leading-snug">{spec.role}</p>

                  {/* Level pips */}
                  <div className="flex items-center gap-1.5 pt-1">
                    {[1, 2, 3].map((lvl) => (
                      <div
                        key={lvl}
                        className={`h-1.5 flex-1 rounded-sm ${
                          lvl <= currentLvl ? 'bg-[#e5a93c]' : 'bg-[#241d15]/12'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="text-[11px] font-mono text-[#174635] pt-0.5">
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
                  className={`w-full py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isMax
                      ? 'bg-[#e6dac3] text-[#6b5a45] cursor-default'
                      : check.allowed
                        ? 'bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]'
                        : 'bg-[#ede3cf] text-[#8a7a66] cursor-not-allowed'
                  }`}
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

        {/* Jungle Exploration Supplies (Food & Antidote) */}
        <div className="pt-2 border-t border-[#241d15]/12 space-y-2.5">
          <div className="text-xs font-semibold text-[#5c4d3c]">
            Suprimentos de Sobrevivência na Floresta
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-[#fbf7ee] border border-[#241d15]/14 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-bold text-xs text-[#1d1710]">
                  <Apple className="w-3.5 h-3.5 text-[#c97a16]" />
                  <span>Cesta de Açaí &amp; Frutas</span>
                  <span className="font-mono text-[11px] text-[#174635]">(x{foodCount})</span>
                </div>
                <p className="text-[11px] text-[#5c4d3c]">
                  Tecla [1] · Restaura +55 Fome e +10 Vida na mata.
                </p>
              </div>
              <button
                type="button"
                disabled={coins < 20}
                onClick={() => onBuySurvivalSupply('food')}
                className="px-3 py-2 rounded-lg bg-[#143329] text-[#f6efe2] text-xs font-semibold hover:bg-[#1e4b3d] disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
              >
                +2 · R$ 20
              </button>
            </div>

            <div className="p-3.5 rounded-lg bg-[#fbf7ee] border border-[#241d15]/14 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-bold text-xs text-[#1d1710]">
                  <FlaskConical className="w-3.5 h-3.5 text-[#1a7a42]" />
                  <span>Kit de socorro</span>
                  <span className="font-mono text-[11px] text-[#174635]">(x{antidoteCount})</span>
                </div>
                <p className="text-[11px] text-[#5c4d3c]">
                  Tecla [2] · Cura veneno de Jararaca e +15 Vida.
                </p>
              </div>
              <button
                type="button"
                disabled={coins < 25}
                onClick={() => onBuySurvivalSupply('antidote')}
                className="px-3 py-2 rounded-lg bg-[#143329] text-[#f6efe2] text-xs font-semibold hover:bg-[#1e4b3d] disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
              >
                +2 · R$ 25
              </button>
            </div>
          </div>
        </div>

        {/* Emergency Field Repair & Refuel */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#241d15]/12">
          <div className="flex items-center gap-2 text-xs text-[#5c4d3c]">
            <Fuel className="w-4 h-4 text-[#186e66]" />
            <span>
              Atracar em qualquer porto repara o casco de graça. Ou faça manutenção rápida em alto-rio:
            </span>
          </div>
          <button
            type="button"
            disabled={!needsService || coins < repairCost}
            onClick={onRepairAndRefuel}
            className="px-4 py-2 rounded-lg bg-[#e5a93c] text-[#142019] text-xs font-semibold hover:bg-[#f0ba52] disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            {needsService ? `Reparar Casco + Tanque (R$ ${repairCost})` : 'Barco 100% Revisado'}
          </button>
        </div>
      </div>
    </div>
  );
}

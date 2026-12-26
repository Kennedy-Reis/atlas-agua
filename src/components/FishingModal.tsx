import { useCallback, useEffect, useRef, useState } from 'react';
import { Fish, Sparkles, Utensils, Weight } from 'lucide-react';
import { amazonAudio } from '../audio/amazonAudio';
import { MUNICIPALITIES, WORLD_FISHING_SPOTS } from '../data/worldData';
import {
  evaluateFishingTiming,
  getFishingGaugeConfig,
  getLocalFishSpecies,
  getMarketPrice,
  rollFishCatch,
  TRADE_ITEMS,
  type FishingGaugeConfig,
  type TradeItemMeta,
} from '../game/economyLogic';
import type { GearState, MunicipalityId, TimeOfDayPreset, TradeItemId } from '../types/game';

interface FishingModalProps {
  spotId: string;
  municipality: MunicipalityId;
  timeOfDay: TimeOfDayPreset;
  gear: GearState;
  baitCount: number;
  currentCargoKg: number;
  maxCargoKg: number;
  onConsumeBait: () => void;
  onKeepFish: (fishId: TradeItemId, qty: number) => void;
  onEatFishNow: (fish: TradeItemMeta) => void;
  onClose: () => void;
}

type FishingPhase = 'ready' | 'waiting' | 'reeling' | 'caught' | 'missed';

const RARITY_STYLES: Record<TradeItemMeta['rarity'], { label: string; cls: string }> = {
  comum: { label: 'Comum', cls: 'bg-[#e6dac3] text-[#4e4030]' },
  incomum: { label: 'Incomum', cls: 'bg-[#cdebe3] text-[#14594c]' },
  raro: { label: 'Raro', cls: 'bg-[#fce6b8] text-[#8a550c]' },
  lendario: { label: 'Lendário', cls: 'bg-[#f5d0d0] text-[#8c1f1f]' },
};

export function FishingModal({
  spotId,
  municipality,
  timeOfDay,
  gear,
  baitCount,
  currentCargoKg,
  maxCargoKg,
  onConsumeBait,
  onKeepFish,
  onEatFishNow,
  onClose,
}: FishingModalProps) {
  const spot = WORLD_FISHING_SPOTS.find((s) => s.id === spotId);
  const localSpecies = getLocalFishSpecies(municipality);

  const [phase, setPhase] = useState<FishingPhase>('ready');
  const [useBait, setUseBait] = useState<boolean>(baitCount > 0);
  const [hookedFish, setHookedFish] = useState<TradeItemMeta | null>(null);
  const [gauge, setGauge] = useState<FishingGaugeConfig | null>(null);
  const [cursorPos, setCursorPos] = useState<number>(15);
  const [caughtQty, setCaughtQty] = useState<number>(1);
  const [perfectCatch, setPerfectCatch] = useState<boolean>(false);

  const cursorRef = useRef<number>(15);
  const dirRef = useRef<number>(1);
  const rafRef = useRef<number>(0);
  const waitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (baitCount <= 0 && useBait) setUseBait(false);
  }, [baitCount, useBait]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (waitTimerRef.current) window.clearTimeout(waitTimerRef.current);
    };
  }, []);

  const handleCastLine = useCallback(() => {
    const actuallyUseBait = useBait && baitCount > 0;
    if (actuallyUseBait) {
      onConsumeBait();
    }
    amazonAudio.playFishCast();
    setPhase('waiting');
    setHookedFish(null);
    setCaughtQty(1);
    setPerfectCatch(false);

    const waitMs = actuallyUseBait ? 1050 + Math.random() * 650 : 1450 + Math.random() * 1050;
    waitTimerRef.current = window.setTimeout(() => {
      const fish = rollFishCatch(municipality, gear.rodLevel, actuallyUseBait);
      const nextGauge = getFishingGaugeConfig(fish, gear.rodLevel, actuallyUseBait);
      setHookedFish(fish);
      setGauge(nextGauge);
      cursorRef.current = 10;
      dirRef.current = 1;
      setCursorPos(10);
      amazonAudio.playFishBite();
      setPhase('reeling');
    }, waitMs);
  }, [useBait, baitCount, onConsumeBait, municipality, gear.rodLevel]);

  // Smooth oscillating timing cursor during 'reeling'
  useEffect(() => {
    if (phase !== 'reeling' || !gauge) return;
    let lastMs = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastMs) / 1000, 0.05);
      lastMs = now;
      let next = cursorRef.current + dirRef.current * gauge.cursorSpeed * dt;
      if (next >= 98) {
        next = 98;
        dirRef.current = -1;
      } else if (next <= 2) {
        next = 2;
        dirRef.current = 1;
      }
      cursorRef.current = next;
      setCursorPos(next);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, gauge]);

  const handleReelStrike = useCallback(() => {
    if (phase !== 'reeling' || !gauge || !hookedFish) return;
    cancelAnimationFrame(rafRef.current);
    const res = evaluateFishingTiming(cursorRef.current, gauge, gear.hasNet);
    if (res.caught) {
      amazonAudio.playFishCatch();
      setPerfectCatch(res.perfectGold);
      setCaughtQty(res.bonusNetFish ? 2 : 1);
      setPhase('caught');
    } else {
      amazonAudio.playWrong();
      setPhase('missed');
    }
  }, [phase, gauge, hookedFish, gear.hasNet]);

  // Keyboard support: Space/Enter to cast or pull!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (phase === 'ready' || phase === 'missed') {
          handleCastLine();
        } else if (phase === 'reeling') {
          handleReelStrike();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleCastLine, handleReelStrike]);

  const remainingKg = Number(Math.max(0, maxCargoKg - currentCargoKg).toFixed(1));
  const caughtTotalKg = hookedFish ? Number((hookedFish.weightKg * caughtQty).toFixed(1)) : 0;
  const fitsSingle = hookedFish ? currentCargoKg + hookedFish.weightKg <= maxCargoKg + 0.05 : true;
  const fitsAll = hookedFish ? currentCargoKg + caughtTotalKg <= maxCargoKg + 0.05 : true;
  const localQuote = hookedFish ? getMarketPrice(hookedFish.id, municipality, timeOfDay) : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#071410]/74">
      <div className="w-full max-w-xl bg-[#f6efe2] text-[#241d15] rounded-xl border border-[#c9b796] shadow-2xl p-6 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#241d15]/12 pb-3.5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#186e66]">
              <Fish className="w-4 h-4" />
              <span>
                {MUNICIPALITIES[municipality].name} ·{' '}
                {spot?.waterType === 'igarape' ? 'Igarapé da Floresta' : 'Margem do Rio'}
              </span>
            </div>
            <h2
              className="text-2xl font-bold text-[#1d1710] mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {spot?.label ?? 'Ponto de Pesca Amazônico'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-md text-xs font-semibold text-[#5c4d3c] hover:bg-[#241d15]/8 cursor-pointer"
          >
            Sair
          </button>
        </div>

        {/* Status Bar: Rod, Net, Bait, Cargo */}
        <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
          <div className="p-2.5 rounded-lg bg-[#ede3cf]">
            <div className="text-[11px] text-[#6b5a45]">Equipamento</div>
            <div className="font-mono font-bold text-[#143329] mt-0.5">
              Vara Nv.{gear.rodLevel}
              {gear.hasNet ? ' + Rede' : ''}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#ede3cf]">
            <div className="text-[11px] text-[#6b5a45]">Iscas</div>
            <div className="font-mono tabular-nums font-bold text-[#186e66] mt-0.5">
              {baitCount} un.
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#ede3cf]">
            <div className="text-[11px] text-[#6b5a45] flex items-center justify-center gap-1">
              <Weight className="w-3 h-3" /> Carga Livre
            </div>
            <div
              className={`font-mono tabular-nums font-bold mt-0.5 ${
                remainingKg < 3 ? 'text-[#b53726]' : 'text-[#143329]'
              }`}
            >
              {remainingKg} kg ({currentCargoKg}/{maxCargoKg})
            </div>
          </div>
        </div>

        {/* Expected Local Fish Species */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[#6b5a45]">Peixes encontrados aqui:</div>
          <div className="flex flex-wrap gap-1.5">
            {localSpecies.map((id) => {
              const meta = TRADE_ITEMS[id];
              return (
                <span
                  key={id}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium ${RARITY_STYLES[meta.rarity].cls}`}
                >
                  {meta.name} ({meta.weightKg} kg)
                </span>
              );
            })}
          </div>
        </div>

        {/* Interactive Stage Area */}
        <div className="p-5 rounded-xl bg-[#102b24] text-[#f6efe2] border border-[#26c6b8]/35 space-y-4">
          {phase === 'ready' && (
            <div className="text-center space-y-3">
              <div className="text-sm text-[#d4e8e1]">
                Lance a linha na água e espere o peixe fisgar. Quando a barra aparecer, aperte{' '}
                <strong className="text-[#ffdf7a]">[Espaço]</strong> dentro da zona verde!
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#ffdf7a] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useBait && baitCount > 0}
                  disabled={baitCount <= 0}
                  onChange={(e) => setUseBait(e.target.checked)}
                  className="accent-[#e5a93c] w-4 h-4"
                />
                <span>
                  {baitCount > 0
                    ? `Usar 1 Isca Amazônica (${baitCount} restantes · peixes mais raros e barra maior)`
                    : 'Sem iscas (compre na Feira do porto para aumentar raridade)'}
                </span>
              </label>

              <div>
                <button
                  type="button"
                  onClick={handleCastLine}
                  className="px-6 py-2.5 rounded-lg bg-[#e5a93c] hover:bg-[#f2ba54] text-[#142019] font-bold text-sm cursor-pointer"
                >
                  Lançar Linha [Espaço]
                </button>
              </div>
            </div>
          )}

          {phase === 'waiting' && (
            <div className="py-5 text-center space-y-3">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#19473c] border-2 border-[#45f2e4] animate-bounce">
                <Fish className="w-6 h-6 text-[#45f2e4]" />
              </div>
              <div className="text-base font-bold text-[#ffdf7a]">
                Linha na água... aguardando fisgada!
              </div>
              <div className="text-xs text-[#9ec4b6]">
                Fique atento ao som do mergulho da boia...
              </div>
            </div>
          )}

          {phase === 'reeling' && gauge && (
            <div className="space-y-4 text-center">
              <div className="text-sm font-bold text-[#5ff5e6] tracking-wide">
                FISGOU! Puxe quando o marcador entrar na zona verde!
              </div>

              {/* Timing Gauge */}
              <div className="relative h-9 rounded-lg bg-[#091a16] border-2 border-[#c9b796]/50 overflow-hidden">
                {/* Green Catch Zone */}
                <div
                  className="absolute top-0 bottom-0 bg-[#2ea865]/75 border-x border-[#7dffb3]"
                  style={{
                    left: `${gauge.greenStart}%`,
                    width: `${gauge.greenEnd - gauge.greenStart}%`,
                  }}
                />
                {/* Gold Sweet Spot (Rede bonus) */}
                <div
                  className="absolute top-0 bottom-0 bg-[#f2be42]/90"
                  style={{
                    left: `${gauge.goldStart}%`,
                    width: `${gauge.goldEnd - gauge.goldStart}%`,
                  }}
                />
                {/* Moving Cursor */}
                <div
                  className="absolute top-0 bottom-0 w-2 -ml-1 bg-white shadow-lg border border-[#142019]"
                  style={{ left: `${cursorPos}%` }}
                />
              </div>

              <button
                type="button"
                onClick={handleReelStrike}
                className="w-full py-3 rounded-lg bg-[#e5a93c] hover:bg-[#f2ba54] text-[#142019] font-bold text-sm cursor-pointer"
              >
                PUXAR PEIXE AGORA! [Espaço]
              </button>
            </div>
          )}

          {phase === 'missed' && (
            <div className="py-3 text-center space-y-3">
              <div className="text-base font-bold text-[#ff9b8e]">
                O peixe escapou da linha!
              </div>
              <p className="text-xs text-[#cfe0d8]">
                Tente apertar [Espaço] bem dentro da faixa verde. Uma Vara melhor na Feira aumenta a faixa verde!
              </p>
              <button
                type="button"
                onClick={handleCastLine}
                className="px-5 py-2.5 rounded-lg bg-[#e5a93c] hover:bg-[#f2ba54] text-[#142019] font-bold text-xs cursor-pointer"
              >
                Lançar Novamente [Espaço]
              </button>
            </div>
          )}

          {phase === 'caught' && hookedFish && (
            <div className="space-y-3.5 text-center">
              <div className="flex items-center justify-center gap-2 text-xs font-mono text-[#7dffb3] font-bold">
                <Sparkles className="w-4 h-4 text-[#ffdf7a]" />
                <span>
                  {caughtQty > 1
                    ? 'FISGADA PERFEITA + REDE DE LANCE (2× PEIXES)!'
                    : perfectCatch
                      ? 'FISGADA PERFEITA NO CENTRO DOURADO!'
                      : 'PEIXE CAPTURADO!'}
                </span>
              </div>

              <div>
                <div
                  className="text-2xl font-bold text-[#ffdf7a]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {caughtQty > 1 ? `${caughtQty}× ` : ''}
                  {hookedFish.name}
                </div>
                <div className="flex items-center justify-center gap-2 mt-1 text-xs">
                  <span className={`px-2 py-0.5 rounded font-semibold ${RARITY_STYLES[hookedFish.rarity].cls}`}>
                    {RARITY_STYLES[hookedFish.rarity].label}
                  </span>
                  <span className="font-mono text-[#d4e8e1]">{caughtTotalKg} kg</span>
                  {localQuote && (
                    <span className="font-mono text-[#5ce08b] font-semibold">
                      ~R$ {localQuote.unitPrice * caughtQty} na Feira
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#b8d4ca] mt-1.5">{hookedFish.description}</p>
              </div>

              {!fitsSingle && (
                <div className="text-xs bg-[#4a1818] border border-[#e04a3a] rounded-md px-3 py-2 text-[#ffd4cf]">
                  Carga cheia ({currentCargoKg}/{maxCargoKg} kg)! Coma este peixe agora ou venda itens na Feira / compre uma Mochila Maior.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {fitsSingle && (
                  <button
                    type="button"
                    onClick={() => {
                      const qtyToKeep = fitsAll ? caughtQty : 1;
                      onKeepFish(hookedFish.id, qtyToKeep);
                      setPhase('ready');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#2ea865] hover:bg-[#38bd74] text-white font-bold text-xs cursor-pointer"
                  >
                    Guardar na Carga ({fitsAll ? `${caughtQty}× · ${caughtTotalKg}kg` : `1× · ${hookedFish.weightKg}kg`})
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onEatFishNow(hookedFish);
                    setPhase('ready');
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#e5a93c] hover:bg-[#f2ba54] text-[#142019] font-bold text-xs cursor-pointer"
                >
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Comer Agora (+{hookedFish.hungerRestore ?? 30} Fome)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPhase('ready')}
                  className="px-3.5 py-2 rounded-lg bg-[#1c4237] hover:bg-[#255447] text-[#dcebe5] text-xs font-medium cursor-pointer"
                >
                  Soltar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

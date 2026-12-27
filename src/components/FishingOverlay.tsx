import { AlertTriangle, Fish, Sparkles, Utensils, Weight, X } from 'lucide-react';
import { MUNICIPALITIES } from '../data/worldData';
import {
  evaluateCatchLegality,
  FISH_CONSERVATION_RULES,
  getLocalFishSpecies,
  getMarketPrice,
  TRADE_ITEMS,
  type TradeItemMeta,
} from '../game/economyLogic';
import type {
  GearState,
  LiveFishingTelemetry,
  TimeOfDayPreset,
  TradeItemId,
} from '../types/game';

interface FishingOverlayProps {
  fishing: LiveFishingTelemetry;
  timeOfDay: TimeOfDayPreset;
  gear: GearState;
  baitCount: number;
  useBait: boolean;
  currentCargoKg: number;
  maxCargoKg: number;
  onToggleUseBait: (next: boolean) => void;
  onCast: () => void;
  onSetReeling: (reeling: boolean) => void;
  onKeepFish: (fishId: TradeItemId, qty: number) => void;
  onReleaseFish?: (fishId: TradeItemId) => void;
  onEatFishNow: (fish: TradeItemMeta) => void;
  onRetry: () => void;
  onExit: () => void;
}

const RARITY_STYLES: Record<TradeItemMeta['rarity'], { label: string; cls: string }> = {
  comum: { label: 'Comum', cls: 'bg-[#2a3f37] text-[#dcebe5] border border-[#5a7d70]' },
  incomum: { label: 'Incomum', cls: 'bg-[#12493f] text-[#7df5e6] border border-[#26c6b8]' },
  raro: { label: 'Raro', cls: 'bg-[#4f340c] text-[#ffdf7a] border border-[#e5a93c]' },
  lendario: { label: 'Lendário', cls: 'bg-[#5c1818] text-[#ffaba3] border border-[#ff5947]' },
};

export function FishingOverlay({
  fishing,
  timeOfDay,
  gear,
  baitCount,
  useBait,
  currentCargoKg,
  maxCargoKg,
  onToggleUseBait,
  onCast,
  onSetReeling,
  onKeepFish,
  onReleaseFish,
  onEatFishNow,
  onRetry,
  onExit,
}: FishingOverlayProps) {
  const localSpecies = getLocalFishSpecies(fishing.municipality);
  const caughtFish = fishing.caughtFishId ? TRADE_ITEMS[fishing.caughtFishId] : null;
  const caughtTotalKg = caughtFish ? Number((caughtFish.weightKg * fishing.caughtQty).toFixed(1)) : 0;
  const fitsSingle = caughtFish ? currentCargoKg + caughtFish.weightKg <= maxCargoKg + 0.05 : true;
  const fitsAll = caughtFish ? currentCargoKg + caughtTotalKg <= maxCargoKg + 0.05 : true;
  const localQuote = caughtFish
    ? getMarketPrice(caughtFish.id, fishing.municipality, timeOfDay)
    : null;
  const legality = caughtFish
    ? evaluateCatchLegality(caughtFish.id, { sizeCm: fishing.caughtSizeCm ?? undefined })
    : null;
  const mustRelease = Boolean(legality?.mustRelease);
  const fishRule = caughtFish ? FISH_CONSERVATION_RULES[caughtFish.id] : undefined;

  const progressPct = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        ((fishing.startDistanceM - fishing.distanceM) /
          Math.max(1, fishing.startDistanceM - 1.15)) *
          100,
      ),
    ),
  );

  const tensionDanger = fishing.tension >= 85;
  const tensionCaution = fishing.tension >= 72 && fishing.tension < 85;
  const tensionSlack = fishing.tension < 16;

  return (
    <div
      data-testid="fishing-3d-overlay"
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between safe-pad [--pad:0.875rem] md:[--pad:1.25rem]"
    >
      {/* ── TOP COMPACT HEADER STRIP (Leaves 3D viewport wide open) ── */}
      <div className="flex items-start justify-between gap-3">
        <div className="bg-[#0b1c17]/92 border border-[#26c6b8]/40 rounded-lg px-3.5 py-2 shadow-lg max-w-md">
          <div className="flex items-center gap-2 text-[11px] font-mono text-[#45f2e4] font-semibold">
            <Fish className="w-3.5 h-3.5" />
            <span>
              {MUNICIPALITIES[fishing.municipality].name} ·{' '}
              {fishing.waterType === 'igarape' ? 'Igarapé' : 'Margem do Rio'}
            </span>
          </div>
          <div
            className="text-base sm:text-lg font-bold text-[#f6efe2] leading-tight mt-0.5"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {fishing.spotLabel}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-mono tabular-nums text-[#c4dbd2]">
            <span className="text-[#ffdf7a] font-semibold">
              Vara Nv.{gear.rodLevel}
              {gear.hasNet ? ' + Rede' : ''}
            </span>
            <span className="text-[#f6efe2]/25">·</span>
            <span>Iscas: {baitCount}</span>
            <span className="text-[#f6efe2]/25">·</span>
            <span className="inline-flex items-center gap-1">
              <Weight className="w-3 h-3 text-[#5ce08b]" />
              {currentCargoKg}/{maxCargoKg} kg
            </span>
          </div>
        </div>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onExit();
          }}
          className="pointer-events-auto flex min-h-[44px] shrink-0 items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0b1c17]/92 hover:bg-[#16362c] border border-[#f6efe2]/20 text-xs font-semibold text-[#f6efe2] shadow-lg transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5 text-[#ffdf7a]" />
          <span>Sair da Pesca [Esc]</span>
        </button>
      </div>

      {/* ── DRAMATIC UPPER-CENTER CALLOUTS ("FISGOU!" & JUMPING ALERT) ── */}
      <div className="flex flex-col items-center gap-2 pointer-events-none -mt-12">
        {fishing.phase === 'bite' && (
          <div
            data-testid="fishing-bite-callout"
            className="bg-[#122f26]/95 border-2 border-[#ffdf7a] rounded-xl px-7 py-3 shadow-2xl text-center"
          >
            <div
              className="text-3xl sm:text-4xl font-bold text-[#ffdf7a] tracking-wide leading-none"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              FISGOU!
            </div>
            <div className="text-xs font-mono font-semibold text-[#5ff5e6] mt-1">
              SEGURE O BOTÃO PARA RECOLHER A LINHA!
            </div>
          </div>
        )}

        {fishing.phase === 'fighting' && fishing.fishJumping && (
          <div className="bg-[#0e2d29]/92 border border-[#45f2e4] rounded-md px-4 py-1.5 text-xs font-mono font-bold text-[#7df5e6] shadow-lg">
            PEIXE SALTANDO FORA D&apos;ÁGUA!
          </div>
        )}
      </div>

      {/* ── BOTTOM AREA: PHASE-SPECIFIC NON-OCCLUDING CONTROLS ── */}
      <div className="flex items-end justify-between gap-4">
        {/* Left spacer on desktop during fighting so Tension bar sits cleanly in bottom-right corner */}
        {fishing.phase === 'fighting' && <div className="hidden sm:block w-12" aria-hidden="true" />}

        {/* PHASE: READY — Compact Bottom Cast Bar */}
        {fishing.phase === 'ready' && (
          <div className="pointer-events-auto mx-auto bg-[#0b1c17]/94 border border-[#e5a93c]/45 rounded-xl px-5 py-3.5 shadow-2xl max-w-2xl w-full flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                {localSpecies.map((id) => {
                  const meta = TRADE_ITEMS[id];
                  return (
                    <span
                      key={id}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${RARITY_STYLES[meta.rarity].cls}`}
                    >
                      {meta.name}
                    </span>
                  );
                })}
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#e8dec9] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useBait && baitCount > 0}
                  disabled={baitCount <= 0}
                  onChange={(e) => onToggleUseBait(e.target.checked)}
                  className="accent-[#e5a93c] w-3.5 h-3.5"
                />
                <span>
                  {baitCount > 0
                    ? `Usar 1 Isca Amazônica (${baitCount} un. · atrai peixes maiores)`
                    : 'Sem iscas (compre na Feira do porto)'}
                </span>
              </label>
            </div>

            <button
              type="button"
              data-testid="fishing-cast-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onCast();
              }}
              className="px-5 py-2.5 rounded-lg bg-[#e5a93c] hover:bg-[#f2ba54] text-[#142019] font-bold text-sm shadow-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Lançar Linha [Espaço]
            </button>
          </div>
        )}

        {/* PHASE: CASTING / WAITING — Minimal Bottom Status Strip */}
        {(fishing.phase === 'casting' || fishing.phase === 'waiting') && (
          <div className="mx-auto bg-[#0b1c17]/90 border border-[#26c6b8]/40 rounded-lg px-5 py-2.5 shadow-xl text-center">
            <div className="text-xs sm:text-sm font-semibold text-[#ffdf7a]">
              {fishing.phase === 'casting'
                ? 'Arremessando a linha no rio...'
                : 'Boia na água — observe a boia afundar!'}
            </div>
            <div className="text-[11px] text-[#a9ccc0] mt-0.5">
              {fishing.phase === 'waiting'
                ? 'Prepare-se para segurar [Espaço] quando o peixe fisgar.'
                : 'Acompanhe o arco da linha e o respingo na superfície.'}
            </div>
          </div>
        )}

        {/* PHASE: FIGHTING — SMALL BOTTOM-RIGHT CORNER TENSÃO HUD */}
        {fishing.phase === 'fighting' && (
          <div
            data-testid="fishing-tension-panel"
            className="pointer-events-auto ml-auto w-[272px] bg-[#0b1c17]/94 border border-[#e5a93c]/50 rounded-xl p-3.5 shadow-2xl space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
              <span className="font-bold text-[#ffdf7a]">TENSÃO DA LINHA</span>
              <span
                className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                  tensionDanger
                    ? 'bg-[#c9382b] text-white'
                    : fishing.fishPulling
                      ? 'bg-[#5c3610] text-[#ffdf7a]'
                      : fishing.isReeling
                        ? 'bg-[#174d3a] text-[#7dffb3]'
                        : 'bg-[#1a332b] text-[#b4d4c8]'
                }`}
              >
                {tensionDanger
                  ? 'ALIVIE!'
                  : fishing.fishPulling
                    ? 'PUXANDO!'
                    : fishing.isReeling
                      ? 'RECOLHENDO'
                      : 'SOLTO'}
              </span>
            </div>

            {/* Tension Gauge Bar */}
            <div className="space-y-1">
              <div className="relative h-3.5 rounded-md bg-[#122620] border border-[#f6efe2]/20 overflow-hidden">
                {/* Green optimal zone marker (25..72%) */}
                <div
                  className="absolute top-0 bottom-0 bg-[#2ea865]/25 border-x border-[#5ce08b]/40"
                  style={{ left: '25%', width: '48%' }}
                />
                {/* Red danger zone marker (85..100%) */}
                <div
                  className="absolute top-0 bottom-0 bg-[#e04a3a]/30 border-l border-[#ff6b5c]/60"
                  style={{ left: '85%', width: '15%' }}
                />
                {/* Active tension fill */}
                <div
                  className={`h-full transition-all duration-75 ${
                    tensionDanger
                      ? 'bg-[#ff4738]'
                      : tensionCaution
                        ? 'bg-[#f0a83e]'
                        : tensionSlack
                          ? 'bg-[#6ba8c7]'
                          : 'bg-[#3ed47e]'
                  }`}
                  style={{ width: `${Math.max(3, Math.min(100, fishing.tension))}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                <span className="text-[#9cc2b5]">Vara Nv.{gear.rodLevel}</span>
                <span
                  className={`font-bold ${
                    tensionDanger
                      ? 'text-[#ff786b]'
                      : tensionSlack
                        ? 'text-[#7fd3f5]'
                        : 'text-[#e8dec9]'
                  }`}
                >
                  {fishing.tension}%
                </span>
              </div>
            </div>

            {/* Snap / Slack Danger Progress */}
            {fishing.redZoneRatio > 0.08 && (
              <div className="space-y-1 bg-[#3d1110] border border-[#ff5947] rounded-md px-2 py-1">
                <div className="flex items-center gap-1 text-[10px] font-mono font-bold text-[#ffb4ab]">
                  <AlertTriangle className="w-3 h-3 text-[#ff5947] shrink-0" />
                  <span>SOLTE O BOTÃO! LINHA NO LIMITE!</span>
                </div>
                <div className="h-1.5 rounded bg-[#1f0808] overflow-hidden">
                  <div
                    className="h-full bg-[#ff4738]"
                    style={{ width: `${Math.round(fishing.redZoneRatio * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {fishing.redZoneRatio <= 0.08 && fishing.slackRatio > 0.22 && (
              <div className="space-y-1 bg-[#142d3b] border border-[#5cd6f5] rounded-md px-2 py-1">
                <div className="text-[10px] font-mono font-bold text-[#9be8ff]">
                  LINHA FROUXA! SEGURE O BOTÃO!
                </div>
                <div className="h-1.5 rounded bg-[#0c1d26] overflow-hidden">
                  <div
                    className="h-full bg-[#5cd6f5]"
                    style={{ width: `${Math.round(fishing.slackRatio * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Fish Distance to Deck */}
            <div className="space-y-1 pt-0.5 border-t border-[#f6efe2]/12">
              <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[#c4dbd2]">
                <span>Proximidade do Peixe</span>
                <span className="text-[#45f2e4] font-bold">{fishing.distanceM} m</span>
              </div>
              <div className="h-2 rounded-full bg-[#132b24] overflow-hidden">
                <div
                  className="h-full bg-[#26c6b8] transition-all duration-75"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Interactive Hold-to-Reel Button (Mouse/Touch + Space mirror) */}
            <button
              type="button"
              data-testid="fishing-reel-hold-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                onSetReeling(true);
              }}
              onPointerUp={() => onSetReeling(false)}
              onPointerLeave={() => onSetReeling(false)}
              onPointerCancel={() => onSetReeling(false)}
              className={`w-full py-2.5 px-3 rounded-lg font-bold text-xs tracking-wide transition-colors select-none cursor-pointer ${
                fishing.isReeling
                  ? 'bg-[#f2be42] text-[#142019] shadow-inner'
                  : 'bg-[#1c473a] hover:bg-[#245949] text-[#f6efe2] border border-[#45f2e4]/40'
              }`}
            >
              {fishing.isReeling
                ? 'RECOLHENDO... (SOLTE P/ ALIVIAR)'
                : 'SEGURAR · RECOLHER'}
            </button>
          </div>
        )}

        {/* PHASE: CAUGHT — COMPACT TROPHY BANNER BELOW DENIS HOLDING 3D FISH */}
        {fishing.phase === 'caught' && caughtFish && (
          <div
            data-testid="fishing-trophy-card"
            className="pointer-events-auto mx-auto flex max-h-[62dvh] w-full max-w-xl flex-col overflow-hidden rounded-xl border-2 border-[#e5a93c] bg-[#0b1c17]/95 text-center shadow-2xl"
          >
            {/* Only the description scrolls; the verdict and the actions stay visible. */}
            <div className="min-h-0 flex-auto space-y-2 overflow-y-auto overscroll-contain px-4 pt-3 sm:space-y-3 sm:px-5">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono font-bold text-[#7dffb3]">
              <Sparkles className="w-4 h-4 text-[#ffdf7a]" />
              <span>
                {fishing.caughtQty > 1
                  ? 'CAPTURA LIMPA + REDE DE LANCE (2× PEIXES)!'
                  : 'PEIXE CAPTURADO!'}
              </span>
            </div>

            <div>
              <div
                className="text-2xl sm:text-3xl font-bold text-[#ffdf7a] leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {fishing.caughtQty > 1 ? `${fishing.caughtQty}× ` : ''}
                {caughtFish.name}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-1.5 text-xs">
                <span
                  className={`px-2 py-0.5 rounded font-semibold ${RARITY_STYLES[caughtFish.rarity].cls}`}
                >
                  {RARITY_STYLES[caughtFish.rarity].label}
                </span>
                <span className="font-mono font-bold text-[#f6efe2] bg-[#16362c] px-2 py-0.5 rounded">
                  {caughtTotalKg} kg
                </span>
                {localQuote && !mustRelease && (
                  <span className="font-mono font-semibold text-[#5ce08b]">
                    ~R$ {localQuote.unitPrice * fishing.caughtQty} na Feira
                  </span>
                )}
              </div>
            </div>

            {fishing.caughtSizeCm !== null && fishRule && (
              <div className="text-left bg-[#102921] border border-[#26c6b8]/40 rounded-md px-3 py-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#e8dec9]">
                  <span>
                    📏 Ele mede {fishing.caughtSizeCm} cm
                  </span>
                  <span>Mínimo: {fishRule.minSizeCm} cm</span>
                </div>
                <div className="relative h-4 rounded-full bg-[#f6efe2]/15 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      fishing.caughtSizeCm >= fishRule.minSizeCm ? 'bg-[#2ea865]' : 'bg-[#f0a83e]'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.round((fishing.caughtSizeCm / (Math.max(fishing.caughtSizeCm, fishRule.minSizeCm) + 20)) * 100))}%`,
                    }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-1 bg-[#ff5947]"
                    style={{
                      left: `${Math.round((fishRule.minSizeCm / (Math.max(fishing.caughtSizeCm, fishRule.minSizeCm) + 20)) * 100)}%`,
                    }}
                    aria-hidden="true"
                  />
                </div>
                <div className="text-[11px] text-[#a9ccc0]">
                  Linha vermelha: tamanho mínimo · {fishRule.defesoLabel}
                </div>
              </div>
            )}
            </div>

            <div data-slot="footer" className="shrink-0 space-y-2 px-4 py-3 sm:px-5">
            {mustRelease && legality && (
              <div className="text-sm bg-[#123528] border border-[#2ea865] rounded-md px-3 py-2 text-[#d6ffdd]">
                {legality.educationalMessage}
              </div>
            )}

            {!fitsSingle && !mustRelease && (
              <div className="text-xs bg-[#4a1818] border border-[#e04a3a] rounded-md px-3 py-1.5 text-[#ffd4cf]">
                Carga cheia ({currentCargoKg}/{maxCargoKg} kg)! Coma na hora ou venda itens na Feira.
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-center">
              {mustRelease && caughtFish && (
                <button
                  type="button"
                  data-testid="fishing-release-btn"
                  onClick={() => onReleaseFish?.(caughtFish.id)}
                  className="col-span-2 min-h-[48px] px-5 py-2.5 rounded-lg bg-[#2ea865] hover:bg-[#38bd74] text-white font-bold text-sm cursor-pointer"
                >
                  Soltar com cuidado (+R$ {legality?.releaseReward.coins} e respeito)
                </button>
              )}

              {fitsSingle && !mustRelease && (
                <button
                  type="button"
                  data-testid="fishing-keep-btn"
                  onClick={() => {
                    const qtyToKeep = fitsAll ? fishing.caughtQty : 1;
                    onKeepFish(caughtFish.id, qtyToKeep);
                  }}
                  className="min-h-[48px] px-3 sm:px-4 rounded-lg bg-[#2ea865] hover:bg-[#38bd74] text-white font-bold text-xs cursor-pointer"
                >
                  Guardar na Carga (
                  {fitsAll
                    ? `${fishing.caughtQty}× · ${caughtTotalKg} kg`
                    : `1× · ${caughtFish.weightKg} kg`}
                  )
                </button>
              )}

              {!mustRelease && (
              <button
                type="button"
                data-testid="fishing-eat-btn"
                onClick={() => onEatFishNow(caughtFish)}
                className="flex min-h-[48px] items-center justify-center gap-1.5 px-3 sm:px-4 rounded-lg bg-[#e5a93c] hover:bg-[#f2ba54] text-[#142019] font-bold text-xs cursor-pointer"
              >
                <Utensils className="w-3.5 h-3.5" />
                <span>Comer Agora (+{caughtFish.hungerRestore ?? 30} Fome)</span>
              </button>
              )}

              <button
                type="button"
                onClick={onRetry}
                className="min-h-[48px] px-3.5 rounded-lg bg-[#193d32] hover:bg-[#235445] text-[#e8dec9] text-xs font-semibold cursor-pointer"
              >
                Soltar &amp; Pescar
              </button>

              <button
                type="button"
                onClick={onExit}
                className="min-h-[48px] px-3.5 rounded-lg bg-[#122a23] hover:bg-[#1a3c32] text-[#b4cfc5] text-xs font-medium cursor-pointer"
              >
                Sair
              </button>
            </div>
            </div>
          </div>
        )}

        {/* PHASE: ESCAPED — Compact Bottom Retry Bar */}
        {fishing.phase === 'escaped' && (
          <div
            data-testid="fishing-escaped-card"
            className="pointer-events-auto mx-auto bg-[#261110]/95 border border-[#ff6b5c] rounded-xl px-5 py-3.5 shadow-2xl max-w-xl w-full flex flex-col sm:flex-row items-center justify-between gap-3"
          >
            <div className="text-center sm:text-left">
              <div className="text-sm font-bold text-[#ff9b8e]">
                {fishing.escapeReason === 'snapped'
                  ? 'A linha arrebentou com a tensão!'
                  : 'A linha ficou frouxa e o peixe escapou!'}
              </div>
              <div className="text-xs text-[#e8d5d1] mt-0.5">
                {fishing.escapeReason === 'snapped'
                  ? 'Solte [Espaço] quando a barra entrar no vermelho. Varas melhores na Feira aguentam mais tensão!'
                  : 'Alterne segurando [Espaço] para manter a linha esticada na faixa verde.'}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onCast}
                className="min-h-[48px] px-4 rounded-lg bg-[#e5a93c] hover:bg-[#f2ba54] text-[#142019] font-bold text-xs cursor-pointer whitespace-nowrap"
              >
                Lançar Novamente [Espaço]
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[48px] px-4 rounded-lg bg-[#3b1c1a] hover:bg-[#4d2421] text-[#f6efe2] text-xs font-medium cursor-pointer"
              >
                Sair
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

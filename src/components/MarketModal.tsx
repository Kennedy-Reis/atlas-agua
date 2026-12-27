import { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, Coins, HelpCircle, ShoppingBag, Store, TrendingDown, TrendingUp } from 'lucide-react';
import { amazonAudio } from '../audio/amazonAudio';
import { MUNICIPALITIES, WORLD_MARKET_STALLS } from '../data/worldData';
import { formatBRL, formatKg } from '../data/format';
import {
  applyTradeToBalance,
  computeTradeSettlement,
  generateShopMathChallenge,
  getConservationReward,
  getMarketPrice,
  getShopItemCost,
  isSellableItem,
  SHOP_CATALOG,
  TRADE_ITEM_ORDER,
  TRADE_ITEMS,
  type ShopItemSpec,
  type ShopMathChallenge,
} from '../game/economyLogic';
import type {
  AgeProfile,
  GearState,
  InventoryMap,
  MunicipalityId,
  ShopItemId,
  TimeOfDayPreset,
  TradeItemId,
} from '../types/game';

interface MarketModalProps {
  municipality: MunicipalityId;
  timeOfDay: TimeOfDayPreset;
  ageProfile: AgeProfile;
  coins: number;
  currentCargoKg: number;
  maxCargoKg: number;
  inventory: InventoryMap;
  gear: GearState;
  foodCount: number;
  antidoteCount: number;
  baitCount: number;
  onCompleteBuy: (itemId: ShopItemId, finalCost: number, solvedFirstTry: boolean) => void;
  onCompleteSell: (itemId: TradeItemId, qty: number, finalRevenue: number, solvedFirstTry: boolean) => void;
  onRecordMathAttempt: (wasCorrect: boolean, usedHint: boolean) => void;
  onClose: () => void;
}

interface PendingDeal {
  mode: 'buy' | 'sell';
  title: string;
  quantity: number;
  unitPrice: number;
  baseTotal: number;
  buyItemId?: ShopItemId;
  sellItemId?: TradeItemId;
  challenge: ShopMathChallenge;
}

const TIME_MARKET_NOTE: Record<TimeOfDayPreset, string> = {
  manha: 'Manhã · Feira do Peixe (+20% peixes, +15% frutas)',
  entardecer: 'Pôr do Sol · Movimento padrão no porto',
  crepusculo: 'Crepúsculo · Feira Noturna (+25% produtos manejados da mata)',
};

const MUNICIPALITY_MATH_TOPIC: Record<MunicipalityId, string> = {
  manaus: 'Manaus · Soma e Subtração',
  careiro: 'Careiro da Várzea · Multiplicação',
  novo_airao: 'Novo Airão · Divisão e Frações',
  parintins: 'Parintins · Porcentagem e Etapas',
};

export function MarketModal({
  municipality,
  timeOfDay,
  ageProfile,
  coins,
  currentCargoKg,
  maxCargoKg,
  inventory,
  gear,
  foodCount,
  antidoteCount,
  baitCount,
  onCompleteBuy,
  onCompleteSell,
  onRecordMathAttempt,
  onClose,
}: MarketModalProps) {
  const stall = WORLD_MARKET_STALLS.find((s) => s.municipality === municipality) ?? WORLD_MARKET_STALLS[0];

  const [tab, setTab] = useState<'sell' | 'buy'>('sell');
  const [pendingDeal, setPendingDeal] = useState<PendingDeal | null>(null);
  const [wrongCount, setWrongCount] = useState<number>(0);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  // Conta resolvida (acerto, ou 2 erros): a explicação fica na tela até a
  // criança tocar em concluir — nada some sozinho antes de ela ler.
  const [resolved, setResolved] = useState<{
    outcome: 'correct_first' | 'correct_retry' | 'penalty_accept';
  } | null>(null);

  const ownedTradeItems = useMemo(
    () => TRADE_ITEM_ORDER.filter((id) => (inventory[id] ?? 0) > 0),
    [inventory],
  );

  const startBuyDeal = (spec: ShopItemSpec) => {
    const pricing = getShopItemCost(spec, gear);
    if (pricing.alreadyOwned) return;
    // Sem desconto por acertar: precisa ter o valor real da conta.
    if (coins < pricing.totalPrice) {
      amazonAudio.playWrong();
      setFeedback({
        ok: false,
        text: `Você precisa de ${formatBRL(pricing.totalPrice)} para comprar ${spec.name} (seu saldo é ${formatBRL(coins)}).`,
      });
      return;
    }
    if (spec.id !== 'backpack_upgrade' && currentCargoKg + spec.weightKg > maxCargoKg + 0.05) {
      amazonAudio.playWrong();
      setFeedback({
        ok: false,
        text: `Carga cheia (${formatKg(currentCargoKg)} de ${formatKg(maxCargoKg)})! Venda itens ou compre a Mochila Maior.`,
      });
      return;
    }

    amazonAudio.playClick();
    const challenge = generateShopMathChallenge({
      mode: 'buy',
      municipality,
      ageProfile,
      itemName: spec.name,
      quantity: pricing.quantity,
      unitPrice: pricing.unitPrice,
      totalPrice: pricing.totalPrice,
      weightKg: spec.weightKg,
    });
    setWrongCount(0);
    setShowHint(false);
    setFeedback(null);
    setResolved(null);
    setPendingDeal({
      mode: 'buy',
      title: spec.name,
      quantity: pricing.quantity,
      unitPrice: pricing.unitPrice,
      baseTotal: pricing.totalPrice,
      buyItemId: spec.id,
      challenge,
    });
  };

  const startSellDeal = (itemId: TradeItemId, qty: number) => {
    const meta = TRADE_ITEMS[itemId];
    const quote = getMarketPrice(itemId, municipality, timeOfDay);
    const total = quote.unitPrice * qty;

    amazonAudio.playClick();
    const challenge = generateShopMathChallenge({
      mode: 'sell',
      municipality,
      ageProfile,
      itemName: meta.name,
      quantity: qty,
      unitPrice: quote.unitPrice,
      totalPrice: total,
      weightKg: meta.weightKg * qty,
    });
    setWrongCount(0);
    setShowHint(false);
    setFeedback(null);
    setResolved(null);
    setPendingDeal({
      mode: 'sell',
      title: `${qty}× ${meta.name}`,
      quantity: qty,
      unitPrice: quote.unitPrice,
      baseTotal: total,
      sellItemId: itemId,
      challenge,
    });
  };

  const finalizeDeal = (outcome: 'correct_first' | 'correct_retry' | 'penalty_accept') => {
    if (!pendingDeal) return;
    const settlement = computeTradeSettlement(pendingDeal.mode, pendingDeal.baseTotal, outcome);
    const newBalance = applyTradeToBalance(coins, pendingDeal.mode, settlement.finalAmount);

    if (pendingDeal.mode === 'buy' && pendingDeal.buyItemId) {
      if (coins < settlement.finalAmount) {
        amazonAudio.playWrong();
        setFeedback({
          ok: false,
          text: `Faltam moedas: a conta é ${formatBRL(settlement.finalAmount)} e seu saldo é ${formatBRL(coins)}.`,
        });
        return;
      }
      amazonAudio.playCoins();
      onCompleteBuy(pendingDeal.buyItemId, settlement.finalAmount, outcome === 'correct_first');
      setFeedback({
        ok: true,
        text: `Compra concluída: ${pendingDeal.title} por ${formatBRL(settlement.finalAmount)}. Saldo agora: ${formatBRL(newBalance)}.`,
      });
      setPendingDeal(null);
      setResolved(null);
    } else if (pendingDeal.mode === 'sell' && pendingDeal.sellItemId) {
      amazonAudio.playCoins();
      onCompleteSell(
        pendingDeal.sellItemId,
        pendingDeal.quantity,
        settlement.finalAmount,
        outcome === 'correct_first',
      );
      setFeedback({
        ok: true,
        text: `Venda concluída: ${pendingDeal.title} rendeu +${formatBRL(settlement.finalAmount)}. Saldo agora: ${formatBRL(newBalance)}.`,
      });
      setPendingDeal(null);
      setResolved(null);
    }
  };

  // Item de conservação/defeso: não se vende. Soltar/registrar rende
  // recompensa e selo — o item sai da mochila pelo mesmo canal da venda,
  // mas o valor é prêmio de conservação, não preço de mercado.
  const handleConservationRelease = (itemId: TradeItemId, qty: number) => {
    const reward = getConservationReward(itemId);
    const totalReward = reward.coins * qty;
    amazonAudio.playCorrect();
    onCompleteSell(itemId, qty, totalReward, false);
    setFeedback({
      ok: true,
      text: `${reward.message} +${formatBRL(totalReward)} e ${reward.sealLabel}! Saldo agora: ${formatBRL(coins + totalReward)}.`,
    });
  };

  const handleSelectAnswer = (optionId: string) => {
    if (!pendingDeal || resolved) return;
    const correct = optionId === pendingDeal.challenge.correctOptionId;
    onRecordMathAttempt(correct, showHint);

    if (correct) {
      amazonAudio.playCorrect();
      // Não finaliza na hora: mostra a explicação e espera o toque.
      setResolved({ outcome: wrongCount === 0 ? 'correct_first' : 'correct_retry' });
    } else {
      amazonAudio.playWrong();
      const nextWrong = wrongCount + 1;
      setWrongCount(nextWrong);
      setShowHint(true);
      if (nextWrong >= 2) {
        // Depois de 2 erros, a explicação aparece e o negócio fecha pelo
        // MESMO valor da conta — errar não encarece nem barateia nada.
        setResolved({ outcome: 'penalty_accept' });
      }
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#071410]/74">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col bg-[#f6efe2] text-[#241d15] rounded-xl border border-[#c9b796] shadow-2xl">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-[#241d15]/12 bg-[#efe5d2]">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#7b5d33]">
              <Store className="w-3.5 h-3.5" />
              <span>
                {stall.vendorName} · {MUNICIPALITY_MATH_TOPIC[municipality]}
              </span>
            </div>
            <h2
              className="text-2xl font-bold text-[#1d1710]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {stall.stallTitle}
            </h2>
            <div className="text-[11px] font-mono text-[#186e66] mt-0.5">
              {TIME_MARKET_NOTE[timeOfDay]}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-lg font-mono tabular-nums font-bold text-[#156b46] leading-tight">
                {formatBRL(coins)}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-[#6a5944]">
                Carga {formatKg(currentCargoKg)} de {formatKg(maxCargoKg)}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md text-xs font-semibold text-[#5c4d3c] hover:bg-[#241d15]/10 cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>

        {/* Sub-nav Tabs (hidden while solving a math deal) */}
        {!pendingDeal && (
          <div className="px-6 pt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center p-1 rounded-lg bg-[#e2d5bc]">
              <button
                type="button"
                onClick={() => {
                  setTab('sell');
                  setFeedback(null);
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  tab === 'sell'
                    ? 'bg-[#143329] text-[#f6efe2]'
                    : 'text-[#4e4030] hover:text-[#1d1710]'
                }`}
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Vender na Feira ({ownedTradeItems.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('buy');
                  setFeedback(null);
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  tab === 'buy'
                    ? 'bg-[#143329] text-[#f6efe2]'
                    : 'text-[#4e4030] hover:text-[#1d1710]'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Comprar Equipamentos &amp; Itens (9)</span>
              </button>
            </div>
            <div className="text-[11px] text-[#6b5a45] flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-[#186e66]" />
              <span>A conta do feirante é o valor real da compra ou da venda!</span>
            </div>
          </div>
        )}

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`mx-6 mt-3 px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2 border ${
              feedback.ok
                ? 'bg-[#dff5e8] text-[#145938] border-[#66c28e]'
                : 'bg-[#fae3e1] text-[#8c231c] border-[#e07b72]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto journal-scroll p-6">
          {pendingDeal ? (
            /* ── MONTANHA DO TESOURO: MATH TRADE CHALLENGE VIEW ── */
            <div className="max-w-2xl mx-auto bg-[#fbf7ee] border-2 border-[#e5a93c] rounded-xl p-6 space-y-4 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="px-2.5 py-1 rounded bg-[#143329] text-[#ffdf7a] font-mono font-semibold">
                  {pendingDeal.challenge.topicBadge}
                </span>
                <span className="font-mono font-semibold text-[#6b5a45]">
                  {pendingDeal.mode === 'buy' ? 'Compra' : 'Venda'}: {pendingDeal.title}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#7b5d33]">
                  {stall.vendorName} pergunta:
                </div>
                <p className="text-sm text-[#4a3d2e]">{pendingDeal.challenge.vendorLine}</p>
                <div
                  className="text-lg sm:text-xl font-bold text-[#1d1710] leading-snug pt-1"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {pendingDeal.challenge.question}
                </div>
              </div>

              <div className="text-xs px-3 py-2 rounded-lg bg-[#ede3cf] text-[#3d3123] flex flex-wrap items-center justify-between gap-2">
                <span>
                  A resposta é o valor real que você vai{' '}
                  {pendingDeal.mode === 'buy' ? 'pagar' : 'receber'}. Acertar rende respeito e
                  selo — o preço não muda.
                </span>
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="inline-flex items-center gap-1 text-[#186e66] font-semibold hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Ver Dica</span>
                </button>
              </div>

              {showHint && (
                <div className="text-xs px-3.5 py-2.5 rounded-lg bg-[#e2f2ee] border border-[#26c6b8]/45 text-[#144740]">
                  <strong>Dica do Feirante:</strong> {pendingDeal.challenge.hint}
                </div>
              )}

              {wrongCount > 0 && !resolved && (
                <div className="text-xs px-3.5 py-2.5 rounded-lg bg-[#fae5d8] border border-[#d97b38] text-[#7a3712] space-y-1">
                  <div className="font-bold">Quase lá! Essa conta ainda não bateu.</div>
                  <div>Use a dica e tente de novo — o valor do negócio continua o mesmo.</div>
                </div>
              )}

              {/* Answer Choices */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                {pendingDeal.challenge.options.map((opt) => {
                  const isCorrect = opt.id === pendingDeal.challenge.correctOptionId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={resolved !== null}
                      onClick={() => handleSelectAnswer(opt.id)}
                      className={`py-3 px-4 rounded-lg font-mono font-bold text-base transition-colors border ${
                        resolved && isCorrect
                          ? 'bg-[#156b46] text-white border-[#156b46]'
                          : 'bg-[#143329] hover:bg-[#1f4d3e] text-[#f6efe2] border-[#e5a93c]/40 cursor-pointer'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Explicação: fica na tela até a criança tocar em concluir */}
              {resolved && (
                <div className="text-sm px-4 py-3.5 rounded-lg bg-[#dff5e8] border border-[#66c28e] text-[#145938] space-y-2.5">
                  <div className="font-bold">
                    {resolved.outcome === 'penalty_accept'
                      ? 'Vamos ver a conta juntos:'
                      : 'Conta certa! Olha como ela fecha:'}
                  </div>
                  <div>{pendingDeal.challenge.explanation}</div>
                  <div className="text-xs">
                    {computeTradeSettlement(pendingDeal.mode, pendingDeal.baseTotal, resolved.outcome)
                      .modifierLabel}{' '}
                    Saldo depois:{' '}
                    <strong>
                      {formatBRL(applyTradeToBalance(coins, pendingDeal.mode, pendingDeal.baseTotal))}
                    </strong>{' '}
                    (saldo de agora {formatBRL(coins)}{' '}
                    {pendingDeal.mode === 'buy' ? '−' : '+'} {formatBRL(pendingDeal.baseTotal)}).
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => finalizeDeal(resolved.outcome)}
                      className="px-4 py-2.5 rounded-lg bg-[#156b46] hover:bg-[#1a7d53] text-white text-sm font-bold cursor-pointer"
                    >
                      Entendi — concluir {pendingDeal.mode === 'buy' ? 'a compra' : 'a venda'} por{' '}
                      {formatBRL(pendingDeal.baseTotal)}
                    </button>
                    {resolved.outcome === 'penalty_accept' && (
                      <button
                        type="button"
                        onClick={() => setResolved(null)}
                        className="px-4 py-2.5 rounded-lg bg-[#fbf7ee] border border-[#156b46] text-[#145938] text-sm font-semibold cursor-pointer"
                      >
                        Tentar responder de novo
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#241d15]/12">
                <button
                  type="button"
                  onClick={() => {
                    setPendingDeal(null);
                    setResolved(null);
                  }}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold text-[#5c4d3c] hover:bg-[#241d15]/8 cursor-pointer"
                >
                  Voltar à Feira
                </button>
              </div>
            </div>
          ) : tab === 'sell' ? (
            /* ── TAB 1: SELL FISH, FRUITS & FOREST FINDS ── */
            <div className="space-y-5">
              {ownedTradeItems.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-[#5c4d3c]">
                    Itens da sua mochila disponíveis para venda em {MUNICIPALITIES[municipality].name}:
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {ownedTradeItems.map((id) => {
                      const meta = TRADE_ITEMS[id];
                      const qty = inventory[id] ?? 0;
                      const quote = getMarketPrice(id, municipality, timeOfDay);
                      return (
                        <div
                          key={id}
                          className="p-3.5 rounded-lg bg-[#fbf7ee] border border-[#241d15]/14 flex flex-col justify-between gap-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-bold text-sm text-[#1d1710]">
                                {meta.name}{' '}
                                <span className="font-mono text-xs text-[#186e66]">×{qty}</span>
                              </div>
                              <div className="text-[11px] text-[#6b5a45]">
                                {formatKg(meta.weightKg)}/un · {quote.reason}
                              </div>
                              <p className="text-[11px] text-[#5c4d3c] leading-snug mt-1">
                                {meta.description}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-mono font-bold text-sm text-[#156b46]">
                                {quote.sellable
                                  ? `${formatBRL(quote.unitPrice)}/un`
                                  : 'Não se vende'}
                              </div>
                              <div
                                className={`inline-flex items-center gap-0.5 text-[10px] font-mono font-semibold ${
                                  quote.trend === 'alta'
                                    ? 'text-[#156b46]'
                                    : quote.trend === 'baixa'
                                      ? 'text-[#b53726]'
                                      : 'text-[#6b5a45]'
                                }`}
                              >
                                {quote.trend === 'alta' && <TrendingUp className="w-3 h-3" />}
                                {quote.trend === 'baixa' && <TrendingDown className="w-3 h-3" />}
                                <span>
                                  {quote.trend === 'alta'
                                    ? 'Em Alta'
                                    : quote.trend === 'baixa'
                                      ? 'Em Baixa'
                                      : 'Normal'}
                                </span>
                              </div>
                            </div>
                          </div>

                          {isSellableItem(id) ? (
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => startSellDeal(id, 1)}
                                className="flex-1 py-2 px-3 rounded-lg bg-[#143329] hover:bg-[#1f4d3e] text-[#f6efe2] text-xs font-semibold cursor-pointer"
                              >
                                Vender 1 ({formatBRL(quote.unitPrice)})
                              </button>
                              {qty > 1 && (
                                <button
                                  type="button"
                                  onClick={() => startSellDeal(id, qty)}
                                  className="flex-1 py-2 px-3 rounded-lg bg-[#e5a93c] hover:bg-[#f0ba52] text-[#142019] text-xs font-bold cursor-pointer"
                                >
                                  Vender Tudo ({formatBRL(quote.unitPrice * qty)})
                                </button>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleConservationRelease(id, qty)}
                              className="w-full py-2 px-3 rounded-lg bg-[#156b46] hover:bg-[#1a7d53] text-white text-xs font-bold cursor-pointer"
                            >
                              {meta.category === 'peixe'
                                ? 'Soltar e registrar'
                                : 'Registrar foto e devolver'}{' '}
                              (+{formatBRL(getConservationReward(id).coins * qty)} ·{' '}
                              {getConservationReward(id).sealLabel})
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-xl bg-[#fbf7ee] border border-[#241d15]/14 text-center space-y-2">
                  <div className="font-bold text-sm text-[#1d1710]">
                    Você ainda não tem peixes, frutas ou achados para vender!
                  </div>
                  <p className="text-xs text-[#5c4d3c] max-w-md mx-auto">
                    Pesque nos decks dos rios e igarapés (respeitando defeso e tamanho mínimo) e colha açaí/cupuaçu/castanha nas matas. Orquídea rara e cerâmica antiga se fotografam e ficam na natureza!
                  </p>
                </div>
              )}

              {/* Live Price Board for this Municipality & Time of Day */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#5c4d3c]">
                  Cotações de Hoje em {MUNICIPALITIES[municipality].name} (mude o horário [T] ou navegue para comparar preços):
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {TRADE_ITEM_ORDER.map((id) => {
                    const meta = TRADE_ITEMS[id];
                    const quote = getMarketPrice(id, municipality, timeOfDay);
                    return (
                      <div
                        key={id}
                        className="px-2.5 py-2 rounded-md bg-[#ede3cf] flex items-center justify-between text-xs"
                      >
                        <span className="truncate pr-1 text-[#2e251b]">{meta.name}</span>
                        <span
                          className={`font-mono font-bold shrink-0 ${
                            quote.trend === 'alta'
                              ? 'text-[#156b46]'
                              : quote.trend === 'baixa'
                                ? 'text-[#a33929]'
                                : 'text-[#4e4030]'
                          }`}
                        >
                          {quote.sellable
                            ? `${formatBRL(quote.unitPrice)}${quote.trend === 'alta' ? ' ↑' : quote.trend === 'baixa' ? ' ↓' : ''}`
                            : 'não se vende'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* ── TAB 2: BUY ALL 9 GEAR & SURVIVAL ITEMS ── */
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {SHOP_CATALOG.map((spec) => {
                const pricing = getShopItemCost(spec, gear);
                const statusLabel =
                  spec.id === 'rod_upgrade'
                    ? `Nível ${gear.rodLevel}/3`
                    : spec.id === 'backpack_upgrade'
                      ? `Nível ${gear.backpackLevel}/3`
                      : spec.id === 'bait_pack'
                        ? `Em mochila: ${baitCount}`
                        : spec.id === 'antidote_pack'
                          ? `Em mochila: ${antidoteCount}`
                          : spec.id === 'food_pack'
                            ? `Em mochila: ${foodCount}`
                            : pricing.alreadyOwned
                              ? 'Equipado ✓'
                              : formatKg(spec.weightKg);

                const canAfford = coins >= pricing.totalPrice;

                return (
                  <div
                    key={spec.id}
                    className="p-4 rounded-lg bg-[#fbf7ee] border border-[#241d15]/14 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                        <span className="text-[#186e66] font-semibold">
                          {spec.kind === 'gear' ? 'Equipamento' : 'Suprimento'}
                        </span>
                        <span className="text-[#7b5d33] font-semibold">{statusLabel}</span>
                      </div>
                      <div className="font-bold text-sm text-[#1d1710]">{spec.name}</div>
                      <p className="text-xs text-[#5c4d3c] leading-snug">{spec.description}</p>
                      <div className="text-[11px] font-mono text-[#174635] pt-0.5">
                        {spec.benefitSummary}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={pricing.alreadyOwned || !canAfford}
                      onClick={() => startBuyDeal(spec)}
                      className={`w-full py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        pricing.alreadyOwned
                          ? 'bg-[#e6dac3] text-[#6b5a45] cursor-default'
                          : canAfford
                            ? 'bg-[#143329] text-[#f6efe2] hover:bg-[#1e4b3d]'
                            : 'bg-[#ede3cf] text-[#8a7a66] cursor-not-allowed'
                      }`}
                    >
                      {pricing.alreadyOwned
                        ? 'Já Adquirido'
                        : canAfford
                          ? `Comprar · ${formatBRL(pricing.totalPrice)}`
                          : `Faltam moedas · ${formatBRL(pricing.totalPrice)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

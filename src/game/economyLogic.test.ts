import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyTradeToBalance,
  computeTotalCargoKg,
  computeTradeSettlement,
  DEFAULT_GEAR,
  evaluateCatchLegality,
  evaluateFishingTiming,
  generateShopMathChallenge,
  getConservationReward,
  getEffectiveMaxCargoKg,
  getFishingGaugeConfig,
  getMarketPrice,
  getShopItemCost,
  isInDefeso,
  isSellableItem,
  rollFishCatch,
  rollFishSizeCm,
  SHOP_CATALOG,
  TRADE_ITEMS,
} from './economyLogic';

function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('fishing catch pool varies by municipality and rod/bait boosts rarity', () => {
  const manausLow = rollFishCatch('manaus', 1, false, 0.05);
  assert.equal(manausLow.id, 'fish_jaraqui');

  const parintinsHigh = rollFishCatch('parintins', 3, true, 0.95);
  assert.equal(parintinsHigh.id, 'fish_pirarucu');

  const baseGauge = getFishingGaugeConfig(TRADE_ITEMS.fish_tambaqui, 1, false);
  const proGauge = getFishingGaugeConfig(TRADE_ITEMS.fish_tambaqui, 3, true);
  assert.ok(proGauge.greenEnd - proGauge.greenStart > baseGauge.greenEnd - baseGauge.greenStart);

  const goldWithNet = evaluateFishingTiming(50, proGauge, true);
  assert.equal(goldWithNet.caught, true);
  assert.equal(goldWithNet.perfectGold, true);
  assert.equal(goldWithNet.bonusNetFish, true);

  const missed = evaluateFishingTiming(2, proGauge, true);
  assert.equal(missed.caught, false);
  assert.equal(missed.bonusNetFish, false);
});

test('market prices vary by municipality and time of day for sellable items', () => {
  // Junho: fora do defeso do tambaqui/matrinxã.
  const tambaquiManausMorning = getMarketPrice('fish_tambaqui', 'manaus', 'manha', 6);
  const tambaquiCareiroDusk = getMarketPrice('fish_tambaqui', 'careiro', 'crepusculo', 6);
  assert.ok(tambaquiManausMorning.unitPrice > tambaquiCareiroDusk.unitPrice);
  assert.equal(tambaquiManausMorning.sellable, true);
  assert.equal(tambaquiManausMorning.trend, 'alta');

  const resinMorning = getMarketPrice('forest_resina', 'parintins', 'manha', 6);
  const resinDusk = getMarketPrice('forest_resina', 'parintins', 'crepusculo', 6);
  assert.ok(resinDusk.unitPrice > resinMorning.unitPrice);
});

test('defeso e conservação: feira não compra pirarucu, foto de cerâmica/orquídea nem peixe em defeso', () => {
  // Pirarucu, cerâmica antiga e orquídea rara nunca são mercadoria.
  for (const month of [1, 6, 12]) {
    assert.equal(isSellableItem('fish_pirarucu', month), false);
    assert.equal(isSellableItem('forest_ceramica', month), false);
    assert.equal(isSellableItem('forest_orquidea', month), false);
    assert.equal(getMarketPrice('fish_pirarucu', 'manaus', 'manha', month).unitPrice, 0);
    assert.equal(getMarketPrice('forest_ceramica', 'parintins', 'crepusculo', month).sellable, false);
  }
  // Tambaqui: defeso outubro–março. Matrinxã: novembro–março.
  assert.equal(isInDefeso('fish_tambaqui', 12), true);
  assert.equal(isInDefeso('fish_tambaqui', 6), false);
  assert.equal(isSellableItem('fish_tambaqui', 1), false);
  assert.equal(isSellableItem('fish_tambaqui', 6), true);
  assert.equal(isInDefeso('fish_matrinxa', 12), true);
  assert.equal(isSellableItem('fish_matrinxa', 7), true);
  const defesoQuote = getMarketPrice('fish_tambaqui', 'manaus', 'manha', 12);
  assert.equal(defesoQuote.unitPrice, 0);
  assert.match(defesoQuote.reason, /defeso/i);

  // Soltar/registrar rende recompensa e selo (soltura não vale "nada").
  assert.ok(getConservationReward('fish_pirarucu').coins > 0);
  assert.ok(getConservationReward('forest_ceramica').coins > 0);
  assert.match(getConservationReward('fish_tambaqui').message, /solto/i);
});

test('tamanho mínimo e manejo: abaixo do mínimo ou pirarucu sempre solta, com mensagem educativa', () => {
  const smallTambaqui = evaluateCatchLegality('fish_tambaqui', { month: 6, sizeCm: 40 });
  assert.equal(smallTambaqui.mustRelease, true);
  assert.equal(smallTambaqui.reason, 'undersized');
  assert.match(smallTambaqui.educationalMessage, /55 cm/);
  assert.ok(smallTambaqui.releaseReward.coins > 0);

  const bigTambaqui = evaluateCatchLegality('fish_tambaqui', { month: 6, sizeCm: 60 });
  assert.equal(bigTambaqui.canKeep, true);
  assert.equal(bigTambaqui.canSell, true);

  const defesoTambaqui = evaluateCatchLegality('fish_tambaqui', { month: 12, sizeCm: 70 });
  assert.equal(defesoTambaqui.reason, 'defeso');
  assert.equal(defesoTambaqui.mustRelease, true);

  const pirarucu = evaluateCatchLegality('fish_pirarucu', { month: 6, sizeCm: 180 });
  assert.equal(pirarucu.mustRelease, true);
  assert.equal(pirarucu.canSell, false);
  assert.match(pirarucu.educationalMessage, /manejo/);

  // Tamanho sorteado fica na faixa da espécie e às vezes vem abaixo do mínimo.
  const rng = seededRng(3);
  let undersized = 0;
  for (let i = 0; i < 500; i++) {
    const size = rollFishSizeCm('fish_tambaqui', rng);
    assert.ok(size >= 35 && size <= 80);
    if (size < 55) undersized++;
  }
  assert.ok(undersized > 50, 'peixe pequeno aparece e ensina a soltar');
});

test('conta da feira É o valor real: resposta = total pago/recebido em 100% de amostra grande', () => {
  const municipalities = ['manaus', 'careiro', 'novo_airao', 'parintins'] as const;
  const bands = ['cartografo_9_11', 'naturalista_12_14', 'cartografo_9_11'] as const;
  const rng = seededRng(2026);
  let checked = 0;
  const correctPositions = new Set<number>();
  let correctWasExtreme = 0;

  for (let i = 0; i < 4000; i++) {
    const municipality = municipalities[i % municipalities.length];
    const gradeBand = bands[i % bands.length];
    const mode = i % 2 === 0 ? 'buy' : 'sell';
    const quantity = 1 + Math.floor(rng() * 5);
    const unitPrice = 3 + Math.floor(rng() * 60);
    const totalPrice = quantity * unitPrice;
    const challenge = generateShopMathChallenge({
      mode,
      municipality,
      gradeBand,
      itemName: 'Item de teste',
      quantity,
      unitPrice,
      totalPrice,
      rng,
    });
    const correct = challenge.options.find((o) => o.id === challenge.correctOptionId);
    assert.ok(correct, 'opção correta existe');
    assert.equal(correct.value, totalPrice, `${municipality}/${mode}: resposta deve ser o total real`);
    assert.equal(challenge.options.length, 4);
    assert.equal(new Set(challenge.options.map((o) => o.value)).size, 4, 'opções distintas');
    assert.ok(challenge.explanation.includes('valor real'), 'explicação amarra no valor real');
    const idx = challenge.options.findIndex((o) => o.id === challenge.correctOptionId);
    correctPositions.add(idx);
    const values = challenge.options.map((o) => o.value);
    if (correct.value === Math.min(...values) || correct.value === Math.max(...values)) {
      correctWasExtreme++;
    }
    checked++;
  }
  assert.equal(checked, 4000);
  assert.deepEqual([...correctPositions].sort(), [0, 1, 2, 3], 'correta em todas as posições');
  assert.ok(correctWasExtreme > 200, `correta também é extrema às vezes: ${correctWasExtreme}`);
});

test('8th-9th market: the data alone lead to the total, which is never written', () => {
  const rng = seededRng(89);
  /** Amounts in the text, reading "R$ 1.234,50" as 1234.5. */
  const amounts = (text: string) =>
    [...text.matchAll(/R\$ (\d[\d.]*(?:,\d+)?)/g)].map((m) =>
      Number(m[1].replace(/\.(?=\d{3})/g, '').replace(/\.$/, '').replace(',', '.')),
    );
  const solve = {
    manaus: (text: string) => {
      const [freight, sum] = amounts(text);
      return (sum - freight) / 2;
    },
    careiro: (text: string) => {
      const [sum, difference] = amounts(text);
      return (sum + difference) / 2;
    },
    novo_airao: (text: string) => {
      const [near, far, target] = [...text.matchAll(/(\d+) km/g)].map((m) => Number(m[1]));
      const [nearPrice, farPrice] = amounts(text);
      return farPrice + ((farPrice - nearPrice) / (far - near)) * (target - far);
    },
    parintins: (text: string) => {
      const pct = Number(text.match(/(\d+)%/)![1]) / 100;
      const [part] = amounts(text);
      return part / pct + (text.includes('desconto') ? -part : part);
    },
  };
  for (let i = 0; i < 4000; i++) {
    const municipality = (['manaus', 'careiro', 'novo_airao', 'parintins'] as const)[i % 4];
    const totalPrice = 3 + Math.floor(rng() * 400);
    const { vendorLine, question } = generateShopMathChallenge({
      mode: i % 8 < 4 ? 'buy' : 'sell',
      municipality,
      gradeBand: 'naturalista_12_14',
      itemName: 'Item',
      quantity: 1,
      unitPrice: totalPrice,
      totalPrice,
      rng,
    });
    const label = `${municipality}, ${totalPrice}: ${vendorLine}`;
    assert.ok(Math.abs(solve[municipality](vendorLine) - totalPrice) < 0.01, label);
    assert.ok(!amounts(vendorLine + question).includes(totalPrice), label);
    assert.ok(vendorLine.length <= 220, label);
  }
});

test('liquidação sem farm: acertar ou errar nunca muda o preço; saldo fecha', () => {
  for (const mode of ['buy', 'sell'] as const) {
    for (const outcome of ['correct_first', 'correct_retry', 'penalty_accept'] as const) {
      assert.equal(computeTradeSettlement(mode, 60, outcome).finalAmount, 60);
    }
  }
  // saldo = anterior − gasto + ganho, numa sequência de transações.
  let balance = 90;
  balance = applyTradeToBalance(balance, 'buy', 48);
  balance = applyTradeToBalance(balance, 'sell', 104);
  balance = applyTradeToBalance(balance, 'buy', 12);
  assert.equal(balance, 90 - 48 + 104 - 12);
});

test('backpack upgrade increases max cargo kg and total cargo tracks fish, gear, and consumables', () => {
  assert.equal(getEffectiveMaxCargoKg(42, DEFAULT_GEAR), 42);
  assert.equal(getEffectiveMaxCargoKg(42, { ...DEFAULT_GEAR, backpackLevel: 2 }), 57);
  assert.equal(getEffectiveMaxCargoKg(42, { ...DEFAULT_GEAR, backpackLevel: 3 }), 72);

  const kg = computeTotalCargoKg({
    expeditionItemsWeightKg: 6,
    inventory: { fish_tambaqui: 2, fruit_acai: 1 },
    gear: { ...DEFAULT_GEAR, hasMachete: true, hasBoots: true },
    foodCount: 2,
    antidoteCount: 2,
    baitCount: 3,
  });
  assert.equal(kg, 22.4);

  assert.equal(SHOP_CATALOG.length, 9);
  const macheteSpec = SHOP_CATALOG.find((s) => s.id === 'machete')!;
  assert.equal(getShopItemCost(macheteSpec, DEFAULT_GEAR).alreadyOwned, false);
  assert.equal(getShopItemCost(macheteSpec, { ...DEFAULT_GEAR, hasMachete: true }).alreadyOwned, true);

  // O item de primeiros socorros não promete curar picada.
  const kit = SHOP_CATALOG.find((s) => s.id === 'antidote_pack')!;
  assert.match(kit.name, /Primeiros Socorros/);
  assert.match(kit.description, /soro é só no hospital/i);
});

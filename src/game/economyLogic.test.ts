import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeTotalCargoKg,
  computeTradeSettlement,
  DEFAULT_GEAR,
  evaluateFishingTiming,
  generateShopMathChallenge,
  getEffectiveMaxCargoKg,
  getFishingGaugeConfig,
  getMarketPrice,
  getShopItemCost,
  rollFishCatch,
  SHOP_CATALOG,
  TRADE_ITEMS,
} from './economyLogic';

test('fishing catch pool varies by municipality and rod/bait boosts rarity', () => {
  // Low roll in Manaus yields Jaraqui (common local fish)
  const manausLow = rollFishCatch('manaus', 1, false, 0.05);
  assert.equal(manausLow.id, 'fish_jaraqui');

  // High roll in Parintins with upgraded rod + bait yields Pirarucu
  const parintinsHigh = rollFishCatch('parintins', 3, true, 0.95);
  assert.equal(parintinsHigh.id, 'fish_pirarucu');

  // Gauge widens with better rod & bait, and fishing net enables double catch on gold center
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

test('market prices vary by municipality and time of day', () => {
  const pirarucuManausMorning = getMarketPrice('fish_pirarucu', 'manaus', 'manha');
  const pirarucuParintinsDusk = getMarketPrice('fish_pirarucu', 'parintins', 'crepusculo');
  assert.ok(
    pirarucuManausMorning.unitPrice > pirarucuParintinsDusk.unitPrice,
    'Pirarucu should sell higher in Manaus morning market than Parintins dusk market',
  );
  assert.equal(pirarucuManausMorning.trend, 'alta');

  const orchidMorning = getMarketPrice('forest_orquidea', 'parintins', 'manha');
  const orchidDusk = getMarketPrice('forest_orquidea', 'parintins', 'crepusculo');
  assert.ok(
    orchidDusk.unitPrice > orchidMorning.unitPrice,
    'Rare forest items should pay more at dusk night market',
  );
});

test('Montanha do Tesouro math challenges adapt to each municipality and always include a valid correct option', () => {
  const municipalities = ['manaus', 'careiro', 'novo_airao', 'parintins'] as const;
  const profiles = ['mirim_5_8', 'cartografo_9_11', 'naturalista_12_14'] as const;

  for (const m of municipalities) {
    for (const p of profiles) {
      const buyQ = generateShopMathChallenge({
        mode: 'buy',
        municipality: m,
        ageProfile: p,
        itemName: 'Iscas Amazônicas',
        quantity: 3,
        unitPrice: 4,
        totalPrice: 12,
      });
      assert.equal(buyQ.options.length, 4);
      assert.ok(buyQ.options.some((o) => o.id === buyQ.correctOptionId));

      const sellQ = generateShopMathChallenge({
        mode: 'sell',
        municipality: m,
        ageProfile: p,
        itemName: 'Tambaqui',
        quantity: 2,
        unitPrice: 52,
        totalPrice: 104,
      });
      assert.equal(sellQ.options.length, 4);
      assert.ok(sellQ.options.some((o) => o.id === sellQ.correctOptionId));
    }
  }

  // Verify specific topic progression
  const careiroQ = generateShopMathChallenge({
    mode: 'buy',
    municipality: 'careiro',
    ageProfile: 'cartografo_9_11',
    itemName: 'Iscas Amazônicas',
    quantity: 3,
    unitPrice: 4,
    totalPrice: 12,
  });
  assert.match(careiroQ.topicBadge, /Multiplicação/);
  const correctOpt = careiroQ.options.find((o) => o.id === careiroQ.correctOptionId);
  assert.equal(correctOpt?.value, 12);

  const parintinsQ = generateShopMathChallenge({
    mode: 'buy',
    municipality: 'parintins',
    ageProfile: 'cartografo_9_11',
    itemName: 'Botas de Várzea',
    quantity: 1,
    unitPrice: 60,
    totalPrice: 60,
  });
  assert.match(parintinsQ.topicBadge, /Porcentagem/);
  const parCorrect = parintinsQ.options.find((o) => o.id === parintinsQ.correctOptionId);
  // 20% discount off 60 = 48
  assert.equal(parCorrect?.value, 48);
});

test('trade settlement rewards first-try math accuracy and penalizes skipped math', () => {
  const buyCorrect = computeTradeSettlement('buy', 60, 'correct_first');
  const buyPenalty = computeTradeSettlement('buy', 60, 'penalty_accept');
  assert.ok(buyCorrect.finalAmount < 60);
  assert.ok(buyPenalty.finalAmount > 60);

  const sellCorrect = computeTradeSettlement('sell', 100, 'correct_first');
  const sellPenalty = computeTradeSettlement('sell', 100, 'penalty_accept');
  assert.ok(sellCorrect.finalAmount > 100);
  assert.ok(sellPenalty.finalAmount < 100);
});

test('backpack upgrade increases max cargo kg and total cargo tracks fish, gear, and consumables', () => {
  assert.equal(getEffectiveMaxCargoKg(42, DEFAULT_GEAR), 42);
  assert.equal(getEffectiveMaxCargoKg(42, { ...DEFAULT_GEAR, backpackLevel: 2 }), 57);
  assert.equal(getEffectiveMaxCargoKg(42, { ...DEFAULT_GEAR, backpackLevel: 3 }), 72);

  const kg = computeTotalCargoKg({
    expeditionItemsWeightKg: 6,
    inventory: { fish_tambaqui: 2, fruit_acai: 1 }, // 2*5 + 1*1 = 11 kg
    gear: { ...DEFAULT_GEAR, hasMachete: true, hasBoots: true }, // 1.5 + 1.5 = 3 kg
    foodCount: 2, // 1.0 kg
    antidoteCount: 2, // 0.8 kg
    baitCount: 3, // 0.6 kg
  });
  assert.equal(kg, 22.4);

  // All 9 requested shop items exist and report owned state accurately
  assert.equal(SHOP_CATALOG.length, 9);
  const macheteSpec = SHOP_CATALOG.find((s) => s.id === 'machete')!;
  assert.equal(getShopItemCost(macheteSpec, DEFAULT_GEAR).alreadyOwned, false);
  assert.equal(getShopItemCost(macheteSpec, { ...DEFAULT_GEAR, hasMachete: true }).alreadyOwned, true);
});

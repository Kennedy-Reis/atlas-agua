import type {
  AgeProfile,
  FishRarity,
  GearState,
  InventoryMap,
  MunicipalityId,
  ShopItemId,
  TimeOfDayPreset,
  TradeItemId,
} from '../types/game';

export interface TradeItemMeta {
  id: TradeItemId;
  name: string;
  category: 'peixe' | 'fruta' | 'floresta';
  rarity: FishRarity;
  weightKg: number;
  basePrice: number;
  hungerRestore?: number;
  healthRestore?: number;
  energyRestore?: number;
  description: string;
}

export const TRADE_ITEMS: Record<TradeItemId, TradeItemMeta> = {
  fish_jaraqui: {
    id: 'fish_jaraqui',
    name: 'Jaraqui',
    category: 'peixe',
    rarity: 'comum',
    weightKg: 1.5,
    basePrice: 14,
    hungerRestore: 28,
    healthRestore: 6,
    description: 'Peixe típico de Manaus: "quem come jaraqui, não sai mais daqui!"',
  },
  fish_matrinxa: {
    id: 'fish_matrinxa',
    name: 'Matrinxã',
    category: 'peixe',
    rarity: 'comum',
    weightKg: 2.5,
    basePrice: 22,
    hungerRestore: 36,
    healthRestore: 8,
    description: 'Peixe ágil de águas claras e igarapés sombreados.',
  },
  fish_tucunare: {
    id: 'fish_tucunare',
    name: 'Tucunaré',
    category: 'peixe',
    rarity: 'incomum',
    weightKg: 3.5,
    basePrice: 34,
    hungerRestore: 44,
    healthRestore: 10,
    description: 'Predador dourado dos lagos e canais de Anavilhanas.',
  },
  fish_tambaqui: {
    id: 'fish_tambaqui',
    name: 'Tambaqui',
    category: 'peixe',
    rarity: 'raro',
    weightKg: 5.0,
    basePrice: 52,
    hungerRestore: 58,
    healthRestore: 14,
    description: 'Peixe nobre das áreas alagadas de várzea, muito valorizado nas feiras.',
  },
  fish_pirarucu: {
    id: 'fish_pirarucu',
    name: 'Pirarucu',
    category: 'peixe',
    rarity: 'lendario',
    weightKg: 8.0,
    basePrice: 92,
    hungerRestore: 75,
    healthRestore: 20,
    description: 'O gigante dos rios amazônicos — captura rara de alto valor comercial.',
  },
  fruit_acai: {
    id: 'fruit_acai',
    name: 'Açaí Fresco',
    category: 'fruta',
    rarity: 'comum',
    weightKg: 1.0,
    basePrice: 12,
    hungerRestore: 34,
    healthRestore: 8,
    energyRestore: 15,
    description: 'Fruto roxo energético colhido nas margens úmidas.',
  },
  fruit_cupuacu: {
    id: 'fruit_cupuacu',
    name: 'Cupuaçu',
    category: 'fruta',
    rarity: 'incomum',
    weightKg: 1.5,
    basePrice: 16,
    hungerRestore: 42,
    healthRestore: 10,
    description: 'Fruto aromático da floresta amazônica, muito procurado nas feiras.',
  },
  fruit_castanha: {
    id: 'fruit_castanha',
    name: 'Castanha-da-Amazônia',
    category: 'fruta',
    rarity: 'incomum',
    weightKg: 1.5,
    basePrice: 20,
    hungerRestore: 38,
    healthRestore: 8,
    energyRestore: 25,
    description: 'Semente nutritiva das grandes castanheiras da mata.',
  },
  forest_resina: {
    id: 'forest_resina',
    name: 'Resina de Breu-Branco',
    category: 'floresta',
    rarity: 'incomum',
    weightKg: 1.0,
    basePrice: 28,
    description: 'Resina perfumada usada para calafetar barcos e aromatizar feiras.',
  },
  forest_orquidea: {
    id: 'forest_orquidea',
    name: 'Orquídea do Igapó',
    category: 'floresta',
    rarity: 'raro',
    weightKg: 0.5,
    basePrice: 44,
    description: 'Flor rara escondida atrás de trilhas fechadas da mata.',
  },
  forest_ceramica: {
    id: 'forest_ceramica',
    name: 'Cerâmica Ribeirinha',
    category: 'floresta',
    rarity: 'lendario',
    weightKg: 2.0,
    basePrice: 68,
    description: 'Peça artesanal antiga encontrada nos baús das matas profundas.',
  },
};

export const TRADE_ITEM_ORDER: TradeItemId[] = [
  'fish_jaraqui',
  'fish_matrinxa',
  'fish_tucunare',
  'fish_tambaqui',
  'fish_pirarucu',
  'fruit_acai',
  'fruit_cupuacu',
  'fruit_castanha',
  'forest_resina',
  'forest_orquidea',
  'forest_ceramica',
];

export interface ShopItemSpec {
  id: ShopItemId;
  name: string;
  kind: 'gear' | 'consumable';
  unitLabel: string;
  bundleQty: number;
  unitPrice: number; // Used to construct authentic math problems like "3 iscas custam R$ 4 cada"
  weightKg: number;
  description: string;
  benefitSummary: string;
}

export const SHOP_CATALOG: ShopItemSpec[] = [
  {
    id: 'rod_upgrade',
    name: 'Vara de Pesca Reforçada',
    kind: 'gear',
    unitLabel: 'melhoria',
    bundleQty: 1,
    unitPrice: 48,
    weightKg: 1.5,
    description: 'Aumenta a barra verde na pesca e atrai peixes raros como Tambaqui e Pirarucu.',
    benefitSummary: 'Nível 1→3 · Zona verde +35%',
  },
  {
    id: 'bait_pack',
    name: 'Iscas Amazônicas',
    kind: 'consumable',
    unitLabel: 'iscas',
    bundleQty: 3,
    unitPrice: 4,
    weightKg: 0.9,
    description: 'Pacote com 3 iscas especiais: fisgada mais rápida e maior chance de peixes raros.',
    benefitSummary: '+3 Iscas · +25% raridade',
  },
  {
    id: 'fishing_net',
    name: 'Rede de Lance',
    kind: 'gear',
    unitLabel: 'rede',
    bundleQty: 1,
    unitPrice: 72,
    weightKg: 2.5,
    description: 'Permite capturar um peixe bônus ao acertar o centro dourado da fisgada!',
    benefitSummary: 'Captura dupla no centro dourado',
  },
  {
    id: 'machete',
    name: 'Facão da Mata',
    kind: 'gear',
    unitLabel: 'facão',
    bundleQty: 1,
    unitPrice: 56,
    weightKg: 1.5,
    description: 'Corta cipós densos e abre trilhas fechadas escondidas em cada município.',
    benefitSummary: 'Abre trilhas fechadas na floresta',
  },
  {
    id: 'flashlight_upgrade',
    name: 'Lanterna Potente',
    kind: 'gear',
    unitLabel: 'lanterna',
    bundleQty: 1,
    unitPrice: 44,
    weightKg: 1.0,
    description: 'Reduz pela metade o gasto de energia da lanterna [L] e espanta jacarés mais longe.',
    benefitSummary: '-50% energia · Alcance ampliado',
  },
  {
    id: 'antidote_pack',
    name: 'Kit de Antídoto',
    kind: 'consumable',
    unitLabel: 'frascos',
    bundleQty: 2,
    unitPrice: 12,
    weightKg: 1.0,
    description: 'Dois frascos de antídoto ribeirinho para curar picadas de jararaca [2].',
    benefitSummary: '+2 Antídotos · Cura veneno',
  },
  {
    id: 'food_pack',
    name: 'Cesta de Comida Regional',
    kind: 'consumable',
    unitLabel: 'porções',
    bundleQty: 3,
    unitPrice: 6,
    weightKg: 1.5,
    description: 'Três porções de frutas e farinha de mandioca para recuperar Fome [1].',
    benefitSummary: '+3 Comidas · Fome +55',
  },
  {
    id: 'swamp_boots',
    name: 'Botas de Várzea',
    kind: 'gear',
    unitLabel: 'par de botas',
    bundleQty: 1,
    unitPrice: 64,
    weightKg: 1.5,
    description: 'Impermeáveis para andar muito mais rápido nos alagados de Careiro e Parintins.',
    benefitSummary: '+45% velocidade no alagado',
  },
  {
    id: 'backpack_upgrade',
    name: 'Mochila de Expedição Maior',
    kind: 'gear',
    unitLabel: 'melhoria',
    bundleQty: 1,
    unitPrice: 52,
    weightKg: 0,
    description: 'Aumenta a capacidade máxima de carga em +15 kg por nível (até +30 kg extras).',
    benefitSummary: '+15 kg de carga por nível',
  },
];

export const DEFAULT_GEAR: GearState = {
  rodLevel: 1,
  hasNet: false,
  hasMachete: false,
  hasStrongFlashlight: false,
  hasBoots: false,
  backpackLevel: 1,
};

export function getEffectiveMaxCargoKg(baseMaxCargoKg: number, gear: GearState): number {
  return baseMaxCargoKg + (gear.backpackLevel - 1) * 15;
}

export function getShopItemCost(spec: ShopItemSpec, gear: GearState): {
  totalPrice: number;
  unitPrice: number;
  quantity: number;
  alreadyOwned: boolean;
} {
  if (spec.id === 'rod_upgrade') {
    if (gear.rodLevel >= 3) {
      return { totalPrice: 0, unitPrice: 0, quantity: 1, alreadyOwned: true };
    }
    const price = gear.rodLevel === 1 ? 48 : 88;
    return { totalPrice: price, unitPrice: price, quantity: 1, alreadyOwned: false };
  }
  if (spec.id === 'backpack_upgrade') {
    if (gear.backpackLevel >= 3) {
      return { totalPrice: 0, unitPrice: 0, quantity: 1, alreadyOwned: true };
    }
    const price = gear.backpackLevel === 1 ? 52 : 96;
    return { totalPrice: price, unitPrice: price, quantity: 1, alreadyOwned: false };
  }
  if (spec.id === 'fishing_net' && gear.hasNet) {
    return { totalPrice: 0, unitPrice: 0, quantity: 1, alreadyOwned: true };
  }
  if (spec.id === 'machete' && gear.hasMachete) {
    return { totalPrice: 0, unitPrice: 0, quantity: 1, alreadyOwned: true };
  }
  if (spec.id === 'flashlight_upgrade' && gear.hasStrongFlashlight) {
    return { totalPrice: 0, unitPrice: 0, quantity: 1, alreadyOwned: true };
  }
  if (spec.id === 'swamp_boots' && gear.hasBoots) {
    return { totalPrice: 0, unitPrice: 0, quantity: 1, alreadyOwned: true };
  }

  return {
    totalPrice: spec.unitPrice * spec.bundleQty,
    unitPrice: spec.unitPrice,
    quantity: spec.bundleQty,
    alreadyOwned: false,
  };
}

export function computeGearWeightKg(gear: GearState): number {
  let w = 0;
  if (gear.rodLevel > 1) w += 1.5;
  if (gear.hasNet) w += 2.5;
  if (gear.hasMachete) w += 1.5;
  if (gear.hasStrongFlashlight) w += 1.0;
  if (gear.hasBoots) w += 1.5;
  return Number(w.toFixed(1));
}

export function computeInventoryWeightKg(
  inventory: InventoryMap,
  foodCount: number,
  antidoteCount: number,
  baitCount: number,
): number {
  let total = 0;
  for (const id of TRADE_ITEM_ORDER) {
    const qty = inventory[id] ?? 0;
    if (qty > 0) {
      total += qty * TRADE_ITEMS[id].weightKg;
    }
  }
  total += Math.max(0, foodCount) * 0.5;
  total += Math.max(0, antidoteCount) * 0.4;
  total += Math.max(0, baitCount) * 0.2;
  return Number(total.toFixed(1));
}

export function computeTotalCargoKg(input: {
  expeditionItemsWeightKg: number;
  inventory: InventoryMap;
  gear: GearState;
  foodCount: number;
  antidoteCount: number;
  baitCount: number;
}): number {
  const sum =
    input.expeditionItemsWeightKg +
    computeGearWeightKg(input.gear) +
    computeInventoryWeightKg(input.inventory, input.foodCount, input.antidoteCount, input.baitCount);
  return Number(sum.toFixed(1));
}

// ── Dynamic Market Pricing by Municipality + Time of Day ──

const MUNICIPALITY_PRICE_MULT: Record<MunicipalityId, Partial<Record<TradeItemId, number>>> = {
  manaus: {
    fish_jaraqui: 0.9,
    fish_matrinxa: 1.0,
    fish_tucunare: 1.15,
    fish_tambaqui: 1.3,
    fish_pirarucu: 1.35,
    fruit_acai: 1.0,
    fruit_cupuacu: 1.1,
    fruit_castanha: 1.25,
    forest_resina: 1.2,
    forest_orquidea: 1.35,
    forest_ceramica: 1.25,
  },
  careiro: {
    fish_jaraqui: 1.25,
    fish_matrinxa: 1.15,
    fish_tucunare: 1.05,
    fish_tambaqui: 0.9,
    fish_pirarucu: 1.1,
    fruit_acai: 0.95,
    fruit_cupuacu: 1.25,
    fruit_castanha: 1.1,
    forest_resina: 1.1,
    forest_orquidea: 1.15,
    forest_ceramica: 1.1,
  },
  novo_airao: {
    fish_jaraqui: 1.15,
    fish_matrinxa: 0.95,
    fish_tucunare: 0.95,
    fish_tambaqui: 1.2,
    fish_pirarucu: 1.2,
    fruit_acai: 1.25,
    fruit_cupuacu: 1.2,
    fruit_castanha: 0.95,
    forest_resina: 1.3,
    forest_orquidea: 1.05,
    forest_ceramica: 1.3,
  },
  parintins: {
    fish_jaraqui: 1.3,
    fish_matrinxa: 1.25,
    fish_tucunare: 1.2,
    fish_tambaqui: 1.1,
    fish_pirarucu: 1.0,
    fruit_acai: 1.3,
    fruit_cupuacu: 1.3,
    fruit_castanha: 1.2,
    forest_resina: 1.25,
    forest_orquidea: 1.35,
    forest_ceramica: 1.4,
  },
};

const TIME_PRICE_MULT: Record<TimeOfDayPreset, Record<TradeItemMeta['category'], number>> = {
  manha: {
    peixe: 1.2, // Feira do Peixe da Manhã paga mais por peixe fresco!
    fruta: 1.15,
    floresta: 0.95,
  },
  entardecer: {
    peixe: 1.0,
    fruta: 1.05,
    floresta: 1.05,
  },
  crepusculo: {
    peixe: 0.9,
    fruta: 0.95,
    floresta: 1.25, // Feira Noturna valoriza relíquias, orquídeas e resinas raras!
  },
};

export interface MarketPriceQuote {
  unitPrice: number;
  basePrice: number;
  trend: 'alta' | 'normal' | 'baixa';
  reason: string;
}

export function getMarketPrice(
  itemId: TradeItemId,
  municipality: MunicipalityId,
  timeOfDay: TimeOfDayPreset,
): MarketPriceQuote {
  const item = TRADE_ITEMS[itemId];
  const mMult = MUNICIPALITY_PRICE_MULT[municipality][itemId] ?? 1.0;
  const tMult = TIME_PRICE_MULT[timeOfDay][item.category];
  const combined = mMult * tMult;
  const unitPrice = Math.max(4, Math.round(item.basePrice * combined));
  const trend: 'alta' | 'normal' | 'baixa' =
    combined >= 1.15 ? 'alta' : combined <= 0.92 ? 'baixa' : 'normal';

  let reason = 'Preço padrão do porto';
  if (timeOfDay === 'manha' && item.category === 'peixe') {
    reason = 'Feira da Manhã: alta procura por peixe fresco';
  } else if (timeOfDay === 'crepusculo' && item.category === 'floresta') {
    reason = 'Feira Noturna: colecionadores pagam mais por itens da mata';
  } else if (mMult >= 1.2) {
    reason = 'Alta demanda neste município';
  } else if (mMult <= 0.92) {
    reason = 'Abundante nesta região (vale mais em outro porto)';
  }

  return {
    unitPrice,
    basePrice: item.basePrice,
    trend,
    reason,
  };
}

// ── Fishing Tables & Timing Minigame Logic ──

export interface FishTableEntry {
  fishId: TradeItemId;
  weight: number;
}

const MUNICIPALITY_FISH_POOLS: Record<MunicipalityId, FishTableEntry[]> = {
  manaus: [
    { fishId: 'fish_jaraqui', weight: 46 },
    { fishId: 'fish_matrinxa', weight: 32 },
    { fishId: 'fish_tucunare', weight: 16 },
    { fishId: 'fish_tambaqui', weight: 5 },
    { fishId: 'fish_pirarucu', weight: 1 },
  ],
  careiro: [
    { fishId: 'fish_jaraqui', weight: 22 },
    { fishId: 'fish_tambaqui', weight: 34 },
    { fishId: 'fish_tucunare', weight: 26 },
    { fishId: 'fish_matrinxa', weight: 11 },
    { fishId: 'fish_pirarucu', weight: 7 },
  ],
  novo_airao: [
    { fishId: 'fish_matrinxa', weight: 28 },
    { fishId: 'fish_tucunare', weight: 38 },
    { fishId: 'fish_tambaqui', weight: 20 },
    { fishId: 'fish_pirarucu', weight: 10 },
    { fishId: 'fish_jaraqui', weight: 4 },
  ],
  parintins: [
    { fishId: 'fish_tambaqui', weight: 32 },
    { fishId: 'fish_tucunare', weight: 28 },
    { fishId: 'fish_pirarucu', weight: 24 },
    { fishId: 'fish_matrinxa', weight: 10 },
    { fishId: 'fish_jaraqui', weight: 6 },
  ],
};

export function getLocalFishSpecies(municipality: MunicipalityId): TradeItemId[] {
  return MUNICIPALITY_FISH_POOLS[municipality]
    .filter((e) => e.weight >= 5)
    .map((e) => e.fishId);
}

export function rollFishCatch(
  municipality: MunicipalityId,
  rodLevel: 1 | 2 | 3,
  usedBait: boolean,
  roll01: number = Math.random(),
): TradeItemMeta {
  const pool = MUNICIPALITY_FISH_POOLS[municipality];
  const rareBonus = (rodLevel - 1) * 0.45 + (usedBait ? 0.55 : 0);

  const weighted = pool.map((entry) => {
    const meta = TRADE_ITEMS[entry.fishId];
    const mult =
      meta.rarity === 'lendario'
        ? 1 + rareBonus * 1.6
        : meta.rarity === 'raro'
          ? 1 + rareBonus * 1.2
          : meta.rarity === 'incomum'
            ? 1 + rareBonus * 0.5
            : Math.max(0.45, 1 - rareBonus * 0.25);
    return {
      fishId: entry.fishId,
      w: entry.weight * mult,
    };
  });

  const totalW = weighted.reduce((acc, e) => acc + e.w, 0);
  let target = Math.max(0, Math.min(0.999999, roll01)) * totalW;
  for (const e of weighted) {
    target -= e.w;
    if (target <= 0) {
      return TRADE_ITEMS[e.fishId];
    }
  }
  return TRADE_ITEMS[weighted[weighted.length - 1].fishId];
}

export interface FishingGaugeConfig {
  greenStart: number; // 0..100
  greenEnd: number; // 0..100
  goldStart: number; // 0..100
  goldEnd: number; // 0..100
  cursorSpeed: number; // units per second (0..100)
}

export function getFishingGaugeConfig(
  fish: TradeItemMeta,
  rodLevel: 1 | 2 | 3,
  usedBait: boolean,
): FishingGaugeConfig {
  const baseWidth =
    fish.rarity === 'lendario'
      ? 16
      : fish.rarity === 'raro'
        ? 22
        : fish.rarity === 'incomum'
          ? 28
          : 34;
  const width = Math.min(54, baseWidth + (rodLevel - 1) * 7 + (usedBait ? 6 : 0));
  const center = 50;
  const greenStart = center - width / 2;
  const greenEnd = center + width / 2;
  const goldHalf = Math.max(3.5, width * 0.19);
  const baseSpeed =
    fish.rarity === 'lendario'
      ? 122
      : fish.rarity === 'raro'
        ? 102
        : fish.rarity === 'incomum'
          ? 86
          : 72;
  const cursorSpeed = Math.max(54, baseSpeed - (rodLevel - 1) * 10);

  return {
    greenStart,
    greenEnd,
    goldStart: center - goldHalf,
    goldEnd: center + goldHalf,
    cursorSpeed,
  };
}

export interface FishingTimingResult {
  caught: boolean;
  perfectGold: boolean;
  bonusNetFish: boolean;
}

export function evaluateFishingTiming(
  cursorPos: number,
  gauge: FishingGaugeConfig,
  hasNet: boolean,
): FishingTimingResult {
  const caught = cursorPos >= gauge.greenStart && cursorPos <= gauge.greenEnd;
  const perfectGold = cursorPos >= gauge.goldStart && cursorPos <= gauge.goldEnd;
  return {
    caught,
    perfectGold,
    bonusNetFish: caught && perfectGold && hasNet,
  };
}

// ── "Montanha do Tesouro" Style Math Trade Challenges ──

export interface ShopMathChallenge {
  topicBadge: string;
  vendorLine: string;
  question: string;
  options: Array<{ id: string; label: string; value: number }>;
  correctOptionId: string;
  hint: string;
  explanation: string;
}

function buildOptions(
  correctValue: number,
  distractors: number[],
  unitPrefix = 'R$ ',
  unitSuffix = '',
): { options: Array<{ id: string; label: string; value: number }>; correctOptionId: string } {
  const uniqueVals = new Set<number>([correctValue]);
  for (const d of distractors) {
    if (d > 0 && d !== correctValue && uniqueVals.size < 4) {
      uniqueVals.add(d);
    }
  }
  let bump = 2;
  while (uniqueVals.size < 4) {
    const candidate = correctValue + bump;
    if (!uniqueVals.has(candidate)) uniqueVals.add(candidate);
    bump += 3;
  }

  const sorted = Array.from(uniqueVals).sort((a, b) => a - b);
  const ids = ['a', 'b', 'c', 'd'];
  let correctOptionId = 'a';
  const options = sorted.map((val, idx) => {
    const id = ids[idx];
    if (val === correctValue) correctOptionId = id;
    const formatted = Number.isInteger(val) ? String(val) : val.toFixed(1).replace('.', ',');
    return {
      id,
      value: val,
      label: `${unitPrefix}${formatted}${unitSuffix}`,
    };
  });

  return { options, correctOptionId };
}

export interface TradeMathInput {
  mode: 'buy' | 'sell';
  municipality: MunicipalityId;
  ageProfile: AgeProfile;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  weightKg?: number;
}

export function generateShopMathChallenge(input: TradeMathInput): ShopMathChallenge {
  const { mode, municipality, ageProfile, itemName, quantity, unitPrice, totalPrice } = input;
  const isMirim = ageProfile === 'mirim_5_8';
  const isNaturalista = ageProfile === 'naturalista_12_14';

  // 1. MANAUS: Soma e Subtração (Troco ou Soma de feira)
  if (municipality === 'manaus') {
    if (mode === 'buy') {
      const bill = totalPrice <= 20 ? 20 : totalPrice <= 50 ? 50 : totalPrice <= 100 ? 100 : 150;
      const change = bill - totalPrice;
      if (change > 0 && !isMirim) {
        const { options, correctOptionId } = buildOptions(change, [
          change + 4,
          Math.max(1, change - 5),
          change + 10,
        ]);
        return {
          topicBadge: 'Manaus · Subtração e Troco',
          vendorLine: `Você está comprando ${itemName} por R$ ${totalPrice}.`,
          question: `Se você pagar com uma nota de R$ ${bill}, quanto deve receber de troco?`,
          options,
          correctOptionId,
          hint: `Faça a subtração: R$ ${bill} − R$ ${totalPrice}.`,
          explanation: `R$ ${bill} − R$ ${totalPrice} = R$ ${change} de troco!`,
        };
      }
      const extraTax = isMirim ? 3 : 6;
      const sumTotal = totalPrice + extraTax;
      const { options, correctOptionId } = buildOptions(sumTotal, [
        sumTotal - 2,
        sumTotal + 4,
        Math.max(2, totalPrice - extraTax),
      ]);
      return {
        topicBadge: 'Manaus · Soma de Feira',
        vendorLine: `Na Feira de Manaus, ${itemName} custa R$ ${totalPrice}.`,
        question: `Se você adicionar uma sacola térmica de R$ ${extraTax}, quanto paga no total?`,
        options,
        correctOptionId,
        hint: `Some os dois valores: ${totalPrice} + ${extraTax}.`,
        explanation: `${totalPrice} + ${extraTax} = R$ ${sumTotal}!`,
      };
    }

    // Sell in Manaus
    const bonusTip = isMirim ? 4 : 8;
    const sumSale = totalPrice + bonusTip;
    const { options, correctOptionId } = buildOptions(sumSale, [
      sumSale - 3,
      sumSale + 5,
      Math.max(2, totalPrice - bonusTip),
    ]);
    return {
      topicBadge: 'Manaus · Soma na Venda',
      vendorLine: `Sua venda de ${quantity}× ${itemName} vale R$ ${totalPrice} aqui no porto!`,
      question: `Com um bônus de frescor de R$ ${bonusTip}, quanto você recebe ao todo?`,
      options,
      correctOptionId,
      hint: `Junte o valor da venda (${totalPrice}) com o bônus (${bonusTip}).`,
      explanation: `R$ ${totalPrice} + R$ ${bonusTip} = R$ ${sumSale}!`,
    };
  }

  // 2. CAREIRO DA VÁRZEA: Multiplicação
  if (municipality === 'careiro') {
    const multQty = quantity > 1 ? quantity : isMirim ? 2 : isNaturalista ? 4 : 3;
    const multUnit = quantity > 1 ? unitPrice : Math.max(4, Math.round(totalPrice / multQty));
    const exactProd = multQty * multUnit;
    const { options, correctOptionId } = buildOptions(exactProd, [
      exactProd + multUnit,
      Math.max(2, exactProd - multUnit),
      multQty + multUnit,
    ]);
    return {
      topicBadge: 'Careiro da Várzea · Multiplicação',
      vendorLine:
        mode === 'buy'
          ? `Na barraca de Careiro, cada unidade sai por R$ ${multUnit}.`
          : `Um comprador de Careiro quer levar ${multQty} lotes de ${itemName}!`,
      question: `${multQty} unidades custam R$ ${multUnit} cada. Qual é o valor total (${multQty} × R$ ${multUnit})?`,
      options,
      correctOptionId,
      hint: `Multiplique ${multQty} × ${multUnit} (ou some ${multUnit} repetido ${multQty} vezes).`,
      explanation: `${multQty} × R$ ${multUnit} = R$ ${exactProd}!`,
    };
  }

  // 3. NOVO AIRÃO: Divisão e Frações
  if (municipality === 'novo_airao') {
    if (isMirim) {
      // Friendly half (1/2)
      const evenBase = totalPrice % 2 === 0 ? totalPrice : totalPrice + 1;
      const half = evenBase / 2;
      const { options, correctOptionId } = buildOptions(half, [
        half + 4,
        Math.max(2, half - 3),
        evenBase - 2,
      ]);
      return {
        topicBadge: 'Novo Airão · Metade (1/2)',
        vendorLine: `Em Novo Airão, dois barqueiros dividem igualmente uma conta de R$ ${evenBase}.`,
        question: `Quanto é a metade (1/2) de R$ ${evenBase}?`,
        options,
        correctOptionId,
        hint: `Divida ${evenBase} em 2 partes iguais: ${evenBase} ÷ 2.`,
        explanation: `A metade de R$ ${evenBase} é R$ ${half}!`,
      };
    }

    const divisor = isNaturalista ? 4 : 3;
    const divisibleTotal = Math.max(divisor * 4, Math.round(totalPrice / divisor) * divisor);
    const share = divisibleTotal / divisor;
    const { options, correctOptionId } = buildOptions(share, [
      share + divisor,
      Math.max(2, share - 2),
      share * 2,
    ]);
    return {
      topicBadge: `Novo Airão · Divisão e Fração (1/${divisor})`,
      vendorLine: `Na Feira de Anavilhanas, uma carga de ${itemName} soma R$ ${divisibleTotal}.`,
      question: `Se o valor de R$ ${divisibleTotal} for dividido igualmente em ${divisor} partes (1/${divisor}), quanto vale cada parte?`,
      options,
      correctOptionId,
      hint: `Divida o valor total por ${divisor}: ${divisibleTotal} ÷ ${divisor}.`,
      explanation: `R$ ${divisibleTotal} ÷ ${divisor} = R$ ${share} por parte!`,
    };
  }

  // 4. PARINTINS: Porcentagem e Problemas de Várias Etapas
  const baseRounded = Math.max(20, Math.round(totalPrice / 10) * 10);
  const pct = isMirim ? 10 : isNaturalista ? 25 : 20;
  // Ensure clean integer percentage
  const cleanBase = pct === 25 ? Math.max(20, Math.round(baseRounded / 20) * 20) : baseRounded;
  const discountVal = Math.round((cleanBase * pct) / 100);

  if (mode === 'buy') {
    const finalPrice = cleanBase - discountVal;
    const { options, correctOptionId } = buildOptions(finalPrice, [
      cleanBase - pct,
      finalPrice + 5,
      Math.max(4, finalPrice - 6),
    ]);
    return {
      topicBadge: 'Parintins · Porcentagem e Etapas',
      vendorLine: `Na Feira de Parintins, ${itemName} tem preço base R$ ${cleanBase} com ${pct}% de desconto!`,
      question: `Primeiro calcule ${pct}% de R$ ${cleanBase}, depois subtraia do preço. Quanto você paga com desconto?`,
      options,
      correctOptionId,
      hint: `${pct}% de ${cleanBase} é R$ ${discountVal}. Agora faça ${cleanBase} − ${discountVal}.`,
      explanation: `${pct}% de R$ ${cleanBase} = R$ ${discountVal}. Logo, R$ ${cleanBase} − R$ ${discountVal} = R$ ${finalPrice}!`,
    };
  }

  // Sell in Parintins: multi-step bonus %
  const finalSale = cleanBase + discountVal;
  const { options, correctOptionId } = buildOptions(finalSale, [
    cleanBase + pct,
    finalSale + 6,
    Math.max(4, finalSale - 5),
  ]);
  return {
    topicBadge: 'Parintins · Porcentagem e Bônus',
    vendorLine: `No festival de Parintins, sua venda de R$ ${cleanBase} recebe +${pct}% de valorização!`,
    question: `Calcule +${pct}% sobre R$ ${cleanBase} e some ao total. Quanto você vai faturar?`,
    options,
    correctOptionId,
    hint: `${pct}% de ${cleanBase} vale R$ ${discountVal}. Some ${cleanBase} + ${discountVal}.`,
    explanation: `${pct}% de R$ ${cleanBase} = R$ ${discountVal}. Total: R$ ${cleanBase} + R$ ${discountVal} = R$ ${finalSale}!`,
  };
}

export function computeTradeSettlement(
  mode: 'buy' | 'sell',
  baseTotal: number,
  outcome: 'correct_first' | 'correct_retry' | 'penalty_accept',
): { finalAmount: number; modifierLabel: string } {
  if (mode === 'buy') {
    if (outcome === 'correct_first') {
      const discounted = Math.max(1, Math.round(baseTotal * 0.85));
      return { finalAmount: discounted, modifierLabel: 'Desconto -15% por acertar de primeira!' };
    }
    if (outcome === 'correct_retry') {
      return { finalAmount: baseTotal, modifierLabel: 'Preço normal da feira (acertou na revisão)' };
    }
    const surcharge = Math.max(baseTotal + 2, Math.round(baseTotal * 1.15));
    return { finalAmount: surcharge, modifierLabel: 'Preço +15% sem resolver o desafio' };
  }

  // Sell
  if (outcome === 'correct_first') {
    const bonused = Math.max(baseTotal + 2, Math.round(baseTotal * 1.15));
    return { finalAmount: bonused, modifierLabel: 'Bônus +15% por acertar de primeira!' };
  }
  if (outcome === 'correct_retry') {
    return { finalAmount: baseTotal, modifierLabel: 'Valor normal da feira (acertou na revisão)' };
  }
  const reduced = Math.max(1, Math.round(baseTotal * 0.9));
  return { finalAmount: reduced, modifierLabel: 'Venda -10% sem resolver o desafio' };
}

import type {
  FishRarity,
  GearState,
  GradeBand,
  InventoryMap,
  MunicipalityId,
  ShopItemId,
  TimeOfDayPreset,
  TradeItemId,
} from '../types/game';
import { formatBRL } from '../data/format';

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
  /**
   * false = nunca se vende na feira (pirarucu fora de manejo, foto de
   * cerâmica antiga, foto de orquídea rara). O destino certo é registrar/
   * soltar e ganhar recompensa de conservação — ver `getConservationReward`.
   * Espécies com defeso (tambaqui, matrinxã) são vendáveis fora do defeso;
   * quem decide no mês é `isSellableItem`.
   */
  sellable?: boolean;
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
    description:
      'Peixe ágil de águas claras. Tem defeso na piracema (meados de novembro a meados de março): nessa época, solte!',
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
    description:
      'Peixe nobre da várzea. Defeso de outubro a março e tamanho mínimo de 55 cm: no defeso ou pequeno, solte para crescer e reproduzir.',
  },
  fish_pirarucu: {
    id: 'fish_pirarucu',
    name: 'Pirarucu',
    category: 'peixe',
    rarity: 'lendario',
    weightKg: 8.0,
    // Não é mercadoria: fora de área de manejo autorizada, pirarucu não se
    // vende nem se come no jogo — fotografa, solta e ganha selo de conservação.
    basePrice: 0,
    sellable: false,
    description:
      'O gigante dos rios amazônicos. Só pode ser pescado em área de manejo autorizada (mínimo de 1,50 m); aqui, o certo é soltar e proteger.',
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
    // Não é loot: orquídea rara se fotografa e fica na mata. O item guardado
    // é o REGISTRO (foto), que rende recompensa de conservação, não venda.
    name: 'Foto de Orquídea Rara',
    category: 'floresta',
    rarity: 'raro',
    weightKg: 0.1,
    basePrice: 0,
    sellable: false,
    description:
      'Registro fotográfico de uma orquídea rara do igapó. A flor fica na mata para dar sementes; a foto vira página do Atlas.',
  },
  forest_ceramica: {
    id: 'forest_ceramica',
    // Cerâmica antiga é patrimônio arqueológico: não se retira nem se vende.
    name: 'Foto de Cerâmica Antiga',
    category: 'floresta',
    rarity: 'lendario',
    weightKg: 0.1,
    basePrice: 0,
    sellable: false,
    description:
      'Registro fotográfico de cerâmica antiga ribeirinha. Peça antiga é patrimônio: fotografe, deixe no lugar e avise os mais velhos da comunidade.',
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
    description:
      'Aumenta a barra verde na pesca e ajuda a fisgar peixes maiores — respeitando defeso e tamanho mínimo: peixe protegido se solta!',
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
    // Id interno mantido por compatibilidade; o item NÃO é antídoto:
    // soro antiofídico só existe em hospital. O kit apenas estabiliza.
    id: 'antidote_pack',
    name: 'Kit de Primeiros Socorros',
    kind: 'consumable',
    unitLabel: 'kits',
    bundleQty: 2,
    unitPrice: 12,
    weightKg: 1.0,
    description:
      'Dois kits de primeiros socorros [2]: limpam e protegem o ferimento e estabilizam até chegar ajuda. Picada de cobra não se cura com kit — soro é só no hospital!',
    benefitSummary: '+2 Kits · Estabiliza até o hospital',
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

// ── Conservação: defeso, tamanho mínimo e soltura recompensada ──
//
// Meses aproximados (educativo, bacia Amazônica/Amazonas):
// - Tambaqui: defeso de 1º de outubro a 31 de março; tamanho mínimo 55 cm.
// - Matrinxã: defeso da piracema, meados de novembro a meados de março
//   (aqui simplificado para novembro–março); mínimo aproximado de 35 cm.
// - Pirarucu: defeso de dezembro a maio e, no Amazonas, só em área de
//   manejo autorizada o ano todo; mínimo de 1,50 m. No jogo ele NUNCA é
//   vendável — soltura obrigatória recompensada.
// - Jaraqui (mín. ~20 cm) e tucunaré (mín. ~25 cm): sem defeso específico
//   aqui, mas abaixo do tamanho mínimo também se solta.
export interface FishConservationRule {
  fishId: TradeItemId;
  /** Meses (1–12) em que a espécie está em defeso. */
  defesoMonths: number[];
  defesoLabel: string;
  minSizeCm: number;
  /** true = só manejo autorizado; no jogo, nunca vendável. */
  manejoOnly: boolean;
  releaseRewardCoins: number;
}

export const FISH_CONSERVATION_RULES: Partial<Record<TradeItemId, FishConservationRule>> = {
  fish_jaraqui: {
    fishId: 'fish_jaraqui',
    defesoMonths: [],
    defesoLabel: 'sem defeso específico',
    minSizeCm: 20,
    manejoOnly: false,
    releaseRewardCoins: 6,
  },
  fish_matrinxa: {
    fishId: 'fish_matrinxa',
    defesoMonths: [11, 12, 1, 2, 3],
    defesoLabel: 'defeso da piracema (meados de novembro a meados de março)',
    minSizeCm: 35,
    manejoOnly: false,
    releaseRewardCoins: 12,
  },
  fish_tucunare: {
    fishId: 'fish_tucunare',
    defesoMonths: [],
    defesoLabel: 'sem defeso específico',
    minSizeCm: 25,
    manejoOnly: false,
    releaseRewardCoins: 10,
  },
  fish_tambaqui: {
    fishId: 'fish_tambaqui',
    defesoMonths: [10, 11, 12, 1, 2, 3],
    defesoLabel: 'defeso do tambaqui (outubro a março)',
    minSizeCm: 55,
    manejoOnly: false,
    releaseRewardCoins: 18,
  },
  fish_pirarucu: {
    fishId: 'fish_pirarucu',
    defesoMonths: [12, 1, 2, 3, 4, 5],
    defesoLabel: 'defeso do pirarucu (dezembro a maio) e só manejo autorizado',
    minSizeCm: 150,
    manejoOnly: true,
    releaseRewardCoins: 40,
  },
};

export function currentMonth(): number {
  return new Date().getMonth() + 1;
}

export function isInDefeso(fishId: TradeItemId, month: number = currentMonth()): boolean {
  const rule = FISH_CONSERVATION_RULES[fishId];
  return rule ? rule.defesoMonths.includes(month) : false;
}

/**
 * Pode vender na feira neste mês? Pirarucu/foto de cerâmica/foto de
 * orquídea nunca; tambaqui e matrinxã não durante o defeso.
 */
export function isSellableItem(itemId: TradeItemId, month: number = currentMonth()): boolean {
  const meta = TRADE_ITEMS[itemId];
  if (meta.sellable === false) return false;
  if (isInDefeso(itemId, month)) return false;
  return true;
}

export interface ConservationReward {
  coins: number;
  points: number;
  sealLabel: string;
  message: string;
}

/** Recompensa por soltar o peixe / registrar a foto em vez de vender. */
export function getConservationReward(itemId: TradeItemId): ConservationReward {
  const meta = TRADE_ITEMS[itemId];
  const rule = FISH_CONSERVATION_RULES[itemId];
  if (rule) {
    return {
      coins: rule.releaseRewardCoins,
      points: rule.releaseRewardCoins,
      sealLabel: 'Selo Guardião das Águas',
      message: `${meta.name} solto com cuidado! Peixe vivo no rio vale mais que peixe vendido: ele cresce, reproduz e volta um dia.`,
    };
  }
  const coins = meta.rarity === 'lendario' ? 30 : meta.rarity === 'raro' ? 20 : 10;
  return {
    coins,
    points: coins,
    sealLabel: 'Selo Guardião da Floresta',
    message:
      itemId === 'forest_ceramica'
        ? 'Foto registrada e peça deixada no lugar! Cerâmica antiga é patrimônio de todos — quem protege, ganha o selo.'
        : 'Foto registrada e flor deixada na mata! Orquídea rara viva dá sementes e novas flores.',
  };
}

export const FISH_SIZE_RANGE_CM: Partial<Record<TradeItemId, [number, number]>> = {
  fish_jaraqui: [15, 32],
  fish_matrinxa: [25, 50],
  fish_tucunare: [18, 45],
  fish_tambaqui: [35, 80],
  fish_pirarucu: [90, 220],
};

/** Tamanho sorteado do peixe fisgado (cm), para checar o mínimo da espécie. */
export function rollFishSizeCm(fishId: TradeItemId, rng: () => number = Math.random): number {
  const range = FISH_SIZE_RANGE_CM[fishId] ?? [20, 40];
  return Math.round(range[0] + rng() * (range[1] - range[0]));
}

export interface CatchLegality {
  canKeep: boolean;
  canSell: boolean;
  mustRelease: boolean;
  reason: 'ok' | 'defeso' | 'undersized' | 'manejo_only' | 'not_sellable';
  educationalMessage: string;
  releaseReward: ConservationReward;
}

/**
 * Decide o destino de um peixe fisgado: pode ficar/vender ou deve soltar
 * (defeso, abaixo do tamanho mínimo ou espécie só de manejo).
 */
export function evaluateCatchLegality(
  fishId: TradeItemId,
  input: { month?: number; sizeCm?: number } = {},
): CatchLegality {
  const meta = TRADE_ITEMS[fishId];
  const rule = FISH_CONSERVATION_RULES[fishId];
  const month = input.month ?? currentMonth();
  const releaseReward = getConservationReward(fishId);

  if (!rule || meta.sellable === false) {
    return {
      canKeep: false,
      canSell: false,
      mustRelease: true,
      reason: rule?.manejoOnly ? 'manejo_only' : 'not_sellable',
      educationalMessage: rule?.manejoOnly
        ? `${meta.name} só pode ser pescado em área de manejo autorizada. Aqui a gente fotografa, solta e ganha o ${releaseReward.sealLabel}!`
        : `${meta.name} não se vende: registra e devolve para a natureza.`,
      releaseReward,
    };
  }
  if (isInDefeso(fishId, month)) {
    return {
      canKeep: false,
      canSell: false,
      mustRelease: true,
      reason: 'defeso',
      educationalMessage: `É época de ${rule.defesoLabel}: o ${meta.name.toLowerCase()} está se reproduzindo. Solte com cuidado e ganhe o ${releaseReward.sealLabel}!`,
      releaseReward,
    };
  }
  if (input.sizeCm !== undefined && input.sizeCm < rule.minSizeCm) {
    return {
      canKeep: false,
      canSell: false,
      mustRelease: true,
      reason: 'undersized',
      educationalMessage: `Esse ${meta.name.toLowerCase()} tem ${input.sizeCm} cm, abaixo do tamanho mínimo de ${rule.minSizeCm} cm. Solte para ele crescer!`,
      releaseReward,
    };
  }
  return {
    canKeep: true,
    canSell: true,
    mustRelease: false,
    reason: 'ok',
    educationalMessage: `${meta.name} dentro das regras: fora do defeso e acima do tamanho mínimo.`,
    releaseReward,
  };
}

// ── Dynamic Market Pricing by Municipality + Time of Day ──

export const MUNICIPALITY_PRICE_MULT: Record<MunicipalityId, Partial<Record<TradeItemId, number>>> = {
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

export const TIME_PRICE_MULT: Record<TimeOfDayPreset, Record<TradeItemMeta['category'], number>> = {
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
  /** false = a feira não compra (defeso ou item de conservação); preço 0. */
  sellable: boolean;
}

export function getMarketPrice(
  itemId: TradeItemId,
  municipality: MunicipalityId,
  timeOfDay: TimeOfDayPreset,
  month: number = currentMonth(),
): MarketPriceQuote {
  const item = TRADE_ITEMS[itemId];

  // A feira não compra peixe em defeso nem item de conservação: preço zero
  // e o motivo educativo na tela, em vez de premiar a captura proibida.
  if (!isSellableItem(itemId, month)) {
    const rule = FISH_CONSERVATION_RULES[itemId];
    const reason =
      item.sellable === false
        ? item.category === 'peixe'
          ? 'Não se vende: só manejo autorizado — solte e ganhe selo de conservação'
          : 'Não se vende: registro fotográfico de conservação'
        : `Em ${rule?.defesoLabel ?? 'defeso'}: a feira não compra — solte e ganhe selo de conservação`;
    return { unitPrice: 0, basePrice: item.basePrice, trend: 'normal', reason, sellable: false };
  }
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
    reason = 'Feira Noturna: produtos manejados da mata valem mais';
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
    sellable: true,
  };
}

// ── Fishing Tables & Timing Minigame Logic ──

export interface FishTableEntry {
  fishId: TradeItemId;
  weight: number;
}

export const MUNICIPALITY_FISH_POOLS: Record<MunicipalityId, FishTableEntry[]> = {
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

// ── Conta da feira: a pergunta É a conta real da transação ──
//
// Regra central: a resposta correta é EXATAMENTE o valor que a criança paga
// (compra) ou recebe (venda) — em 100% das transações, não uma conta
// parecida. Cada município treina um tópico, mas todos montam uma expressão
// cujo resultado é o total real: soma de parcelas, nota menos troco,
// quantidade × preço unitário, divisão de um lote, preço com desconto/bônus
// percentual. O preço final nunca muda por acertar ou errar (ver
// `computeTradeSettlement`): errar não gera desconto nem preço pior
// explorável, e acertar rende respeito/selo, não dinheiro a mais.

export interface ShopMathChallenge {
  topicBadge: string;
  vendorLine: string;
  question: string;
  options: Array<{ id: string; label: string; value: number }>;
  correctOptionId: string;
  hint: string;
  explanation: string;
}

function shuffleWith<T>(rng: () => number, items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Alternativas embaralhadas (nunca ordenadas): a correta pode ser a menor,
 * a maior ou a do meio — posição não entrega a resposta.
 */
function buildOptions(
  correctValue: number,
  distractors: number[],
  rng: () => number,
): { options: Array<{ id: string; label: string; value: number }>; correctOptionId: string } {
  const uniqueVals = new Set<number>([correctValue]);
  for (const d of shuffleWith(rng, distractors)) {
    const rounded = Math.round(d * 100) / 100;
    if (rounded > 0 && rounded !== correctValue && uniqueVals.size < 4) {
      uniqueVals.add(rounded);
    }
  }
  let bump = 2;
  while (uniqueVals.size < 4) {
    const candidate = correctValue + bump;
    if (!uniqueVals.has(candidate)) uniqueVals.add(candidate);
    bump += 3;
  }

  const ordered = shuffleWith(rng, Array.from(uniqueVals));
  const ids = ['a', 'b', 'c', 'd'];
  let correctOptionId = 'a';
  const options = ordered.map((val, idx) => {
    const id = ids[idx];
    if (val === correctValue) correctOptionId = id;
    return { id, value: val, label: formatBRL(val) };
  });

  return { options, correctOptionId };
}

export interface TradeMathInput {
  mode: 'buy' | 'sell';
  municipality: MunicipalityId;
  gradeBand: GradeBand;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  weightKg?: number;
  /** rng injetável para testes; padrão Math.random. */
  rng?: () => number;
}

/** Topic each port trains, by grade band; also the header of the market dialog. */
export const MARKET_MATH_TOPIC: Record<GradeBand, Record<MunicipalityId, string>> = {
  cartografo_9_11: {
    manaus: 'Manaus · Soma e Troco',
    careiro: 'Careiro da Várzea · Proporção',
    novo_airao: 'Novo Airão · Frações',
    parintins: 'Parintins · Porcentagem',
  },
  naturalista_12_14: {
    manaus: 'Manaus · Equação',
    careiro: 'Careiro da Várzea · Sistema',
    novo_airao: 'Novo Airão · Função',
    parintins: 'Parintins · Porcentagem inversa',
  },
};

function tradeDistractors(total: number, extra: number[]): number[] {
  return [
    total + Math.max(2, Math.round(total * 0.1)),
    Math.max(1, total - Math.max(2, Math.round(total * 0.1))),
    total + Math.max(5, Math.round(total * 0.25)),
    Math.max(1, Math.round(total / 2)),
    total * 2,
    ...extra,
  ];
}

/** 8th-9th: the real total is the unknown, so the player has to write the equation. */
function generateAlgebraicTrade(input: TradeMathInput, rng: () => number): ShopMathChallenge {
  const { mode, municipality, itemName, totalPrice: total } = input;
  const buying = mode === 'buy';
  const question = `Quanto você vai ${buying ? 'pagar' : 'receber'}?`;
  const closing = `Esse é o valor real que você vai ${buying ? 'pagar' : 'receber'}!`;
  const topicBadge = MARKET_MATH_TOPIC.naturalista_12_14[municipality];

  if (municipality === 'manaus') {
    // A freight equal to the answer would give it away.
    const freights = [6, 8, 10, 12].filter((value) => value !== total);
    const freight = freights[Math.floor(rng() * freights.length)];
    const sum = 2 * total + freight;
    return {
      topicBadge,
      vendorLine: buying
        ? `Você e outro barqueiro compram ${itemName}, cada um pelo mesmo preço. Ele paga também o frete de ${formatBRL(freight)}. A conta dos dois dá ${formatBRL(sum)}.`
        : `Você e outro barqueiro vendem ${itemName}, cada um pelo mesmo preço. Ele recebe também ${formatBRL(freight)} de frete. Os dois juntos recebem ${formatBRL(sum)}.`,
      question,
      ...buildOptions(total, tradeDistractors(total, [sum / 2, total + freight]), rng),
      hint: `Chame a sua parte de x. A do outro é x + ${freight}, e as duas somam ${sum}.`,
      explanation: `2x + ${freight} = ${sum}, então x = ${formatBRL(total)}. ${closing}`,
    };
  }

  if (municipality === 'careiro') {
    const other = Math.max(1, Math.round(total * (0.3 + rng() * 0.4)));
    const sum = total + other;
    const difference = total - other;
    return {
      topicBadge,
      vendorLine: `${buying ? 'A sua compra' : 'A sua venda'} de ${itemName} e a do vizinho somam ${formatBRL(sum)}. A sua vale ${formatBRL(difference)} a mais que a dele.`,
      question,
      ...buildOptions(total, tradeDistractors(total, [other, sum / 2, difference]), rng),
      hint: `Sua parte x, a do vizinho y: x + y = ${sum} e x − y = ${difference}. Some as duas equações.`,
      explanation: `2x = ${sum} + ${difference} = ${2 * total}, então x = ${formatBRL(total)}. ${closing}`,
    };
  }

  if (municipality === 'novo_airao') {
    // Two known points of a straight line, then the value at a third distance.
    const [near, far, target] = total > 5 ? [2, 4, 7] : [1, 2, 3];
    const maxPerKm = Math.max(1, Math.min(9, Math.floor((total - 1) / (target - near))));
    const perKm = 1 + Math.floor(rng() * maxPerKm);
    const priceAt = (km: number) => total - perKm * (target - km);
    const fixed = priceAt(0);
    return {
      topicBadge,
      vendorLine: `O preço de ${itemName} com entrega sobe sempre igual por km: ${near} km, ${formatBRL(priceAt(near))}; ${far} km, ${formatBRL(priceAt(far))}. A sua entrega é de ${target} km.`,
      question,
      ...buildOptions(total, tradeDistractors(total, [priceAt(near) + priceAt(far), total + perKm]), rng),
      hint: `Ache quanto o preço sobe por km entre ${near} e ${far} km. Depois continue até ${target} km.`,
      explanation: `São ${formatBRL(perKm)} por km: p(d) = ${fixed === 0 ? '' : `${fixed} + `}${perKm}d. p(${target}) = ${formatBRL(total)}. ${closing}`,
    };
  }

  // Parintins: only the value of the percentage is known, not the original price.
  const percents = buying
    ? [20, ...(total % 3 === 0 ? [25, 40] : []), ...(total % 9 === 0 ? [10] : [])]
    : [25, ...(total % 3 === 0 ? [50] : []), ...(total % 6 === 0 ? [20] : [])];
  const pct = percents[Math.floor(rng() * percents.length)];
  const base = Math.round((total / (1 + (buying ? -pct : pct) / 100)) * 100) / 100;
  const part = Math.round(Math.abs(base - total) * 100) / 100;
  return {
    topicBadge,
    vendorLine: buying
      ? `${itemName} está com ${pct}% de desconto, e isso tira ${formatBRL(part)} do preço.`
      : `No festival, a sua venda de ${itemName} valorizou ${pct}%, e isso acrescentou ${formatBRL(part)}.`,
    question,
    ...buildOptions(total, tradeDistractors(total, [base, part]), rng),
    hint: `Se ${pct}% do preço antigo valem ${formatBRL(part)}, quanto valem 100%? Depois ${buying ? 'tire o desconto' : 'some o aumento'}.`,
    explanation: `${pct}% de x = ${formatBRL(part)}, então x = ${formatBRL(base)}. ${formatBRL(base)} ${buying ? '−' : '+'} ${formatBRL(part)} = ${formatBRL(total)}. ${closing}`,
  };
}

export function generateShopMathChallenge(input: TradeMathInput): ShopMathChallenge {
  const { mode, municipality, gradeBand, itemName, quantity, unitPrice, totalPrice } = input;
  const rng = input.rng ?? Math.random;
  if (gradeBand === 'naturalista_12_14') return generateAlgebraicTrade(input, rng);
  const total = totalPrice;
  const verb = mode === 'buy' ? 'pagar' : 'receber';
  const distractorsFor = (extra: number[]) => tradeDistractors(total, extra);

  // 1. MANAUS: soma de parcelas ou nota − troco, sempre = total real.
  if (municipality === 'manaus') {
    const useChange = rng() < 0.5;
    if (useChange) {
      const bill = [20, 50, 100, 200].find((b) => b > total) ?? total + 50;
      const change = bill - total;
      const { options, correctOptionId } = buildOptions(total, distractorsFor([change, bill]), rng);
      return {
        topicBadge: 'Manaus · Subtração e Troco',
        vendorLine:
          mode === 'buy'
            ? `Você vai ${verb} ${itemName} e entregou uma nota de ${formatBRL(bill)}.`
            : `O feirante vai te pagar por ${itemName} com uma nota de ${formatBRL(bill)}.`,
        question: `O troco é de ${formatBRL(change)}. Quanto você vai ${verb} de verdade (${formatBRL(bill)} − ${formatBRL(change)})?`,
        options,
        correctOptionId,
        hint: `Tire o troco da nota: comece em ${formatBRL(bill)} e conte para trás ${formatBRL(change)}.`,
        explanation: `${formatBRL(bill)} − ${formatBRL(change)} = ${formatBRL(total)}. Esse é o valor real que você vai ${verb}!`,
      };
    }
    const partA = Math.max(1, Math.round(total * (0.3 + rng() * 0.4)));
    const partB = total - partA;
    const { options, correctOptionId } = buildOptions(total, distractorsFor([partA, partB, Math.abs(partA - partB)]), rng);
    return {
      topicBadge: 'Manaus · Soma de Feira',
      vendorLine:
        mode === 'buy'
          ? `Para levar ${itemName}, você separou ${formatBRL(partA)} em moedas e ${formatBRL(partB)} em notas.`
          : `Pela sua venda de ${itemName}, o feirante separou ${formatBRL(partA)} em moedas e ${formatBRL(partB)} em notas.`,
      question: `Somando as duas partes, quanto você vai ${verb} (${formatBRL(partA)} + ${formatBRL(partB)})?`,
      options,
      correctOptionId,
      hint: `Comece da parte maior e conte para frente a parte menor.`,
      explanation: `${formatBRL(partA)} + ${formatBRL(partB)} = ${formatBRL(total)}. Esse é o valor real que você vai ${verb}!`,
    };
  }

  // 2. CAREIRO DA VÁRZEA: the price of another quantity gives the real total.
  if (municipality === 'careiro') {
    const sameUnitPrice = quantity * unitPrice === total;
    const qty = sameUnitPrice ? quantity : 1;
    const unit = sameUnitPrice ? unitPrice : total;
    const knownQuantities = [2, 3, 4, 5].filter((n) => n !== qty);
    const knownQty = knownQuantities[Math.floor(rng() * knownQuantities.length)];
    const knownPrice = knownQty * unit;
    const { options, correctOptionId } = buildOptions(
      total,
      distractorsFor([knownPrice, (qty + 1) * unit, knownPrice + qty - knownQty]),
      rng,
    );
    const units = `${qty} ${qty === 1 ? 'unidade' : 'unidades'}`;
    return {
      topicBadge: MARKET_MATH_TOPIC.cartografo_9_11.careiro,
      vendorLine: `Em Careiro, ${knownQty} unidades de ${itemName} saem por ${formatBRL(knownPrice)}.`,
      question: `Pelo mesmo preço cada, quanto você vai ${verb} por ${units}?`,
      options,
      correctOptionId,
      hint: `Ache primeiro o preço de uma unidade: ${formatBRL(knownPrice)} ÷ ${knownQty}.`,
      explanation: `${formatBRL(knownPrice)} ÷ ${knownQty} = ${formatBRL(unit)} cada. ${qty} × ${formatBRL(unit)} = ${formatBRL(total)}. Esse é o valor real que você vai ${verb}!`,
    };
  }

  // 3. NOVO AIRÃO: fração — a sua parte do lote é o total real.
  if (municipality === 'novo_airao') {
    // Only numerators that divide the total keep every part a whole price.
    const fractions: Array<[number, number]> = [
      [1, 3],
      [1, 4],
      ...(total % 2 === 0 ? ([[2, 3], [2, 5]] as Array<[number, number]>) : []),
      ...(total % 3 === 0 ? ([[3, 4], [3, 5]] as Array<[number, number]>) : []),
    ];
    const [num, den] = fractions[Math.floor(rng() * fractions.length)];
    const part = total / num;
    const lotTotal = part * den;
    const { options, correctOptionId } = buildOptions(
      total,
      distractorsFor([lotTotal, part, lotTotal - total]),
      rng,
    );
    return {
      topicBadge: MARKET_MATH_TOPIC.cartografo_9_11.novo_airao,
      vendorLine: `Em Novo Airão, um lote de ${itemName} vale ${formatBRL(lotTotal)}. A sua parte é ${num}/${den} do lote.`,
      question: `Quanto é ${num}/${den} de ${formatBRL(lotTotal)}?`,
      options,
      correctOptionId,
      hint: `Reparta ${formatBRL(lotTotal)} em ${den} partes iguais e fique com ${num}.`,
      explanation: `${formatBRL(lotTotal)} ÷ ${den} = ${formatBRL(part)}. ${num} × ${formatBRL(part)} = ${formatBRL(total)}. Esse é o valor real que você vai ${verb}!`,
    };
  }

  // 4. PARINTINS: porcentagem — preço com desconto (compra) ou com bônus
  //    (venda) cujo resultado é o total real.
  if (mode === 'buy') {
    // pct escolhido para a base ser exata em centavos: 20% -> base = total×1,25;
    // 50% -> base = total×2; 10% quando o total permite base inteira.
    const pctOptions = [20, 50, ...(total % 9 === 0 ? [10] : []), ...(total % 3 === 0 ? [25] : [])];
    const pct = pctOptions[Math.floor(rng() * pctOptions.length)];
    const base = Math.round((total / (1 - pct / 100)) * 100) / 100;
    const discountVal = Math.round((base - total) * 100) / 100;
    const { options, correctOptionId } = buildOptions(total, distractorsFor([base, discountVal]), rng);
    return {
      topicBadge: 'Parintins · Porcentagem e Etapas',
      vendorLine: `Na Feira de Parintins, ${itemName} custava ${formatBRL(base)} e entrou em promoção de ${pct}% de desconto!`,
      question: `Calcule ${pct}% de ${formatBRL(base)} e tire do preço. Quanto você vai pagar?`,
      options,
      correctOptionId,
      hint:
        pct === 50
          ? `50% é a metade: divida ${formatBRL(base)} em duas partes iguais.`
          : `Ache 10% de ${formatBRL(base)} (divida por 10) e monte ${pct}% juntando partes de 10%.`,
      explanation: `${pct}% de ${formatBRL(base)} = ${formatBRL(discountVal)} de desconto. ${formatBRL(base)} − ${formatBRL(discountVal)} = ${formatBRL(total)}, o valor real que você vai pagar!`,
    };
  }

  const pctOptions = [25, 100, ...(total % 11 === 0 ? [10] : []), ...(total % 6 === 0 ? [20] : [])];
  const pct = pctOptions[Math.floor(rng() * pctOptions.length)];
  const base = Math.round((total / (1 + pct / 100)) * 100) / 100;
  const bonusVal = Math.round((total - base) * 100) / 100;
  const { options, correctOptionId } = buildOptions(total, distractorsFor([base, bonusVal]), rng);
  return {
    topicBadge: 'Parintins · Porcentagem e Bônus',
    vendorLine: `No festival de Parintins, sua venda de ${itemName} valia ${formatBRL(base)} e ganhou +${pct}% de valorização!`,
    question: `Calcule +${pct}% sobre ${formatBRL(base)} e some. Quanto você vai receber?`,
    options,
    correctOptionId,
    hint:
      pct === 100
        ? `+100% é dobrar: some ${formatBRL(base)} com ele mesmo.`
        : `Ache 10% de ${formatBRL(base)} (divida por 10) e monte ${pct}% juntando partes de 10%.`,
    explanation: `+${pct}% de ${formatBRL(base)} = ${formatBRL(bonusVal)} de bônus. ${formatBRL(base)} + ${formatBRL(bonusVal)} = ${formatBRL(total)}, o valor real que você vai receber!`,
  };
}

/**
 * Liquidação da transação — regra anti-farm documentada:
 * o valor final é SEMPRE o total real da conta, acerte de primeira, na
 * revisão ou depois de ver a explicação. Não existe desconto por acertar
 * nem preço pior por errar: se existisse, a resposta da conta deixaria de
 * ser o valor pago/recebido e errar de propósito viraria estratégia.
 * O prêmio por acertar é respeito/selo (fora do dinheiro), nunca preço.
 */
export function computeTradeSettlement(
  mode: 'buy' | 'sell',
  baseTotal: number,
  outcome: 'correct_first' | 'correct_retry' | 'penalty_accept',
): { finalAmount: number; modifierLabel: string } {
  const verb = mode === 'buy' ? 'pago' : 'recebido';
  const modifierLabel =
    outcome === 'correct_first'
      ? `Conta certa de primeira! Valor ${verb} é o da conta, sem desconto escondido.`
      : outcome === 'correct_retry'
        ? `Conta certa na revisão! Valor ${verb} é o da conta.`
        : `Negócio fechado pelo valor da conta, depois de ver a explicação.`;
  return { finalAmount: baseTotal, modifierLabel };
}

/**
 * Saldo depois da transação. A economia fecha sempre:
 * saldo novo = saldo anterior − gasto (compra) + ganho (venda).
 */
export function applyTradeToBalance(balance: number, mode: 'buy' | 'sell', amount: number): number {
  return mode === 'buy' ? balance - amount : balance + amount;
}

import { formatDecimalBR } from '../data/format';
import type {
  GradeBand,
  MissionPhaseId,
  PersistedExpeditionState,
  StoryDestination,
  StoryPendingStep,
  StoryState,
  TradeItemId,
} from '../types/game';
import { FISH_CONSERVATION_RULES, getConservationReward, TRADE_ITEMS } from './economyLogic';
import { MISSION_PHASES } from './missionLogic';

/**
 * História das Fases A, B e C — O Atlas das Águas.
 * Denis recebe o Atlas do avô Samuel (homenagem, sem citação inventada) e
 * reacende os faróis do rio antes da grande cheia. O vilão é a pressa:
 * Seu Acelino, da Veloz do Rio, sempre oferece o atalho.
 * Lógica pura e testável: estado da história, faróis, calendário da cheia
 * e a consequência ensinável da escolha diante do atalho.
 */

export const DEFAULT_STORY_STATE: StoryState = {
  pendingStep: null,
  introSeen: false,
  atlasReceived: false,
  acelinoChoice: null,
  farolManausAceso: false,
  farolEncontroAceso: false,
  acelinoCareiroChoice: null,
  farolCareiroAceso: false,
  farolNovoAiraoAceso: false,
  peixesSoltosComAIara: 0,
  farolItacoatiaraAceso: false,
  acelinoParintinsChoice: null,
  farolParintinsAceso: false,
  finalLockOpened: false,
  historiaCompleta: false,
  manausHoldSolved: false,
};

const PENDING_STEPS: readonly StoryPendingStep[] = [
  'acelino',
  'acelino_careiro',
  'chase_briefing',
  'acelino_parintins',
  'farol_parintins',
  'final_atlas',
];

/**
 * Older saves have no pendingStep. Two losses can still be recognised and
 * repaired: the Manaus choice skipped after its lighthouse was saved, and the
 * ending skipped after the sixth lighthouse. Newer saves write null when the
 * final lock was left for later: it waits in Manaus instead of reopening.
 */
function inferPendingStep(
  story: StoryState,
  missionPhase: MissionPhaseId | undefined,
  hasPendingStepField: boolean,
): StoryPendingStep | null {
  if (faroisAcesos(story) === FAROIS_DA_ROTA.length && !story.historiaCompleta) {
    if (story.finalLockOpened) return 'final_atlas';
    return hasPendingStepField ? null : 'farol_parintins';
  }
  if (
    missionPhase === 'fase2_santuario' &&
    story.farolManausAceso &&
    !story.farolEncontroAceso &&
    !story.acelinoChoice
  ) {
    return 'acelino';
  }
  return null;
}

/** Story from a saved game: fields missing in older saves get safe defaults. */
export function restoreStoryState(saved: Partial<PersistedExpeditionState>): StoryState {
  const story: StoryState = {
    ...DEFAULT_STORY_STATE,
    atlasReceived: Boolean(saved.boatPrepared),
    farolManausAceso: Boolean(saved.seals?.manaus),
    farolEncontroAceso: Boolean(saved.seals?.careiro),
    farolParintinsAceso: Boolean(saved.seals?.parintins),
    // Reached the ending before the lock existed: never ask for it afterwards.
    finalLockOpened: Boolean(
      saved.story?.historiaCompleta || saved.story?.pendingStep === 'final_atlas',
    ),
    ...(saved.story ?? {}),
  };
  if (story.pendingStep && PENDING_STEPS.includes(story.pendingStep)) return story;
  // Saves from before the story existed never reached these screens.
  const pendingStep = saved.story
    ? inferPendingStep(story, saved.missionPhase, saved.story.pendingStep !== undefined)
    : null;
  return { ...story, pendingStep };
}

/** Faróis da rota completa: seis, de Manaus a Parintins. */
export const FAROIS_DA_ROTA = [
  { id: 'manaus', nome: 'Farol de Manaus', mundo: 'Manaus · carregar o barco' },
  { id: 'encontro', nome: 'Farol do Encontro das Águas', mundo: 'Encontro · medir o rio' },
  { id: 'careiro', nome: 'Farol de Careiro da Várzea', mundo: 'Careiro · feira justa' },
  { id: 'novo_airao', nome: 'Farol de Novo Airão', mundo: 'Novo Airão · tempo do peixe' },
  { id: 'itacoatiara', nome: 'Farol de Itacoatiara', mundo: 'Itacoatiara · rota e relógio' },
  { id: 'parintins', nome: 'Farol de Parintins', mundo: 'Parintins · repartir a festa' },
] as const;

export function faroisAcesos(story: StoryState): number {
  return (
    (story.farolManausAceso ? 1 : 0) +
    (story.farolEncontroAceso ? 1 : 0) +
    (story.farolCareiroAceso ? 1 : 0) +
    (story.farolNovoAiraoAceso ? 1 : 0) +
    (story.farolItacoatiaraAceso ? 1 : 0) +
    (story.farolParintinsAceso ? 1 : 0)
  );
}

/** Compatibilidade com a Fase A. */
export const faroisAcesosFaseA = faroisAcesos;

/** A grande cheia vem em sete dias de jogo; cada farol aceso é um dia de rota. */
export function diasParaCheia(story: StoryState): number {
  return Math.max(1, 7 - faroisAcesos(story));
}

/** Where the story stands, shown in the HUD next to the lighthouse count. */
export function getFloodLabel(story: StoryState): string {
  if (story.historiaCompleta) return 'História completa';
  if (faroisAcesos(story) === FAROIS_DA_ROTA.length) return 'A cheia chegou';
  return `Cheia em ${diasParaCheia(story)} dias`;
}

export interface StoryObjective {
  titulo: string;
  texto: string;
  proximoDestino: string;
}

/** Objetivo da história em frase curta, para HUD e abertura. */
export function getStoryObjective(story: StoryState): StoryObjective {
  if (!story.atlasReceived) {
    return {
      titulo: 'Receba o Atlas do avô',
      texto: 'Fale com a Dona Raimunda no porto de Manaus.',
      proximoDestino: 'Manaus',
    };
  }
  if (!story.farolManausAceso) {
    return {
      titulo: 'Carregue o barco sem passar do limite',
      texto: 'Some os pesos na prancheta e acenda o Farol de Manaus.',
      proximoDestino: 'Manaus',
    };
  }
  if (!story.farolEncontroAceso) {
    return {
      titulo: 'Meça o rio com a Cobra Grande',
      texto: 'Navegue até o Encontro das Águas e acenda o farol de lá.',
      proximoDestino: 'Encontro das Águas',
    };
  }
  if (!story.farolCareiroAceso) {
    return {
      titulo: 'Organize a feira justa de Careiro',
      texto: 'Navegue até Careiro da Várzea e abra a banca da feira com a Dona Raimunda.',
      proximoDestino: 'Careiro da Várzea',
    };
  }
  if (!story.farolNovoAiraoAceso) {
    return {
      titulo: 'Aprenda o tempo do peixe com a Iara',
      texto: 'Navegue até Novo Airão e Anavilhanas: meça o peixe, confira o defeso e decida.',
      proximoDestino: 'Novo Airão',
    };
  }
  if (!story.farolItacoatiaraAceso) {
    return {
      titulo: 'Itacoatiara: a rota do Curupira',
      texto: 'Siga o feixe dourado até Itacoatiara e planeje tempo, combustível e rota antes da chuva.',
      proximoDestino: 'Itacoatiara',
    };
  }
  if (!story.farolParintinsAceso) {
    return {
      titulo: 'Reparta a festa de Parintins',
      texto: 'Navegue até Parintins e reparta entre Garantido e Caprichoso com justiça.',
      proximoDestino: 'Parintins',
    };
  }
  if (!story.historiaCompleta) {
    return {
      titulo: 'Volte a Manaus na cheia',
      texto: 'Os seis faróis estão acesos. Fale com a Dona Raimunda e abra a trava do Atlas.',
      proximoDestino: 'Manaus',
    };
  }
  return {
    titulo: 'Rio Livre',
    texto: 'A história terminou e o rio continua: navegue, pesque na regra e negocie na feira.',
    proximoDestino: 'Rio Livre',
  };
}

/**
 * Where the 3D world points while the river is free: beacon, radar line and
 * distance. Itacoatiara is a river community, not a port, so the tracked
 * municipality alone cannot lead there. Null while a mission phase or a pending
 * step already leads the player.
 */
export function getStoryDestination(
  phase: MissionPhaseId,
  story: StoryState | undefined,
): StoryDestination | null {
  if (phase !== 'livre' || !story?.farolNovoAiraoAceso || story.pendingStep) return null;
  if (!story.farolItacoatiaraAceso) return 'itacoatiara';
  return story.farolParintinsAceso ? null : 'parintins';
}

export interface CurrentObjective {
  chapter: string;
  title: string;
  text: string;
}

/** What to do now: the story leads while the river is free, the mission phase otherwise. */
export function getCurrentObjective(
  phase: MissionPhaseId,
  story: StoryState | undefined,
): CurrentObjective {
  const meta = MISSION_PHASES[phase];
  if (!story || (phase !== 'livre' && story.farolEncontroAceso)) {
    return { chapter: meta.chapterName, title: meta.title, text: meta.shortObjective };
  }
  const { titulo, texto, proximoDestino } = getStoryObjective(story);
  const storyLeads = phase === 'livre' && !story.historiaCompleta;
  return {
    chapter: storyLeads ? `História · ${proximoDestino}` : meta.chapterName,
    title: titulo,
    text: texto,
  };
}

export interface AcelinoOutcome {
  choice: 'atalho' | 'caminho_do_rio';
  /** Saldo antes/depois para a criança ver a conta inteira. */
  coinsBefore: number;
  coinsAfter: number;
  respectDelta: number;
  fuelDelta: number;
  titulo: string;
  texto: string;
  licao: string;
}

/**
 * A escolha diante do Seu Acelino. Atalho paga bem hoje e cobra caro amanhã:
 * ganha 80 na hora, mas o barco sobrecarregado encalha e o reboque custa 100.
 * Sem vergonha e sem morte: encalhou, ajudaram, aprendeu. Saldo nunca negativo.
 */
export function resolveAcelinoChoice(
  choice: 'atalho' | 'caminho_do_rio',
  coins: number,
): AcelinoOutcome {
  if (choice === 'atalho') {
    const ganho = 80;
    const reboque = 100;
    const coinsAfter = Math.max(0, coins + ganho - reboque);
    return {
      choice,
      coinsBefore: coins,
      coinsAfter,
      respectDelta: 0,
      fuelDelta: -15,
      titulo: 'O barco encalhou na lama…',
      texto: `O Seu Acelino pagou R$ ${ganho} pela carga extra. Mas barco pesado demais afunda na lama: o reboque custou R$ ${reboque} e um tantão de combustível.`,
      licao: `Conta inteira: ${coins} + ${ganho} − ${reboque} = ${coinsAfter}. O atalho pagou bem hoje e cobrou caro amanhã.`,
    };
  }
  return {
    choice,
    coinsBefore: coins,
    coinsAfter: coins,
    respectDelta: 50,
    fuelDelta: 0,
    titulo: 'Você escolheu o caminho do rio',
    texto:
      'O Seu Acelino deu de ombros e foi embora na lancha barulhenta. Seu barco segue leve, no limite certo, e a Dona Raimunda acenou orgulhosa do trapiche.',
    licao: 'Quem mede e respeita o limite chega longe. +50 de Respeito no rio.',
  };
}

/**
 * O Acelino volta em Careiro: quer comprar a banca inteira sem pesar,
 * pagando R$ 120 na hora. Quem aceita descobre que cliente sem peso certo
 * volta para reclamar — e a devolução custa R$ 150. Conta explícita,
 * sem vergonha e sem morte; a feira se reorganiza e o farol acende igual.
 */
export function resolveAcelinoCareiroChoice(
  choice: 'atalho' | 'caminho_do_rio',
  coins: number,
): AcelinoOutcome {
  if (choice === 'atalho') {
    const ganho = 120;
    const devolucao = 150;
    const coinsAfter = Math.max(0, coins + ganho - devolucao);
    return {
      choice,
      coinsBefore: coins,
      coinsAfter,
      respectDelta: 0,
      fuelDelta: 0,
      titulo: 'A feira reclamou do peso…',
      texto: `O Seu Acelino pagou R$ ${ganho} pela banca sem pesar. Mas saco sem peso certo volta: a Dona Raimunda devolveu R$ ${devolucao} aos clientes e pesou tudo de novo, com calma.`,
      licao: `Conta inteira: ${coins} + ${ganho} − ${devolucao} = ${coinsAfter}. Vender sem pesar paga bem hoje e cobra caro amanhã.`,
    };
  }
  return {
    choice,
    coinsBefore: coins,
    coinsAfter: coins,
    respectDelta: 60,
    fuelDelta: 0,
    titulo: 'Preço justo, banca de pé',
    texto:
      'O Seu Acelino foi embora resmungando. A banca da Dona Raimunda vendeu pesado, contado e justo — e a fila de clientes cresceu.',
    licao: 'Quem pesa e conta direito não precisa devolver nada. +60 de Respeito no rio.',
  };
}

// ── Fase B · Careiro: a feira justa ─────────────────────────────────────
//
// Three deals at Dona Raimunda's stall. 6th-7th: proportional price, fraction
// of a price and percentage profit, placing objects on the stall first.
// 8th-9th: break-even equation, system of two purchases and best price; the
// card shows only the data, because writing the equation is the challenge.

export interface FeiraJustaDeal {
  id: 'proporcao' | 'fracao' | 'porcentagem' | 'equacao' | 'sistema' | 'otimizacao';
  titulo: string;
  emoji: string;
  itemName: string;
  /** Objects placed on the stall by tapping before answering; 0 goes straight to the question. */
  objetos: number;
  objetoLabel: string;
  prompt: string;
  equacao: string;
  answer: number;
  unit: 'R$' | 'cestas';
  options: number[];
  hint: string;
  explanation: string;
}

export function shuffledOptions(answer: number, distractors: number[], rng: () => number): number[] {
  const values = new Set<number>([answer]);
  for (const d of distractors) {
    if (d > 0 && d !== answer && values.size < 3) values.add(d);
  }
  let bump = 2;
  while (values.size < 3) {
    if (!values.has(answer + bump)) values.add(answer + bump);
    bump += 3;
  }
  const list = [...values];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function pick(rng: () => number, values: number[]): number {
  return values[Math.floor(rng() * values.length)];
}

export function generateFeiraJustaDeals(
  gradeBand: GradeBand,
  rng: () => number = Math.random,
): FeiraJustaDeal[] {
  return gradeBand === 'naturalista_12_14' ? algebraicDeals(rng) : proportionalDeals(rng);
}

function proportionalDeals(rng: () => number): FeiraJustaDeal[] {
  // 1) Same unit price for another quantity.
  const knownQty = pick(rng, [2, 3]);
  const wantedQty = pick(rng, [4, 5, 6]);
  const unitPrice = pick(rng, [6, 7, 8, 9]);
  const knownPrice = knownQty * unitPrice;
  const wantedPrice = wantedQty * unitPrice;

  // 2) Fraction of a whole price.
  const fractions: Array<[number, number]> = [[3, 4], [2, 3], [2, 5], [3, 5]];
  const [num, den] = fractions[Math.floor(rng() * fractions.length)];
  const partPrice = pick(rng, [6, 7, 8, 9]);
  const wholePrice = den * partPrice;
  const fractionPrice = num * partPrice;

  // 3) Percentage profit over the cost.
  const sacks = pick(rng, [2, 3, 4]);
  const cost = pick(rng, [40, 60, 80]);
  const pct = pick(rng, [10, 20, 25, 30]);
  const profit = (cost * pct) / 100;
  const salePrice = cost + profit;

  return [
    {
      id: 'proporcao',
      titulo: 'Negócio 1 · O mesmo preço por cesta',
      emoji: '🧺',
      itemName: 'cestas de açaí',
      objetos: wantedQty,
      objetoLabel: 'cesta',
      prompt: `${knownQty} cestas de açaí custam R$ ${knownPrice}. Um comprador quer ${wantedQty}, pelo mesmo preço cada. Quanto ele paga?`,
      equacao: `${knownQty} → R$ ${knownPrice} · ${wantedQty} → ?`,
      answer: wantedPrice,
      unit: 'R$',
      options: shuffledOptions(
        wantedPrice,
        [knownPrice + wantedQty - knownQty, wantedPrice + unitPrice, wantedPrice - unitPrice],
        rng,
      ),
      hint: `Ache primeiro o preço de uma cesta: R$ ${knownPrice} ÷ ${knownQty}.`,
      explanation: `Uma cesta: R$ ${knownPrice} ÷ ${knownQty} = R$ ${unitPrice}. Então ${wantedQty} × R$ ${unitPrice} = R$ ${wantedPrice}.`,
    },
    {
      id: 'fracao',
      titulo: 'Negócio 2 · Só uma parte do paneiro',
      emoji: '🥣',
      itemName: 'partes de cupuaçu',
      objetos: den,
      objetoLabel: 'parte',
      prompt: `O paneiro inteiro de cupuaçu custa R$ ${wholePrice}. Ele foi repartido em ${den} partes iguais, e a cliente leva ${num}/${den}. Quanto ela paga?`,
      equacao: `${num}/${den} de R$ ${wholePrice} = ?`,
      answer: fractionPrice,
      unit: 'R$',
      options: shuffledOptions(
        fractionPrice,
        [wholePrice - fractionPrice, partPrice, fractionPrice + partPrice],
        rng,
      ),
      hint: `Cada parte custa R$ ${wholePrice} ÷ ${den}. A cliente leva ${num} partes.`,
      explanation: `R$ ${wholePrice} ÷ ${den} = R$ ${partPrice} por parte. ${num} × R$ ${partPrice} = R$ ${fractionPrice}.`,
    },
    {
      id: 'porcentagem',
      titulo: 'Negócio 3 · Lucro justo',
      emoji: '🌰',
      itemName: 'sacos de castanha',
      objetos: sacks,
      objetoLabel: 'saco',
      prompt: `A Dona Raimunda pagou R$ ${cost} por ${sacks} sacos de castanha e quer ganhar ${pct}% sobre esse custo. Por quanto ela vende todos?`,
      equacao: `R$ ${cost} + ${pct}% de R$ ${cost} = ?`,
      answer: salePrice,
      unit: 'R$',
      options: shuffledOptions(salePrice, [cost + pct, profit, salePrice + 5], rng),
      hint: `Ache ${pct}% de R$ ${cost}: 10% é dividir por 10. Depois some ao custo.`,
      explanation: `${pct}% de R$ ${cost} = R$ ${profit} de lucro. R$ ${cost} + R$ ${profit} = R$ ${salePrice}.`,
    },
  ];
}

function algebraicDeals(rng: () => number): FeiraJustaDeal[] {
  // 1) Break-even: fixed cost paid by the margin of each basket.
  const margin = pick(rng, [4, 5, 6]);
  const baskets = pick(rng, [9, 12, 15]);
  const buyPrice = pick(rng, [7, 8, 10]);
  const sellPrice = buyPrice + margin;
  const fixedCost = margin * baskets;

  // 2) System: both purchases have the same number of cupuaçu jars.
  const acaiPrice = pick(rng, [7, 8, 9, 11]);
  const cupuacuPrice = pick(rng, [5, 6, 10]);
  const quantities: Array<[number, number, number]> = [[2, 1, 1], [3, 1, 1], [3, 1, 2], [4, 2, 1]];
  const [acaiA, acaiB, cupuacu] = quantities[Math.floor(rng() * quantities.length)];
  const totalA = acaiA * acaiPrice + cupuacu * cupuacuPrice;
  const totalB = acaiB * acaiPrice + cupuacu * cupuacuPrice;
  const jars = (acai: number) =>
    `${acai} ${acai === 1 ? 'pote' : 'potes'} de açaí e ${cupuacu} de cupuaçu`;

  // 3) Revenue is quadratic in the price: sales reach zero at twice the best price.
  const bestPrice = pick(rng, [8, 10, 12]);
  const lostPerReal = pick(rng, [1, 2]);
  const lowPrice = bestPrice - pick(rng, [2, 3]);
  const highPrice = bestPrice + 4;
  const salesAt = (price: number) => lostPerReal * (2 * bestPrice - price);
  const revenueText = (price: number) =>
    `R$ ${price} × ${salesAt(price)} = R$ ${price * salesAt(price)}`;

  return [
    {
      id: 'equacao',
      titulo: 'Negócio 1 · Quando a banca se paga?',
      emoji: '🧺',
      itemName: 'cestas de açaí',
      objetos: 0,
      objetoLabel: 'cesta',
      prompt: `A banca custa R$ ${fixedCost} por dia. A Dona Raimunda compra a cesta de açaí por R$ ${buyPrice} e vende por R$ ${sellPrice}. Quantas cestas precisa vender para pagar a banca?`,
      equacao: `banca R$ ${fixedCost} · cesta R$ ${buyPrice} → R$ ${sellPrice}`,
      answer: baskets,
      unit: 'cestas',
      options: shuffledOptions(
        baskets,
        [Math.ceil(fixedCost / sellPrice), baskets + 3, Math.ceil(fixedCost / buyPrice)],
        rng,
      ),
      hint: `Com x cestas, o ganho é (${sellPrice} − ${buyPrice})x. Iguale esse ganho ao custo da banca.`,
      explanation: `${margin}x = ${fixedCost}, então x = ${baskets} cestas. Da próxima em diante, é lucro.`,
    },
    {
      id: 'sistema',
      titulo: 'Negócio 2 · Duas compras, dois preços',
      emoji: '🥣',
      itemName: 'potes',
      objetos: 0,
      objetoLabel: 'pote',
      prompt: `Uma cliente levou ${jars(acaiA)} por R$ ${totalA}. Outra levou ${jars(acaiB)} por R$ ${totalB}. Quanto custa um pote de açaí?`,
      equacao: `açaí = x · cupuaçu = y`,
      answer: acaiPrice,
      unit: 'R$',
      options: shuffledOptions(acaiPrice, [cupuacuPrice, totalA - totalB, acaiPrice + 2], rng),
      hint: `Escreva uma equação para cada compra. O cupuaçu é igual nas duas: subtraia uma da outra.`,
      explanation: `Subtraindo as compras: ${acaiA - acaiB === 1 ? '' : acaiA - acaiB}x = ${totalA} − ${totalB} = ${totalA - totalB}, então x = R$ ${acaiPrice}. O cupuaçu sai a R$ ${cupuacuPrice}.`,
    },
    {
      id: 'otimizacao',
      titulo: 'Negócio 3 · O preço que rende mais',
      emoji: '🌰',
      itemName: 'sacos de castanha',
      objetos: 0,
      objetoLabel: 'saco',
      prompt: `A R$ ${lowPrice}, ela vende ${salesAt(lowPrice)} sacos de castanha. Cada R$ 1 a mais no preço tira ${lostPerReal} ${lostPerReal === 1 ? 'saco' : 'sacos'} da venda. Qual destes preços traz a maior receita?`,
      equacao: 'receita = preço × quantidade',
      answer: bestPrice,
      unit: 'R$',
      options: shuffledOptions(bestPrice, [lowPrice, highPrice], rng),
      hint: `Subindo x reais, a receita é (${lowPrice} + x) × (${salesAt(lowPrice)} − ${lostPerReal === 1 ? '' : lostPerReal}x). Calcule para cada preço.`,
      explanation: `${revenueText(lowPrice)}; ${revenueText(bestPrice)}; ${revenueText(highPrice)}. Nem o mais barato nem o mais caro: o meio rende mais.`,
    },
  ];
}

// ── Fase B · Novo Airão: o tempo do peixe com a Iara ────────────────────
//
// Três peixes do calendário do Atlas: um pequeno demais, um grande mas em
// defeso e um dentro das regras. A criança mede na régua, confere o mês e
// decide soltar ou ficar; depois responde a conta da medida. Peixe
// protegido nunca é guardado, vendido nem comido — soltar rende selo.

export const MESES_DO_ANO = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

export interface IaraFishCase {
  id: string;
  fishId: TradeItemId;
  name: string;
  emoji: string;
  sizeCm: number;
  minSizeCm: number;
  /** Mês do cenário no calendário do Atlas (1–12). */
  month: number;
  defesoMonths: number[];
  defesoLabel: string;
  correctDecision: 'soltar' | 'ficar';
  decisionExplanation: string;
  mathQuestion: string;
  mathAnswer: number;
  mathUnit: 'cm' | '%' | 'meses';
  mathOptions: number[];
  mathHint: string;
  mathExplanation: string;
  releaseRewardCoins: number;
}

type FishMath = Pick<
  IaraFishCase,
  'mathQuestion' | 'mathAnswer' | 'mathUnit' | 'mathOptions' | 'mathHint' | 'mathExplanation'
>;

/** Sizes shared by both bands, chosen so that every calculation below is exact. */
const TAMBAQUI_CM = 43;
const MATRINXA_CM = 42;
const TUCUNARE_CM = 40;

/** 6th-7th: growth in proportion, percentage above the minimum and a fraction of the length. */
function proportionalFishMath(rng: () => number): FishMath[] {
  const missingCm = FISH_CONSERVATION_RULES.fish_tambaqui!.minSizeCm - TAMBAQUI_CM;
  const growth: Array<[number, number]> = [[3, 2], [4, 3], [6, 5]];
  const [growCm, growMonths] = growth[Math.floor(rng() * growth.length)];
  const months = (missingCm / growCm) * growMonths;

  const minCm = FISH_CONSERVATION_RULES.fish_matrinxa!.minSizeCm;
  const aboveCm = MATRINXA_CM - minCm;
  const abovePct = (aboveCm / minCm) * 100;

  const tailParts = pick(rng, [4, 5, 8]);
  const tailCm = TUCUNARE_CM / tailParts;
  const bodyCm = TUCUNARE_CM - tailCm;

  return [
    {
      mathQuestion: `Se ele cresce ${growCm} cm a cada ${growMonths} meses, em quantos meses chega ao mínimo?`,
      mathAnswer: months,
      mathUnit: 'meses',
      mathOptions: shuffledOptions(months, [missingCm, missingCm / growCm, months + growMonths], rng),
      mathHint: `Veja quantos centímetros faltam e quantos saltos de ${growCm} cm cabem neles.`,
      mathExplanation: `Faltam ${missingCm} cm: ${missingCm / growCm} saltos de ${growCm} cm. ${missingCm / growCm} × ${growMonths} = ${months} meses.`,
    },
    {
      mathQuestion: 'Quantos por cento ele mede acima do mínimo?',
      mathAnswer: abovePct,
      mathUnit: '%',
      mathOptions: shuffledOptions(abovePct, [aboveCm, abovePct + 5, MATRINXA_CM], rng),
      mathHint: `Compare os centímetros a mais com o mínimo de ${minCm} cm, que vale 100%.`,
      mathExplanation: `${MATRINXA_CM} − ${minCm} = ${aboveCm} cm a mais. ${aboveCm} em ${minCm} é 1/5, ou ${abovePct}%.`,
    },
    {
      mathQuestion: `A cauda é 1/${tailParts} do comprimento. Quantos centímetros ele mede sem a cauda?`,
      mathAnswer: bodyCm,
      mathUnit: 'cm',
      mathOptions: shuffledOptions(bodyCm, [tailCm, TUCUNARE_CM - tailParts, bodyCm - tailCm], rng),
      mathHint: `Divida ${TUCUNARE_CM} cm em ${tailParts} partes iguais. A cauda é uma delas.`,
      mathExplanation: `${TUCUNARE_CM} ÷ ${tailParts} = ${tailCm} cm de cauda. ${TUCUNARE_CM} − ${tailCm} = ${bodyCm} cm.`,
    },
  ];
}

/** 8th-9th: linear function from two measurements, reverse percentage and an equation. */
function algebraicFishMath(rng: () => number): FishMath[] {
  const missingCm = FISH_CONSERVATION_RULES.fish_tambaqui!.minSizeCm - TAMBAQUI_CM;
  const pastMonths = 4;
  const monthlyCm = pick(rng, [1, 1.5, 2]);
  const pastCm = TAMBAQUI_CM - pastMonths * monthlyCm;
  const months = missingCm / monthlyCm;

  // Growth in %, the size before it, and the usual mistake: discounting from the final size.
  const growth: Array<[number, number, number]> = [[40, 30, 25], [50, 28, 21]];
  const [growthPct, previousCm, discountedCm] = growth[Math.floor(rng() * growth.length)];
  const factor = formatDecimalBR(1 + growthPct / 100);

  // Body = times × tail + extra, always 40 cm in all.
  const shapes: Array<[number, number, number]> = [[3, 4, 9], [4, 5, 7], [4, 10, 6]];
  const [times, extraCm, tailCm] = shapes[Math.floor(rng() * shapes.length)];

  return [
    {
      mathQuestion: `Há ${pastMonths} meses ele media ${pastCm} cm. Crescendo sempre igual, em quantos meses chega ao mínimo?`,
      mathAnswer: months,
      mathUnit: 'meses',
      mathOptions: shuffledOptions(months, [months + pastMonths, months - 2, months + 2], rng),
      mathHint: `Ache quanto ele cresce por mês e escreva o tamanho depois de t meses, partindo de ${TAMBAQUI_CM} cm.`,
      mathExplanation: `(${TAMBAQUI_CM} − ${pastCm}) ÷ ${pastMonths} = ${formatDecimalBR(monthlyCm)} cm por mês. ${TAMBAQUI_CM} + ${formatDecimalBR(monthlyCm)}t = ${TAMBAQUI_CM + missingCm} dá t = ${months} meses.`,
    },
    {
      mathQuestion: `Desde a última medição ele cresceu ${growthPct}%. Quanto media antes?`,
      mathAnswer: previousCm,
      mathUnit: 'cm',
      mathOptions: shuffledOptions(previousCm, [discountedCm, previousCm + 3], rng),
      mathHint: `Os ${growthPct}% são do tamanho antigo, não dos ${MATRINXA_CM} cm. Chame o antigo de x.`,
      mathExplanation: `${factor}x = ${MATRINXA_CM}, então x = ${previousCm} cm. Tirar ${growthPct}% de ${MATRINXA_CM} daria outro número.`,
    },
    {
      mathQuestion: `O corpo mede o ${times === 3 ? 'triplo' : 'quádruplo'} da cauda mais ${extraCm} cm. Quanto mede a cauda?`,
      mathAnswer: tailCm,
      mathUnit: 'cm',
      mathOptions: shuffledOptions(tailCm, [TUCUNARE_CM / (times + 1), tailCm + 2, TUCUNARE_CM - tailCm], rng),
      mathHint: `Cauda x, corpo ${times}x + ${extraCm}. Os dois juntos dão ${TUCUNARE_CM} cm.`,
      mathExplanation: `x + ${times}x + ${extraCm} = ${TUCUNARE_CM}, então ${times + 1}x = ${TUCUNARE_CM - extraCm} e x = ${tailCm} cm.`,
    },
  ];
}

export function generateIaraFishCases(
  gradeBand: GradeBand,
  rng: () => number = Math.random,
): IaraFishCase[] {
  const [tambaquiMath, matrinxaMath, tucunareMath] =
    gradeBand === 'naturalista_12_14' ? algebraicFishMath(rng) : proportionalFishMath(rng);
  const make = (
    fishId: TradeItemId,
    emoji: string,
    sizeCm: number,
    month: number,
    math: FishMath,
  ): IaraFishCase => {
    const meta = TRADE_ITEMS[fishId];
    const rule = FISH_CONSERVATION_RULES[fishId]!;
    const inDefeso = rule.defesoMonths.includes(month);
    const undersized = sizeCm < rule.minSizeCm;
    const mustRelease = inDefeso || undersized || rule.manejoOnly;
    const decisionExplanation = rule.manejoOnly
      ? `${meta.name} só pode ser pescado em área de manejo autorizada. Aqui a gente solta e ganha o selo.`
      : inDefeso
        ? `${MESES_DO_ANO[month - 1]} é mês de ${rule.defesoLabel}: o ${meta.name.toLowerCase()} está se reproduzindo. Mesmo grande, ele volta para o rio.`
        : undersized
          ? `Ele mede ${sizeCm} cm e o mínimo do ${meta.name.toLowerCase()} é ${rule.minSizeCm} cm. Pequeno assim, ele precisa crescer antes.`
          : `${sizeCm} cm, acima do mínimo de ${rule.minSizeCm} cm, e ${MESES_DO_ANO[month - 1]} não é defeso dele. Esse pode ficar, com respeito.`;
    return {
      id: `${fishId}-${month}`,
      fishId,
      name: meta.name,
      emoji,
      sizeCm,
      minSizeCm: rule.minSizeCm,
      month,
      defesoMonths: rule.defesoMonths,
      defesoLabel: rule.defesoLabel,
      correctDecision: mustRelease ? 'soltar' : 'ficar',
      decisionExplanation,
      ...math,
      releaseRewardCoins: getConservationReward(fishId).coins,
    };
  };

  return [
    // Pequeno demais, fora do defeso: a régua decide.
    make('fish_tambaqui', '🐟', TAMBAQUI_CM, 6, tambaquiMath),
    // Grande, mas em defeso: o calendário decide.
    make('fish_matrinxa', '🐠', MATRINXA_CM, 1, matrinxaMath),
    // Dentro das regras: pode ficar.
    make('fish_tucunare', '🐡', TUCUNARE_CM, 6, tucunareMath),
  ];
}

// ── Fase C · Itacoatiara: a rota e o relógio com o Curupira ────────────
//
// Levar remédio e material escolar a uma comunidade antes da chuva.
// 6th-7th: time in proportion, fraction of the tank, comparing routes (the
// shortest one, against the current, can take longer) and how fast the pursuer
// closes the gap. 8th-9th: when a faster boat catches up, fuel with a reserve
// and the speed that arrives in time burning the least.
// Then the Curupira's reversed footprints show the way out (a wrong one is
// simply tried again), and the 3D chase to the Uatumã community starts.

export interface RotaChallenge {
  id: 'tempo' | 'tanque' | 'rota' | 'perseguicao';
  titulo: string;
  prompt: string;
  equacao: string;
  answer: number;
  unit: string;
  options: number[];
  hint: string;
  explanation: string;
}

export function generateRotaChallenges(
  gradeBand: GradeBand,
  rng: () => number = Math.random,
): RotaChallenge[] {
  return gradeBand === 'naturalista_12_14' ? algebraicRoute(rng) : proportionalRoute(rng);
}

function algebraicRoute(rng: () => number): RotaChallenge[] {
  // 1) Pursuit: head start in hours, both speeds, hours until caught.
  const pursuits: Array<[number, number, number, number]> = [
    [1, 12, 18, 2],
    [1, 12, 16, 3],
    [1, 15, 20, 3],
    [1, 16, 20, 4],
    [2, 12, 18, 4],
  ];
  const [headStart, ownSpeed, chaserSpeed, caughtAfter] =
    pursuits[Math.floor(rng() * pursuits.length)];

  // 2) Fuel as a decreasing function of time, with a reserve to respect.
  const litersPerHour = pick(rng, [4, 5, 6]);
  const maxHours = pick(rng, [5, 6, 8]);
  const reserve = pick(rng, [10, 12, 15]);
  const tank = litersPerHour * maxHours + reserve;

  // 3) Fuel per hour is v²/10, so the whole trip burns distance × v / 10.
  const trips: Array<[number, number]> = [[60, 5], [60, 4], [72, 4], [80, 5]];
  const [distance, deadline] = trips[Math.floor(rng() * trips.length)];
  const bestSpeed = distance / deadline;
  const lateSpeed = bestSpeed - 2;
  const fastSpeed = bestSpeed + pick(rng, [3, 4]);
  const tripLiters = (speed: number) => formatDecimalBR((distance * speed) / 10);

  return [
    {
      id: 'tempo',
      titulo: 'Plano 1 · Quando a Veloz te alcança?',
      prompt: `Você sai ${headStart} h antes, a ${ownSpeed} km/h. A Veloz do Rio vem atrás a ${chaserSpeed} km/h. Quantas horas depois de sair ela te alcança?`,
      equacao: `você: ${ownSpeed} km/h, ${headStart} h antes · Veloz: ${chaserSpeed} km/h`,
      answer: caughtAfter,
      unit: 'h',
      options: shuffledOptions(caughtAfter, [caughtAfter + headStart, caughtAfter - 1, caughtAfter + 3], rng),
      hint: `Depois de t horas, a Veloz andou ${chaserSpeed}t e você, ${ownSpeed}(t + ${headStart}). Ela alcança quando as distâncias são iguais.`,
      explanation: `${chaserSpeed}t = ${ownSpeed}(t + ${headStart}) dá ${chaserSpeed - ownSpeed}t = ${ownSpeed * headStart}, então t = ${caughtAfter} h. É o tempo que você tem para chegar antes dela.`,
    },
    {
      id: 'tanque',
      titulo: 'Plano 2 · Combustível com reserva',
      prompt: `O tanque tem ${tank} L e o motor gasta ${litersPerHour} L por hora. Você precisa chegar com pelo menos ${reserve} L. Por quantas horas, no máximo, pode navegar?`,
      equacao: `tanque ${tank} L · ${litersPerHour} L/h · reserva ≥ ${reserve} L`,
      answer: maxHours,
      unit: 'h',
      options: shuffledOptions(maxHours, [Math.floor(tank / litersPerHour), maxHours + 1, maxHours - 1], rng),
      hint: `Depois de t horas sobram ${tank} − ${litersPerHour}t litros. Isso precisa ser maior ou igual a ${reserve}.`,
      explanation: `${tank} − ${litersPerHour}t ≥ ${reserve} dá ${litersPerHour}t ≤ ${tank - reserve}, então t ≤ ${maxHours} h. Sem contar a reserva, você ficaria à deriva.`,
    },
    {
      id: 'rota',
      titulo: 'Plano 3 · A velocidade certa',
      prompt: `São ${distance} km, e a chuva chega em ${deadline} h. A v km/h, o motor gasta v² ÷ 10 litros por hora. Qual velocidade chega a tempo gastando menos?`,
      equacao: `${distance} km · até ${deadline} h · v² ÷ 10 L/h`,
      answer: bestSpeed,
      unit: 'km/h',
      options: shuffledOptions(bestSpeed, [lateSpeed, fastSpeed], rng),
      hint: `Para cada velocidade, ache o tempo (${distance} ÷ v) e multiplique pelo gasto por hora. Descarte quem passa de ${deadline} h.`,
      explanation: `A ${lateSpeed} km/h a chuva chega antes. A ${bestSpeed} km/h são ${deadline} h e ${tripLiters(bestSpeed)} L; a ${fastSpeed} km/h, ${tripLiters(fastSpeed)} L. Pressa a mais só queima combustível.`,
    },
  ];
}

function proportionalRoute(rng: () => number): RotaChallenge[] {
  // 1) Same pace: from a known stretch to the whole trip.
  const speed = pick(rng, [8, 10, 12]);
  const knownHours = pick(rng, [2, 3]);
  const knownKm = speed * knownHours;
  const hours = pick(rng, [4, 5, 7]);
  const distance = speed * hours;

  // 2) Fração do tanque: quanto gasta / quanto sobra.
  const fractions: Array<[number, number]> = [[3, 4], [2, 5], [5, 8]];
  const [num, den] = fractions[Math.floor(rng() * fractions.length)];
  const tank = den * pick(rng, [10, 12, 15]);
  const used = (tank * num) / den;
  const left = tank - used;

  // 3) Comparar rotas: rio principal (longo, a favor) × furo (curto, contra).
  const rotaPairs: Array<[number, number]> = [[36, 12], [48, 12], [60, 15]];
  const [mainDist, mainSpeed] = rotaPairs[Math.floor(rng() * rotaPairs.length)];
  const mainHours = mainDist / mainSpeed;
  const furoDist = mainDist / 2;
  const furoSpeed = furoDist % 6 === 0 && furoDist / 6 > mainHours ? 6 : 3;
  const furoHours = furoDist / furoSpeed;
  const savedHours = furoHours - mainHours;

  // 4) Pursuit: own speed, chaser speed and a gap that closes in whole hours.
  const pursuits: Array<[number, number, number]> = [
    [12, 16, 8],
    [12, 15, 9],
    [12, 18, 18],
    [10, 15, 20],
    [15, 20, 20],
  ];
  const [ownSpeed, chaserSpeed, gapKm] = pursuits[Math.floor(rng() * pursuits.length)];
  const closingSpeed = chaserSpeed - ownSpeed;
  const caughtAfter = gapKm / closingSpeed;

  return [
    {
      id: 'tempo',
      titulo: 'Plano 1 · Quanto tempo até a comunidade?',
      prompt: `Em ${knownHours} horas, seu barco anda ${knownKm} km. A comunidade fica a ${distance} km. No mesmo ritmo, em quantas horas você chega?`,
      equacao: `${knownKm} km → ${knownHours} h · ${distance} km → ? h`,
      answer: hours,
      unit: 'h',
      options: shuffledOptions(hours, [hours + 1, hours - 1, hours + 2], rng),
      hint: `Ache quantos quilômetros o barco anda em 1 hora: ${knownKm} ÷ ${knownHours}.`,
      explanation: `${knownKm} ÷ ${knownHours} = ${speed} km em cada hora. ${distance} ÷ ${speed} = ${hours} horas no mesmo ritmo.`,
    },
    {
      id: 'tanque',
      titulo: 'Plano 2 · Fração do tanque',
      prompt: `O tanque cheio tem ${tank} litros. A viagem gasta ${num}/${den} do tanque. Quantos litros sobram para a volta?`,
      equacao: `${tank} − (${num}/${den} de ${tank}) = ?`,
      answer: left,
      unit: 'L',
      options: shuffledOptions(left, [used, left + tank / den, Math.max(1, left - tank / den)], rng),
      hint: `Divida o tanque em ${den} partes iguais: cada parte tem ${tank / den} litros. A viagem usa ${num} dessas partes.`,
      explanation: `${num}/${den} de ${tank} L = ${used} L gastos. Sobram ${tank} − ${used} = ${left} L. Fração é parte de um todo que você conhece.`,
    },
    {
      id: 'rota',
      titulo: 'Plano 3 · O mais curto nem sempre é o mais rápido',
      prompt: `Rota do rio principal: ${mainDist} km a ${mainSpeed} km/h, a favor da correnteza. Rota do furo: só ${furoDist} km, mas contra a correnteza o barco anda a ${furoSpeed} km/h. Quantas horas a mais o furo demora?`,
      equacao: `(${furoDist} ÷ ${furoSpeed}) − (${mainDist} ÷ ${mainSpeed}) = ?`,
      answer: savedHours,
      unit: 'h',
      options: shuffledOptions(savedHours, [savedHours + 1, Math.max(1, savedHours - 1), furoHours], rng),
      hint: `Calcule o tempo de cada rota separado: rio principal ${mainDist} ÷ ${mainSpeed}; furo ${furoDist} ÷ ${furoSpeed}. Depois compare.`,
      explanation: `Rio principal: ${mainDist} ÷ ${mainSpeed} = ${mainHours} h. Furo: ${furoDist} ÷ ${furoSpeed} = ${furoHours} h. O furo tem metade da distância e demora ${savedHours} h a mais: o mais curto nem sempre é o mais rápido.`,
    },
    {
      id: 'perseguicao',
      titulo: 'Plano 4 · Quando a Veloz te alcança?',
      prompt: `Você navega a ${ownSpeed} km/h. A Veloz do Rio está ${gapKm} km atrás, a ${chaserSpeed} km/h. Se ninguém mudar o ritmo, em quantas horas ela te alcança?`,
      equacao: `${gapKm} km ÷ (${chaserSpeed} − ${ownSpeed}) km/h = ?`,
      answer: caughtAfter,
      unit: 'h',
      options: shuffledOptions(caughtAfter, [closingSpeed, caughtAfter + 1, caughtAfter - 1], rng),
      hint: `Em 1 hora ela anda ${chaserSpeed} km e você, ${ownSpeed} km. Veja quantos quilômetros ela tira da distância a cada hora.`,
      explanation: `${chaserSpeed} − ${ownSpeed} = ${closingSpeed} km a menos por hora. ${gapKm} ÷ ${closingSpeed} = ${caughtAfter} horas. É o tempo que você tem para chegar antes dela.`,
    },
  ];
}

/** Reversed footprints: the print points one way and the path goes the other. */
export type PegadaDirecao = 'esquerda' | 'direita';

export function generatePegadasSequence(
  rng: () => number = Math.random,
  length = 4,
): PegadaDirecao[] {
  return Array.from({ length }, () => (rng() < 0.5 ? 'esquerda' : 'direita'));
}

/** A direção certa é o contrário da pegada do Curupira. */
export function direcaoDaPegada(pegada: PegadaDirecao): PegadaDirecao {
  return pegada === 'esquerda' ? 'direita' : 'esquerda';
}

/** Footprint to read next: a wrong turn repeats the same one and never loses progress. */
export function nextFootprintIndex(
  footprints: PegadaDirecao[],
  index: number,
  turn: PegadaDirecao,
): number {
  return turn === direcaoDaPegada(footprints[index]) ? index + 1 : index;
}

// ── Fase C · Parintins: repartir a festa dos dois bois ──────────────────
//
// Garantido (vermelho) e Caprichoso (azul) com o mesmo respeito. Three
// calculations: sharing the fabric, the area of the square and kits in
// proportion to the players. 6th-7th uses percentages, fractions and ratios;
// 8th-9th writes equations and looks for the largest area for a given rope.

export interface FestaChallenge {
  id: 'divisao' | 'area' | 'proporcional';
  titulo: string;
  prompt: string;
  equacao: string;
  answer: number;
  unit: string;
  options: number[];
  hint: string;
  explanation: string;
}

export function generateFestaChallenges(
  gradeBand: GradeBand,
  rng: () => number = Math.random,
): FestaChallenge[] {
  return gradeBand === 'naturalista_12_14' ? algebraicFestival(rng) : proportionalFestival(rng);
}

function algebraicFestival(rng: () => number): FestaChallenge[] {
  // 1) Equal shares plus half a share: x + x + x/2.
  const share = pick(rng, [36, 40, 48, 60]);
  const fabric = share * 2.5;

  // 2) Rope on three sides, river on the fourth: the area x(rope − 2x) peaks at rope/4.
  const rope = pick(rng, [60, 84, 96, 120]);
  const bestWidth = rope / 4;
  const squareWidth = rope / 3;
  const narrowWidth = rope / 6;
  const areaText = (width: number) => `${width} × ${rope - 2 * width} = ${width * (rope - 2 * width)} m²`;

  // 3) Shares in a ratio after setting a reserve apart.
  const ratios: Array<[number, number]> = [[5, 3], [7, 5], [5, 4]];
  const [ratioG, ratioC] = ratios[Math.floor(rng() * ratios.length)];
  const parts = ratioG + ratioC;
  const perPart = pick(rng, [12, 15, 20]);
  const reserve = pick(rng, [10, 15, 25]);
  const kits = parts * perPart + reserve;
  const kitsG = ratioG * perPart;
  const kitsC = ratioC * perPart;

  return [
    {
      id: 'divisao',
      titulo: 'Festa 1 · Tecido para os bois e para a praça',
      prompt: `Chegaram ${fabric} metros de tecido. Garantido e Caprichoso recebem a mesma quantidade, e a praça usa metade do que um boi recebe. Quantos metros vão para cada boi?`,
      equacao: `cada boi: x · praça: metade de x · total: ${fabric} m`,
      answer: share,
      unit: 'm',
      options: shuffledOptions(share, [fabric / 2, Math.round(fabric / 3), share / 2], rng),
      hint: 'Some as três partes em função de x e iguale ao total de tecido.',
      explanation: `x + x + x/2 = ${fabric}, ou seja, 2,5x = ${fabric} e x = ${share} m para cada boi. A praça fica com ${share / 2} m.`,
    },
    {
      id: 'area',
      titulo: 'Festa 2 · A maior praça com a mesma corda',
      prompt: `São ${rope} m de corda para cercar uma praça retangular na beira do rio. O lado do rio fica sem corda. Que largura x, do rio até o fundo, dá a maior área?`,
      equacao: `2 larguras + 1 comprimento = ${rope} m`,
      answer: bestWidth,
      unit: 'm',
      options: shuffledOptions(bestWidth, [squareWidth, narrowWidth], rng),
      hint: `O comprimento é ${rope} − 2x, e a área é x(${rope} − 2x). Calcule para cada largura.`,
      explanation: `${areaText(narrowWidth)}; ${areaText(bestWidth)}; ${areaText(squareWidth)}. Mesma corda, áreas diferentes: aqui o quadrado não é o maior.`,
    },
    {
      id: 'proporcional',
      titulo: 'Festa 3 · Igual e justo nem sempre são a mesma conta',
      prompt: `São ${kits} kits de lanche. Separe ${reserve} de reserva e reparta o resto na proporção dos brincantes: ${ratioG * 20} do Garantido e ${ratioC * 20} do Caprichoso. Quantos vão para o Garantido?`,
      equacao: `${kits} kits · reserva ${reserve} · ${ratioG * 20} : ${ratioC * 20}`,
      answer: kitsG,
      unit: 'kits',
      options: shuffledOptions(kitsG, [Math.round((kits * ratioG) / parts), kitsC, Math.round((kits - reserve) / 2)], rng),
      hint: `Simplifique ${ratioG * 20} : ${ratioC * 20}. Se cada parte vale k, some as partes e a reserva para dar ${kits}.`,
      explanation: `${ratioG}k + ${ratioC}k + ${reserve} = ${kits} dá k = ${perPart}. Garantido ${ratioG} × ${perPart} = ${kitsG} kits, Caprichoso ${ratioC} × ${perPart} = ${kitsC} kits.`,
    },
  ];
}

function proportionalFestival(rng: () => number): FestaChallenge[] {
  // 1) A percentage comes off before the equal split.
  const fabric = pick(rng, [80, 120, 160, 200]);
  const flagsPct = pick(rng, [10, 20, 25, 30]);
  const flags = (fabric * flagsPct) / 100;
  const perBoi = (fabric - flags) / 2;

  // 2) Fraction of the rectangular square.
  const width = pick(rng, [12, 15, 18]);
  const length = pick(rng, [20, 24, 28]);
  const fullArea = width * length;
  const crowdFractions: Array<[number, number]> = [[2, 3], [3, 4], [1, 4]];
  const [crowdNum, crowdDen] = crowdFractions[Math.floor(rng() * crowdFractions.length)];
  const crowdArea = (fullArea * crowdNum) / crowdDen;

  // 3) Partilha proporcional: kits conforme o número de brincantes.
  const ratios: Array<[number, number]> = [[3, 2], [2, 1], [3, 1]];
  const [ratioG, ratioC] = ratios[Math.floor(rng() * ratios.length)];
  const perPart = pick(rng, [10, 12, 15]);
  const kits = (ratioG + ratioC) * perPart;
  const kitsGarantido = ratioG * perPart;
  const kitsCaprichoso = ratioC * perPart;
  const brincantesG = ratioG * 20;
  const brincantesC = ratioC * 20;

  return [
    {
      id: 'divisao',
      titulo: 'Festa 1 · Tecido para os dois bois',
      prompt: `Chegaram ${fabric} metros de tecido. ${flagsPct}% viram bandeiras da praça, e o resto é dividido igualmente entre Garantido e Caprichoso. Quantos metros vão para cada boi?`,
      equacao: `(${fabric} − ${flagsPct}% de ${fabric}) ÷ 2 = ?`,
      answer: perBoi,
      unit: 'm',
      options: shuffledOptions(perBoi, [fabric / 2, fabric - flags, perBoi - 4], rng),
      hint: `Ache ${flagsPct}% de ${fabric} e tire do total. Só depois divida entre os dois bois.`,
      explanation: `${flagsPct}% de ${fabric} = ${flags} m de bandeiras. (${fabric} − ${flags}) ÷ 2 = ${perBoi} m para cada boi.`,
    },
    {
      id: 'area',
      titulo: 'Festa 2 · O espaço das torcidas',
      prompt: `A praça mede ${length} m por ${width} m. As torcidas ocupam ${crowdNum}/${crowdDen} da área. Quantos metros quadrados são das torcidas?`,
      equacao: `${crowdNum}/${crowdDen} de (${length} × ${width}) = ?`,
      answer: crowdArea,
      unit: 'm²',
      options: shuffledOptions(crowdArea, [fullArea, fullArea - crowdArea, (length + width) * 2], rng),
      hint: `Calcule a área inteira, ${length} × ${width}, e divida em ${crowdDen} partes iguais.`,
      explanation: `${length} × ${width} = ${fullArea} m². ${crowdNum}/${crowdDen} de ${fullArea} = ${crowdArea} m² para as torcidas.`,
    },
    {
      id: 'proporcional',
      titulo: 'Festa 3 · Igual e justo nem sempre são a mesma conta',
      prompt: `São ${kits} kits de lanche para os brincantes: o Garantido traz ${brincantesG} brincantes e o Caprichoso, ${brincantesC}. Repartindo na proporção dos brincantes, quantos kits vão para o Garantido?`,
      equacao: `${kits} × ${ratioG}/${ratioG + ratioC} = ?`,
      answer: kitsGarantido,
      unit: 'kits',
      options: shuffledOptions(kitsGarantido, [Math.round(kits / 2), kitsCaprichoso,kitsGarantido + perPart], rng),
      hint: `A proporção é ${ratioG} para ${ratioC}: são ${ratioG + ratioC} partes iguais de ${perPart} kits. O Garantido fica com ${ratioG} partes.`,
      explanation: `${kits} kits em ${ratioG + ratioC} partes de ${perPart}: Garantido ${ratioG} × ${perPart} = ${kitsGarantido} kits, Caprichoso ${ratioC} × ${perPart} = ${kitsCaprichoso} kits. Metade para cada um seria igual, mas não justo: quem traz mais gente precisa de mais lanche.`,
    },
  ];
}

/**
 * O Acelino fecha o arco em Parintins: quer comprar a festa inteira por
 * R$ 200 e cobrar ingresso das torcidas. Quem aceita devolve R$ 260
 * quando as torcidas ficam sem tecido; quem recusa vê a festa funcionar
 * sem atalho — e ele perde o argumento, sem humilhação.
 */
export function resolveAcelinoParintinsChoice(
  choice: 'atalho' | 'caminho_do_rio',
  coins: number,
): AcelinoOutcome {
  if (choice === 'atalho') {
    const ganho = 200;
    const devolucao = 260;
    const coinsAfter = Math.max(0, coins + ganho - devolucao);
    return {
      choice,
      coinsBefore: coins,
      coinsAfter,
      respectDelta: 0,
      fuelDelta: 0,
      titulo: 'A festa quase não saiu…',
      texto: `O Seu Acelino pagou R$ ${ganho} pela festa e quis cobrar das torcidas. Sem tecido repartido, os dois bois pararam: devolver tudo custou R$ ${devolucao}, e a comunidade refez a partilha, com calma.`,
      licao: `Conta inteira: ${coins} + ${ganho} − ${devolucao} = ${coinsAfter}. Comprar a festa dos outros paga bem hoje e cobra caro amanhã.`,
    };
  }
  return {
    choice,
    coinsBefore: coins,
    coinsAfter: coins,
    respectDelta: 80,
    fuelDelta: 0,
    titulo: 'A festa é de todo mundo',
    texto:
      'O Seu Acelino olhou os dois bois entrando, vermelho e azul, com tecido, lanche e praça repartidos. Ele guardou a carteira, tirou o chapéu e ficou para assistir. Sem atalho, a rota funcionou — e ele perdeu o argumento.',
    licao: 'Quem reparte com justiça não precisa comprar a festa de ninguém. +80 de Respeito no rio.',
  };
}

export interface FeitosDoAluno {
  farois: number;
  peixesSoltos: number;
  escolhasCaminhoDoRio: number;
  paginasDoAtlas: number;
  respeito: number;
}

/** A última página do Atlas, escrita com os feitos reais da partida. */
export function buildUltimaPagina(feitos: FeitosDoAluno): string[] {
  return [
    `Acendi ${feitos.farois} de 6 faróis do rio, de Manaus a Parintins, antes da grande cheia.`,
    `Soltei ${feitos.peixesSoltos} peixes com a Iara para crescerem e se reproduzirem.`,
    `Diante do atalho da Veloz do Rio, escolhi o caminho do rio ${feitos.escolhasCaminhoDoRio} ${feitos.escolhasCaminhoDoRio === 1 ? 'vez' : 'vezes'}.`,
    `Coletei ${feitos.paginasDoAtlas} páginas do Atlas e ganhei ${feitos.respeito} de Respeito no rio.`,
    'O Coração da Amazônia não estava escondido: estava no acordo entre rio e gente. Agora eu sei manter esse acordo.',
  ];
}

export function escolhasCaminhoDoRio(story: StoryState): number {
  return [story.acelinoChoice, story.acelinoCareiroChoice, story.acelinoParintinsChoice].filter(
    (c) => c === 'caminho_do_rio',
  ).length;
}

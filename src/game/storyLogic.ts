import type {
  AgeProfile,
  PersistedExpeditionState,
  StoryState,
  TradeItemId,
} from '../types/game';
import { FISH_CONSERVATION_RULES, getConservationReward, TRADE_ITEMS } from './economyLogic';

/**
 * História das Fases A e B — O Atlas das Águas.
 * Denis recebe o Atlas do avô Samuel (homenagem, sem citação inventada) e
 * reacende os faróis do rio antes da grande cheia. O vilão é a pressa:
 * Seu Acelino, da Veloz do Rio, sempre oferece o atalho.
 * Lógica pura e testável: estado da história, faróis, calendário da cheia
 * e a consequência ensinável da escolha diante do atalho.
 */

export const DEFAULT_STORY_STATE: StoryState = {
  introSeen: false,
  atlasReceived: false,
  acelinoChoice: null,
  farolManausAceso: false,
  farolEncontroAceso: false,
  acelinoCareiroChoice: null,
  farolCareiroAceso: false,
  farolNovoAiraoAceso: false,
  peixesSoltosComAIara: 0,
  manausHoldSolved: false,
};

/** Story from a saved game: fields missing in older saves get safe defaults. */
export function restoreStoryState(saved: Partial<PersistedExpeditionState>): StoryState {
  return {
    ...DEFAULT_STORY_STATE,
    atlasReceived: Boolean(saved.boatPrepared),
    farolManausAceso: Boolean(saved.seals?.manaus),
    farolEncontroAceso: Boolean(saved.seals?.careiro),
    ...(saved.story ?? {}),
  };
}

/** Faróis da rota completa (Fase A acende 2; Fase B acende Careiro e Novo Airão). */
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
    (story.farolNovoAiraoAceso ? 1 : 0)
  );
}

/** Compatibilidade com a Fase A. */
export const faroisAcesosFaseA = faroisAcesos;

/** A grande cheia vem em sete dias de jogo; cada farol aceso é um dia de rota. */
export function diasParaCheia(story: StoryState): number {
  return Math.max(1, 7 - faroisAcesos(story));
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
  return {
    titulo: 'Próximo farol: Itacoatiara',
    texto: 'Rota, relógio e combustível com o Curupira. Explore, pesque e negocie no caminho.',
    proximoDestino: 'Itacoatiara',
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
// Três negócios da banca da Dona Raimunda, gerados por faixa de idade:
// multiplicação (quantidade × preço), troco (nota − total) e lucro
// (venda − compra). A criança manipula as cestas na tela antes de
// responder; a resposta é sempre a conta real do negócio.

export interface FeiraJustaDeal {
  id: 'multiplicacao' | 'troco' | 'lucro';
  titulo: string;
  emoji: string;
  itemName: string;
  /** Objetos que a criança coloca na banca tocando, antes de responder. */
  objetos: number;
  objetoLabel: string;
  prompt: string;
  equacao: string;
  answer: number;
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
  ageProfile: AgeProfile,
  rng: () => number = Math.random,
): FeiraJustaDeal[] {
  const mirim = ageProfile === 'mirim_5_8';
  const navegador = ageProfile === 'naturalista_12_14';

  // 1) Multiplicação: cestas de açaí × preço de cada cesta.
  const qty1 = mirim ? pick(rng, [2, 3, 4]) : navegador ? pick(rng, [6, 7, 8, 9]) : pick(rng, [3, 4, 5, 6]);
  const unit1 = mirim ? pick(rng, [3, 4, 5]) : navegador ? pick(rng, [9, 11, 12, 14]) : pick(rng, [5, 6, 7, 8]);
  const total1 = qty1 * unit1;

  // 2) Troco: cliente paga com nota maior que o total.
  const qty2 = mirim ? pick(rng, [2, 3]) : pick(rng, [3, 4, 5]);
  const unit2 = mirim ? pick(rng, [4, 5]) : navegador ? pick(rng, [8, 9, 11]) : pick(rng, [6, 7, 8]);
  const total2 = qty2 * unit2;
  const bill = [20, 50, 100].find((b) => b > total2) ?? total2 + 50;
  const troco = bill - total2;

  // 3) Lucro: comprou do ribeirinho, vende na feira.
  const qty3 = mirim ? pick(rng, [2, 3, 4]) : navegador ? pick(rng, [8, 10, 12]) : pick(rng, [4, 5, 6]);
  const buyUnit = mirim ? pick(rng, [2, 3]) : navegador ? pick(rng, [7, 8, 9]) : pick(rng, [4, 5, 6]);
  const margin = mirim ? pick(rng, [1, 2]) : navegador ? pick(rng, [4, 5, 6]) : pick(rng, [2, 3, 4]);
  const sellUnit = buyUnit + margin;
  const lucro = qty3 * margin;

  return [
    {
      id: 'multiplicacao',
      titulo: 'Negócio 1 · Pesar e multiplicar',
      emoji: '🧺',
      itemName: 'cestas de açaí',
      objetos: qty1,
      objetoLabel: 'cesta',
      prompt: `Um comprador quer ${qty1} cestas de açaí. Cada cesta custa R$ ${unit1}. Coloque as cestas na banca e descubra o total.`,
      equacao: `${qty1} × R$ ${unit1} = ?`,
      answer: total1,
      options: shuffledOptions(total1, [qty1 + unit1, (qty1 + 1) * unit1, Math.max(1, (qty1 - 1) * unit1)], rng),
      hint: `Some R$ ${unit1} repetido ${qty1} vezes, uma para cada cesta que você colocou.`,
      explanation: `${qty1} × R$ ${unit1} = R$ ${total1}. Multiplicar é somar o mesmo preço várias vezes.`,
    },
    {
      id: 'troco',
      titulo: 'Negócio 2 · Dar o troco certo',
      emoji: '💵',
      itemName: 'pencas de cupuaçu',
      objetos: qty2,
      objetoLabel: 'penca',
      prompt: `Uma cliente levou ${qty2} pencas de cupuaçu de R$ ${unit2} cada, total R$ ${total2}, e pagou com uma nota de R$ ${bill}. Quanto de troco ela recebe?`,
      equacao: `R$ ${bill} − R$ ${total2} = ?`,
      answer: troco,
      options: shuffledOptions(troco, [total2, bill - unit2, troco + unit2], rng),
      hint: `Comece em R$ ${bill} e conte para trás o total da compra, R$ ${total2}.`,
      explanation: `R$ ${bill} − R$ ${total2} = R$ ${troco} de troco. Troco certo é respeito com o cliente.`,
    },
    {
      id: 'lucro',
      titulo: 'Negócio 3 · Lucro justo',
      emoji: '🌰',
      itemName: 'sacos de castanha',
      objetos: qty3,
      objetoLabel: 'saco',
      prompt: `A Dona Raimunda comprou ${qty3} sacos de castanha por R$ ${buyUnit} cada e vende por R$ ${sellUnit} cada. Quanto ela ganha no total?`,
      equacao: `${qty3} × (R$ ${sellUnit} − R$ ${buyUnit}) = ?`,
      answer: lucro,
      options: shuffledOptions(lucro, [qty3 * sellUnit, qty3 * buyUnit, margin], rng),
      hint: `Primeiro ache o ganho de um saco: R$ ${sellUnit} − R$ ${buyUnit}. Depois repita para os ${qty3} sacos.`,
      explanation: `Ganho por saco: R$ ${sellUnit} − R$ ${buyUnit} = R$ ${margin}. Em ${qty3} sacos: ${qty3} × R$ ${margin} = R$ ${lucro} de lucro justo.`,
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
  mathOptions: number[];
  mathExplanation: string;
  releaseRewardCoins: number;
}

export function generateIaraFishCases(rng: () => number = Math.random): IaraFishCase[] {
  const make = (
    fishId: TradeItemId,
    emoji: string,
    sizeCm: number,
    month: number,
  ): IaraFishCase => {
    const meta = TRADE_ITEMS[fishId];
    const rule = FISH_CONSERVATION_RULES[fishId]!;
    const inDefeso = rule.defesoMonths.includes(month);
    const undersized = sizeCm < rule.minSizeCm;
    const mustRelease = inDefeso || undersized || rule.manejoOnly;
    const diff = Math.abs(sizeCm - rule.minSizeCm);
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
      mathQuestion: undersized
        ? `Quantos centímetros faltam para ele chegar ao mínimo? (${rule.minSizeCm} − ${sizeCm})`
        : `Quantos centímetros ele tem acima do mínimo? (${sizeCm} − ${rule.minSizeCm})`,
      mathAnswer: diff,
      mathOptions: shuffledOptions(diff, [diff + 5, Math.max(1, diff - 4), sizeCm], rng),
      mathExplanation: undersized
        ? `${rule.minSizeCm} − ${sizeCm} = ${diff} cm faltando. Soltando hoje, ele cresce esses centímetros no rio.`
        : `${sizeCm} − ${rule.minSizeCm} = ${diff} cm acima do mínimo. Medir antes de decidir é o combinado.`,
      releaseRewardCoins: getConservationReward(fishId).coins,
    };
  };

  return [
    // Pequeno demais, fora do defeso: a régua decide.
    make('fish_tambaqui', '🐟', 42, 6),
    // Grande, mas em defeso: o calendário decide.
    make('fish_matrinxa', '🐠', 44, 1),
    // Dentro das regras: pode ficar.
    make('fish_tucunare', '🐡', 38, 6),
  ];
}

import type {
  AgeProfile,
  MissionPhaseId,
  PersistedExpeditionState,
  StoryPendingStep,
  StoryState,
  TradeItemId,
} from '../types/game';
import { FISH_CONSERVATION_RULES, getConservationReward, TRADE_ITEMS } from './economyLogic';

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
 * ending skipped after the sixth lighthouse.
 */
function inferPendingStep(
  story: StoryState,
  missionPhase: MissionPhaseId | undefined,
): StoryPendingStep | null {
  if (faroisAcesos(story) === FAROIS_DA_ROTA.length && !story.historiaCompleta) {
    return 'farol_parintins';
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
    ...(saved.story ?? {}),
  };
  if (story.pendingStep && PENDING_STEPS.includes(story.pendingStep)) return story;
  // Saves from before the story existed never reached these screens.
  return { ...story, pendingStep: saved.story ? inferPendingStep(story, saved.missionPhase) : null };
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
      titulo: 'Planeje a rota com o Curupira',
      texto: 'Navegue até Itacoatiara: distância, tempo e fração do tanque antes da chuva.',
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
      texto: 'Os seis faróis estão acesos. Entregue o Atlas e escreva a última página.',
      proximoDestino: 'Manaus',
    };
  }
  return {
    titulo: 'Rio Livre',
    texto: 'A história terminou e o rio continua: navegue, pesque na regra e negocie na feira.',
    proximoDestino: 'Rio Livre',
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

// ── Fase C · Itacoatiara: a rota e o relógio com o Curupira ────────────
//
// Levar remédio e material escolar a uma comunidade antes da chuva.
// Três contas que nascem do planejamento: tempo = distância ÷ velocidade,
// fração do tanque e comparação de rotas (o caminho mais curto, contra a
// correnteza, pode demorar mais e gastar mais).
// Then the Curupira's reversed footprints show the way out (a wrong one is
// simply tried again), and the 3D chase to the Uatumã community starts.

export interface RotaChallenge {
  id: 'tempo' | 'tanque' | 'rota';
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
  ageProfile: AgeProfile,
  rng: () => number = Math.random,
): RotaChallenge[] {
  const avancado = ageProfile === 'naturalista_12_14';

  // 1) Tempo de viagem: distância ÷ velocidade.
  const speed = pick(rng, avancado ? [12, 15, 18] : [8, 10, 12]);
  const hours = pick(rng, avancado ? [3, 4, 5] : [2, 3, 4]);
  const distance = speed * hours;

  // 2) Fração do tanque: quanto gasta / quanto sobra.
  const fractions: Array<[number, number]> = avancado
    ? [[3, 4], [2, 5], [5, 8]]
    : [[1, 2], [1, 4], [3, 4]];
  const [num, den] = fractions[Math.floor(rng() * fractions.length)];
  const tank = den * pick(rng, avancado ? [12, 15, 20] : [10, 15, 20]);
  const used = (tank * num) / den;
  const left = tank - used;

  // 3) Comparar rotas: rio principal (longo, a favor) × furo (curto, contra).
  const rotaPairs: Array<[number, number]> = avancado
    ? [[60, 15], [72, 12], [90, 15]]
    : [[36, 12], [48, 12], [60, 15]];
  const [mainDist, mainSpeed] = rotaPairs[Math.floor(rng() * rotaPairs.length)];
  const mainHours = mainDist / mainSpeed;
  const furoDist = mainDist / 2;
  const furoSpeed = furoDist % 6 === 0 && furoDist / 6 > mainHours ? 6 : 3;
  const furoHours = furoDist / furoSpeed;
  const savedHours = furoHours - mainHours;

  return [
    {
      id: 'tempo',
      titulo: 'Plano 1 · Quanto tempo até a comunidade?',
      prompt: `A comunidade fica a ${distance} km rio abaixo. Seu barco anda a ${speed} km por hora, com a correnteza a favor. Em quantas horas você chega, antes da chuva?`,
      equacao: `${distance} km ÷ ${speed} km/h = ?`,
      answer: hours,
      unit: 'h',
      options: shuffledOptions(hours, [hours + 1, Math.max(1, hours - 1), hours + 2], rng),
      hint: `Conte de ${speed} em ${speed} até chegar em ${distance}: cada salto é uma hora de viagem.`,
      explanation: `${distance} ÷ ${speed} = ${hours} horas. Tempo = distância ÷ velocidade. Planejar é saber a hora de chegar antes de sair.`,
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
      explanation: `Rio principal: ${mainDist} ÷ ${mainSpeed} = ${mainHours} h. Furo: ${furoDist} ÷ ${furoSpeed} = ${furoHours} h. O furo demora ${savedHours} h a mais — metade da distância, o dobro do tempo. O mais rápido nem sempre é o melhor, e o mais curto nem sempre é o mais rápido.`,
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
// Garantido (vermelho) e Caprichoso (azul) com o mesmo respeito. Três
// contas da festa: divisão igual do tecido, área da praça e partilha
// proporcional aos brincantes — igual e justo nem sempre são a mesma conta.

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
  ageProfile: AgeProfile,
  rng: () => number = Math.random,
): FestaChallenge[] {
  const avancado = ageProfile === 'naturalista_12_14';

  // 1) Divisão igual: tecido para os dois bois.
  const perBoi = pick(rng, avancado ? [36, 45, 60, 75] : [18, 24, 30, 36]);
  const tecido = perBoi * 2;

  // 2) Área da praça retangular da festa.
  const largura = pick(rng, avancado ? [24, 30, 36] : [12, 15, 18]);
  const comprimento = pick(rng, avancado ? [40, 50, 60] : [20, 25, 30]);
  const area = largura * comprimento;

  // 3) Partilha proporcional: kits conforme o número de brincantes.
  const ratios: Array<[number, number]> = avancado ? [[5, 3], [7, 5], [5, 4]] : [[3, 2], [2, 1], [3, 1]];
  const [ratioG, ratioC] = ratios[Math.floor(rng() * ratios.length)];
  const perPart = pick(rng, avancado ? [12, 15, 20] : [10, 12, 15]);
  const kits = (ratioG + ratioC) * perPart;
  const kitsGarantido = ratioG * perPart;
  const kitsCaprichoso = ratioC * perPart;
  const brincantesG = ratioG * 20;
  const brincantesC = ratioC * 20;

  return [
    {
      id: 'divisao',
      titulo: 'Festa 1 · Tecido para os dois bois',
      prompt: `Chegaram ${tecido} metros de tecido para as fantasias. Garantido e Caprichoso recebem a mesma quantidade. Quantos metros vão para cada boi?`,
      equacao: `${tecido} ÷ 2 = ?`,
      answer: perBoi,
      unit: 'm',
      options: shuffledOptions(perBoi, [perBoi + 6, Math.max(1, perBoi - 6), tecido], rng),
      hint: `Reparta um a um entre vermelho e azul, ou pense: que número, somado com ele mesmo, dá ${tecido}?`,
      explanation: `${tecido} ÷ 2 = ${perBoi} m para cada boi. Dividir igual é ninguém ficar com mais tecido que o outro.`,
    },
    {
      id: 'area',
      titulo: 'Festa 2 · A área da praça',
      prompt: `A praça da festa é um retângulo de ${comprimento} m de comprimento por ${largura} m de largura. Qual é a área da praça, em metros quadrados?`,
      equacao: `${comprimento} × ${largura} = ?`,
      answer: area,
      unit: 'm²',
      options: shuffledOptions(area, [(comprimento + largura) * 2, area + comprimento, Math.max(1, area - largura)], rng),
      hint: `Área é quantos quadrados de 1 m × 1 m cabem na praça: ${largura} fileiras de ${comprimento}. Não confunda com o contorno.`,
      explanation: `${comprimento} × ${largura} = ${area} m². Área mede a superfície: é o tamanho do chão onde os dois bois vão brincar.`,
    },
    {
      id: 'proporcional',
      titulo: 'Festa 3 · Igual e justo nem sempre são a mesma conta',
      prompt: `São ${kits} kits de lanche para os brincantes: o Garantido traz ${brincantesG} brincantes e o Caprichoso, ${brincantesC}. Repartindo na proporção dos brincantes, quantos kits vão para o Garantido?`,
      equacao: `${kits} × ${ratioG}/${ratioG + ratioC} = ?`,
      answer: kitsGarantido,
      unit: 'kits',
      options: shuffledOptions(kitsGarantido, [kits / 2, kitsCaprichoso, kitsGarantido + perPart], rng),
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

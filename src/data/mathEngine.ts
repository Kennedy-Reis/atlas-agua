import type { AdaptiveState, GradeBand } from '../types/game';
import { formatDecimalBR } from './format';

/**
 * Motor de matemática gerada.
 *
 * Todas as questões são GERADAS na hora (operandos sorteados), não uma lista
 * fixa decorável: repetir o desafio traz números novos e a alternativa
 * correta muda de posição. Cada gerador aceita um `rng` opcional injetável
 * (retorna [0,1)) para testes determinísticos; o padrão é Math.random.
 *
 * The grade band changes the kind of maths, and the adaptive level only the
 * numbers: 6th-7th works with proportion, fractions and percentages; 8th-9th
 * has to write and solve equations, systems, functions and trade-offs.
 */
export type Rng = () => number;

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function shuffle<T>(rng: Rng, items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface BoatPrepRules {
  budget: number;
  maxCargoKg: number;
  requiredIds: string[];
  minOptionalCount: number;
  /** Fuel bonus the chosen load must reach; 0 when there is no such goal. */
  minFuelBonus: number;
  guidance: string;
}

export interface MathChoiceQuestion {
  id: string;
  stageTitle: string;
  folklorePrompt: string;
  dataCard: Array<{ label: string; value: string }>;
  question: string;
  options: Array<{ id: string; label: string; sublabel?: string }>;
  correctOptionId: string;
  hintLevel1: string;
  hintLevel2: string;
  successNote: string;
}

export interface RouteOption {
  id: string;
  name: string;
  distanceKm: number;
  speedKmH: number;
  fuelPerKm: number;
  timeHours: number;
  fuelCost: number;
  note: string;
}

export interface CurupiraRouteChallenge {
  prompt: string;
  goalLabel: string;
  /** Latest arrival allowed; null when one route wins on both time and fuel. */
  timeLimitHours: number | null;
  routes: RouteOption[];
  bestRouteId: string;
  hintLevel1: string;
  hintLevel2: string;
}

export interface CurupiraStepChallenge {
  prompt: string;
  footprintSequence: Array<'N' | 'S' | 'L' | 'O'>;
  correctRealSequence: Array<'N' | 'S' | 'L' | 'O'>;
  hintLevel1: string;
  hintLevel2: string;
}

export interface IaraCrystalTarget {
  id: string;
  name: string;
  riverTheme: string;
  maxLevel: number;
  targetLevel: number;
  clueLabel: string;
  frequencyHz: number;
  hint: string;
}

/** Both bands start in the middle, so the level can move either way. */
export function createInitialAdaptiveState(gradeBand: GradeBand): AdaptiveState {
  return {
    profile: gradeBand,
    level: 2,
    streak: 0,
    mistakes: 0,
    hintsUsed: 0,
    solvedCount: 0,
  };
}

/**
 * Adaptativo (regras documentadas):
 * - Acerto sem dica vale 1 passo; acerto COM dica vale meio passo (0,5).
 *   Sobe de nível ao acumular 2 passos: 2 acertos sem dica, OU 4 com dica,
 *   OU combinações (ex.: 1 sem dica + 2 com dica). Antes, acerto com dica
 *   nunca subia — a criança que pedia ajuda ficava presa no nível.
 * - Ao subir OU descer de nível, `streak` e `mistakes` zeram: o contador de
 *   erros não fica "armado" para derrubar de novo no erro seguinte.
 * - Qualquer acerto zera `mistakes`.
 * - Erro zera `streak`; 2 erros seguidos descem um nível (e zeram os
 *   contadores, inclusive no nível 1, para recomeçar o ciclo limpo).
 */
export function updateAdaptiveState(
  prev: AdaptiveState,
  wasCorrect: boolean,
  usedHint: boolean,
): AdaptiveState {
  if (wasCorrect) {
    const streak = prev.streak + (usedHint ? 0.5 : 1);
    if (streak >= 2) {
      const level = Math.min(3, prev.level + 1) as 1 | 2 | 3;
      return {
        ...prev,
        level,
        streak: 0,
        mistakes: 0,
        solvedCount: prev.solvedCount + 1,
        hintsUsed: prev.hintsUsed + (usedHint ? 1 : 0),
      };
    }
    return {
      ...prev,
      streak,
      mistakes: 0,
      solvedCount: prev.solvedCount + 1,
      hintsUsed: prev.hintsUsed + (usedHint ? 1 : 0),
    };
  }
  const mistakes = prev.mistakes + 1;
  if (mistakes >= 2) {
    const level = Math.max(1, prev.level - 1) as 1 | 2 | 3;
    return { ...prev, level, streak: 0, mistakes: 0 };
  }
  return { ...prev, streak: 0, mistakes };
}

const ESSENTIAL_ITEM_IDS = ['bussola_solar', 'sonda_fluvial', 'lanterna_igapo'];

export function getBoatPrepRules(gradeBand: GradeBand, level: 1 | 2 | 3): BoatPrepRules {
  if (gradeBand === 'cartografo_9_11') {
    return {
      budget: level === 3 ? 65 : 70,
      maxCargoKg: level === 3 ? 40 : 42,
      requiredIds: ESSENTIAL_ITEM_IDS,
      minOptionalCount: 1,
      minFuelBonus: 0,
      guidance:
        'Inclua os 3 instrumentos essenciais e pelo menos 1 provisão extra sem ultrapassar o limite de peso (kg) nem o orçamento de Manaus.',
    };
  }
  // Two constraints and a goal: the lightest pair of extras is not the best one.
  return {
    budget: 75,
    maxCargoKg: 52,
    requiredIds: ESSENTIAL_ITEM_IDS,
    minOptionalCount: 2,
    minFuelBonus: 40,
    guidance:
      'Peso ≤ 52 kg e custo ≤ 75 moedas. Leve os 3 essenciais, 2 extras e a maior autonomia de combustível que couber.',
  };
}

/** Shuffles ready-made labels, so the right one can be in any position. */
function buildLabelOptions(
  rng: Rng,
  correct: string,
  wrong: string[],
): { options: MathChoiceQuestion['options']; correctOptionId: string } {
  const ids = ['a', 'b', 'c'];
  const ordered = shuffle(rng, [correct, ...wrong]);
  return {
    options: ordered.map((label, idx) => ({ id: ids[idx], label })),
    correctOptionId: ids[ordered.indexOf(correct)],
  };
}

/**
 * Monta 3 alternativas embaralhadas: a correta pode cair em qualquer
 * posição (a, b ou c) — nunca segue um padrão fixo decorável.
 */
function buildShuffledOptions(
  rng: Rng,
  correct: number,
  distractorPool: number[],
  format: (value: number) => string,
): { options: MathChoiceQuestion['options']; correctOptionId: string } {
  const values = new Set<number>([correct]);
  for (const d of shuffle(rng, distractorPool)) {
    if (values.size >= 3) break;
    if (d > 0 && d !== correct) values.add(d);
  }
  let bump = 2;
  while (values.size < 3) {
    if (!values.has(correct + bump)) values.add(correct + bump);
    bump += 1;
  }
  const [, ...wrong] = values;
  return buildLabelOptions(rng, format(correct), wrong.map(format));
}

/** 6th-7th: proportion, fraction of a whole and percentage increase. */
function generateProportionalRiverQuestions(level: 1 | 2 | 3, rng: Rng): MathChoiceQuestion[] {
  const baseMin = pick(rng, [20, 30]);
  const baseKm = level === 3 ? 2 : pick(rng, [2, 3]);
  const factor = pick(rng, level === 1 ? [2, 3] : level === 2 ? [3, 4, 5] : [1.5, 2.5, 3.5]);
  const targetMin = baseMin * factor;
  const targetKm = baseKm * factor;

  const [num, den] = pick<readonly [number, number]>(
    rng,
    level === 1 ? [[1, 4], [3, 4], [2, 3]] : [[3, 4], [2, 5], [3, 8], [5, 6]],
  );
  const partM = randInt(rng, 3, level === 1 ? 6 : 12);
  const totalM = den * partM;
  const litM = num * partM;
  const darkM = totalM - litM;

  const flowBase = pick(rng, [80, 100, 120, 140, 160, 180, 200]);
  const pct = pick(rng, level === 1 ? [10, 20, 50] : level === 2 ? [10, 20, 25, 30] : [15, 25, 35, 45]);
  const increase = (flowBase * pct) / 100;
  const flood = flowBase + increase;

  const q1 = buildShuffledOptions(rng, targetKm, [baseKm + targetMin - baseMin, targetKm + baseKm, targetKm - 1], (v) => `${formatDecimalBR(v)} km`);
  const q2 = buildShuffledOptions(rng, darkM, [litM, partM, totalM - num], (v) => `${v} m`);
  const q3 = buildShuffledOptions(rng, flood, [flowBase + pct, flowBase + increase / 2, increase], (v) => `${formatDecimalBR(v)} mil m³/s`);

  return [
    {
      id: 'cg_1',
      stageTitle: 'Anel 1 · O ritmo da correnteza',
      folklorePrompt: 'Uma folha de vitória-régia desce o Solimões sempre no mesmo ritmo.',
      dataCard: [
        { label: `Em ${baseMin} min`, value: `${baseKm} km` },
        { label: `Em ${formatDecimalBR(targetMin)} min`, value: '? km' },
      ],
      question: `No mesmo ritmo, quantos quilômetros a folha desce em ${formatDecimalBR(targetMin)} minutos?`,
      options: q1.options,
      correctOptionId: q1.correctOptionId,
      hintLevel1: `Quantas vezes ${baseMin} minutos cabem em ${formatDecimalBR(targetMin)} minutos?`,
      hintLevel2: `Tempo e distância crescem juntos: multiplique os ${baseKm} km pelo mesmo número que leva ${baseMin} até ${formatDecimalBR(targetMin)}.`,
      successNote: 'Mesmo ritmo, mesma proporção: o tempo e a distância foram multiplicados pelo mesmo número.',
    },
    {
      id: 'cg_2',
      stageTitle: 'Anel 2 · As escamas acesas',
      folklorePrompt: `A Boiúna mede ${totalM} m, e ${num}/${den} do corpo dela já brilham.`,
      dataCard: [
        { label: 'Corpo inteiro', value: `${totalM} m` },
        { label: 'Parte acesa', value: `${num}/${den}` },
      ],
      question: 'Quantos metros do corpo ainda estão apagados?',
      options: q2.options,
      correctOptionId: q2.correctOptionId,
      hintLevel1: `Divida ${totalM} m em ${den} partes iguais.`,
      hintLevel2: `Se ${num} das ${den} partes brilham, conte quantas faltam e junte os metros delas.`,
      successNote: 'A fração apagada é o que falta para completar o corpo inteiro.',
    },
    {
      id: 'cg_3',
      stageTitle: 'Anel 3 · Vazão na cheia',
      folklorePrompt: `Na cheia, a vazão medida pela Boiúna sobe ${pct}% em relação à média.`,
      dataCard: [
        { label: 'Vazão média', value: `${flowBase} mil m³/s` },
        { label: 'Aumento na cheia', value: `+${pct}%` },
      ],
      question: 'Qual é a vazão no pico da cheia?',
      options: q3.options,
      correctOptionId: q3.correctOptionId,
      hintLevel1: `Primeiro ache quanto é ${pct}% de ${flowBase}; 10% é só dividir por 10.`,
      hintLevel2: `Calcule o aumento (${pct}% de ${flowBase}) e depois some esse aumento à vazão média de ${flowBase}.`,
      successNote: 'Os três anéis da Cobra Grande brilham: a porcentagem foi calculada sobre a vazão média.',
    },
  ];
}

/** 8th-9th: choose the function, find where two functions meet and solve a system. */
function generateAlgebraicRiverQuestions(level: 1 | 2 | 3, rng: Rng): MathChoiceQuestion[] {
  const rising = level === 1 || rng() < 0.5;
  const start = pick(rng, [90, 120, 150, 180]);
  const rate = randInt(rng, 3, 9);
  const [sign, wrongSign] = rising ? ['+', '−'] : ['−', '+'];
  const q1 = buildLabelOptions(rng, `h = ${start} ${sign} ${rate}t`, [
    `h = ${rate} ${sign} ${start}t`,
    `h = ${start} ${wrongSign} ${rate}t`,
  ]);

  const days = pick(rng, level === 1 ? [3, 4, 5] : level === 2 ? [6, 7, 8] : [9, 12, 15]);
  const slowRate = randInt(rng, 2, 4);
  const rateGap = randInt(rng, 2, level === 1 ? 3 : 5);
  const fastRate = slowRate + rateGap;
  const lowStart = pick(rng, [20, 30, 40, 50]);
  const startGap = rateGap * days;
  const highStart = lowStart + startGap;
  const q2 = buildShuffledOptions(
    rng,
    days,
    [Math.round(startGap / fastRate), days + 2, Math.round(startGap / (fastRate + slowRate))],
    (v) => `${v} ${v === 1 ? 'dia' : 'dias'}`,
  );

  const current = randInt(rng, 2, level === 1 ? 3 : 5);
  const boat = pick(rng, level === 1 ? [10, 12] : [12, 14, 15, 17]);
  const downstream = boat + current;
  const upstream = boat - current;
  const q3 = buildShuffledOptions(rng, current, [current * 2, boat, current + 1], (v) => `${v} km/h`);

  return [
    {
      id: 'cg_1',
      stageTitle: 'Anel 1 · A régua vira função',
      folklorePrompt: 'Samuel anotou a altura da água e quanto ela muda por dia, sempre igual.',
      dataCard: [
        { label: 'Hoje', value: `${start} cm` },
        { label: 'Por dia', value: `${rising ? 'sobe' : 'desce'} ${rate} cm` },
      ],
      question: 'Qual função dá a altura h, em cm, depois de t dias?',
      options: q1.options,
      correctOptionId: q1.correctOptionId,
      hintLevel1: 'Teste t = 0: a função precisa dar a altura de hoje.',
      hintLevel2: `O valor de hoje fica sozinho. O que muda por dia (${rate} cm) é que multiplica t. A água ${rising ? 'sobe' : 'desce'}: soma ou subtrai?`,
      successNote: 'Valor inicial fixo e variação multiplicando o tempo: isso é uma função afim.',
    },
    {
      id: 'cg_2',
      stageTitle: 'Anel 2 · Quando as réguas se igualam',
      folklorePrompt: 'As duas réguas sobem em ritmos diferentes, e a Boiúna espera elas se igualarem.',
      dataCard: [
        { label: 'Régua do Negro', value: `${highStart} cm, +${slowRate}/dia` },
        { label: 'Régua do Solimões', value: `${lowStart} cm, +${fastRate}/dia` },
      ],
      question: 'Em quantos dias as duas réguas marcam a mesma altura?',
      options: q2.options,
      correctOptionId: q2.correctOptionId,
      hintLevel1: 'Escreva a altura de cada régua depois de t dias e iguale as duas.',
      hintLevel2: `Resolva ${highStart} + ${slowRate}t = ${lowStart} + ${fastRate}t, juntando os termos com t de um lado só.`,
      successNote: 'Igualar as duas funções mostra o dia em que as retas se cruzam.',
    },
    {
      id: 'cg_3',
      stageTitle: 'Anel 3 · A força da correnteza',
      folklorePrompt: 'Com o motor igual, o barco desce o rio mais depressa do que sobe.',
      dataCard: [
        { label: 'Descendo o rio', value: `${downstream} km/h` },
        { label: 'Subindo o rio', value: `${upstream} km/h` },
      ],
      question: 'Qual é a velocidade da correnteza?',
      options: q3.options,
      correctOptionId: q3.correctOptionId,
      hintLevel1: 'Chame o barco de b e a correnteza de c. Descendo elas somam; subindo, a correnteza atrapalha.',
      hintLevel2: `Monte o sistema b + c = ${downstream} e b − c = ${upstream}. Subtraia uma equação da outra para sobrar só c.`,
      successNote: 'Duas medidas, duas incógnitas: o sistema separou o barco da correnteza.',
    },
  ];
}

export function generateCobraGrandeQuestions(
  gradeBand: GradeBand,
  level: 1 | 2 | 3,
  rng: Rng = Math.random,
): MathChoiceQuestion[] {
  return gradeBand === 'cartografo_9_11'
    ? generateProportionalRiverQuestions(level, rng)
    : generateAlgebraicRiverQuestions(level, rng);
}

const ROUTE_NAMES = [
  { id: 'rota_igapo', name: 'Canal das Vitórias-Régias' },
  { id: 'rota_boto', name: 'Furo do Boto-Cor-de-Rosa' },
  { id: 'rota_raiz', name: 'Curva das Samaúmas' },
] as const;

type RouteSpec = Pick<RouteOption, 'distanceKm' | 'speedKmH' | 'fuelPerKm' | 'note'>;

/**
 * The first spec is the best route. Names are drawn and the order shuffled, so
 * neither the position nor the name gives the answer away.
 */
function buildRoutes(specs: RouteSpec[], rng: Rng): { routes: RouteOption[]; bestRouteId: string } {
  const names = shuffle(rng, [...ROUTE_NAMES]);
  const routes = specs.map((spec, i) => ({
    ...names[i],
    ...spec,
    timeHours: spec.distanceKm / spec.speedKmH,
    fuelCost: spec.distanceKm * spec.fuelPerKm,
  }));
  return { routes: shuffle(rng, routes), bestRouteId: names[0].id };
}

/** Best, fastest and cheapest routes as [km, km/h, L/km]; only the first two arrive in time. */
const TRADE_OFF_ROUTES = [
  { limitHours: 2.5, best: [30, 15, 1], fastest: [24, 16, 2], cheapest: [24, 8, 1] },
  { limitHours: 2.5, best: [36, 18, 1], fastest: [30, 20, 2], cheapest: [30, 10, 1] },
  { limitHours: 3.5, best: [45, 15, 1], fastest: [40, 20, 2], cheapest: [40, 10, 1] },
  { limitHours: 3.5, best: [48, 16, 1.5], fastest: [45, 18, 2], cheapest: [40, 10, 1.5] },
] as const;

export function generateCurupiraRoutes(
  gradeBand: GradeBand,
  level: 1 | 2 | 3,
  rng: Rng = Math.random,
): CurupiraRouteChallenge {
  if (gradeBand === 'naturalista_12_14') {
    const scenario = pick(rng, level === 1 ? TRADE_OFF_ROUTES.slice(0, 2) : TRADE_OFF_ROUTES);
    const limit = formatDecimalBR(scenario.limitHours);
    const spec = (
      [distanceKm, speedKmH, fuelPerKm]: readonly [number, number, number],
      note: string,
    ): RouteSpec => ({ distanceKm, speedKmH, fuelPerKm, note });
    return {
      prompt: `A névoa fecha Anavilhanas em ${limit} h. Entre as rotas que chegam a tempo, escolha a que gasta menos combustível.`,
      goalLabel: `Tempo = km ÷ km/h ≤ ${limit} h · Gasto = km × L/km, o menor possível`,
      timeLimitHours: scenario.limitHours,
      ...buildRoutes(
        [
          spec(scenario.best, 'Canal aberto, com motor em ritmo econômico.'),
          spec(scenario.fastest, 'Motor forçado o caminho todo.'),
          spec(scenario.cheapest, 'Canal estreito, com raízes que seguram o barco.'),
        ],
        rng,
      ),
      hintLevel1: `São dois passos: primeiro corte quem passa de ${limit} h, depois compare os litros.`,
      hintLevel2:
        'A rota mais rápida pode gastar demais, e a mais econômica pode chegar tarde. Calcule tempo e litros das três.',
    };
  }

  const bestDist = pick(rng, level === 1 ? [18, 24] : [24, 30, 36]);
  const bestSpeed = pick(rng, [10, 12]);
  // Rota curta mas lenta e gastona; rota longa e segura. Ambas perdem nos
  // dois critérios (tempo E combustível) para a melhor rota.
  const slowDist = Math.max(10, bestDist - pick(rng, [3, 6]));
  const longDist = bestDist + pick(rng, [10, 14, 18]);
  return {
    prompt:
      'Compare distância, velocidade da embarcação e consumo por km nos canais de Anavilhanas, no Baixo Rio Negro. Qual rota chega em MENOS TEMPO e economiza mais combustível?',
    goalLabel: 'Calcule Tempo = Distância ÷ Velocidade e Combustível = Distância × Consumo',
    timeLimitHours: null,
    ...buildRoutes(
      [
        {
          distanceKm: bestDist,
          speedKmH: bestSpeed,
          fuelPerKm: 1,
          note: `Correnteza favorável (${bestSpeed} km/h) e baixo consumo (1 L/km).`,
        },
        {
          distanceKm: slowDist,
          speedKmH: 5,
          fuelPerKm: 2,
          note: 'Curto no mapa, mas com raízes que deixam o barco lento (5 km/h) e gastão (2 L/km).',
        },
        {
          distanceKm: longDist,
          speedKmH: 10,
          fuelPerKm: 1,
          note: 'Largo e seguro, mas é uma volta bem mais longa.',
        },
      ],
      rng,
    ),
    hintLevel1:
      'Para cada rota, divida a distância pela velocidade (tempo) e multiplique a distância pelo consumo (combustível).',
    hintLevel2:
      'Monte uma tabelinha com as três rotas: tempo de um lado, litros do outro. A vencedora é a menor nos dois lados ao mesmo tempo — nem sempre é a mais curta no mapa!',
  };
}

export function invertDirection(dir: 'N' | 'S' | 'L' | 'O'): 'N' | 'S' | 'L' | 'O' {
  if (dir === 'N') return 'S';
  if (dir === 'S') return 'N';
  if (dir === 'L') return 'O';
  return 'L';
}

const DIR_NAMES: Record<'N' | 'S' | 'L' | 'O', string> = {
  N: 'Norte (↑)',
  S: 'Sul (↓)',
  L: 'Leste (→)',
  O: 'Oeste (←)',
};

export function generateCurupiraFootprints(
  gradeBand: GradeBand,
  level: 1 | 2 | 3,
  rng: Rng = Math.random,
): CurupiraStepChallenge {
  const len = gradeBand === 'cartografo_9_11' ? (level === 3 ? 4 : 3) : level === 1 ? 4 : 5;
  const dirs: Array<'N' | 'S' | 'L' | 'O'> = ['N', 'S', 'L', 'O'];
  const base: Array<'N' | 'S' | 'L' | 'O'> = [];
  while (base.length < len) {
    const next = pick(rng, dirs);
    // Sem repetir a mesma direção duas vezes seguidas (trilha mais legível).
    if (base.length > 0 && base[base.length - 1] === next) continue;
    base.push(next);
  }
  const correctReal = base.map(invertDirection);

  return {
    prompt:
      'Os pés do Curupira apontam para trás! Se a pegada na lama aponta para o NORTE (↑), o guardião realmente caminhou para o SUL (↓). Descubra o caminho VERDADEIRO invertendo cada pegada:',
    footprintSequence: base,
    correctRealSequence: correctReal,
    hintLevel1:
      'Lembre-se dos pares opostos da bússola: Norte (↑) ↔ Sul (↓) e Leste (→) ↔ Oeste (←).',
    // Caminho guiado: resolve só a primeira pegada como exemplo, sem entregar a sequência.
    hintLevel2: `Inverta uma pegada de cada vez. Exemplo com a primeira: ela aponta para ${DIR_NAMES[base[0]]}, então o Curupira andou para ${DIR_NAMES[correctReal[0]]}. Faça o mesmo com as outras, na ordem.`,
  };
}

interface CrystalSpec {
  id: string;
  name: string;
  riverTheme: string;
  frequencyHz: number;
}

const CRYSTAL_SPECS: CrystalSpec[] = [
  { id: 'cristal_negro', name: 'Cristal do Rio Negro', riverTheme: 'Manaus · Águas Escuras', frequencyHz: 261.63 },
  { id: 'cristal_solimoes', name: 'Cristal do Solimões', riverTheme: 'Careiro · Encontro das Águas', frequencyHz: 329.63 },
  {
    id: 'cristal_amazonas',
    name: 'Cristal do Amazonas',
    // Parintins fica na Ilha Tupinambarana, no Rio Amazonas — não há
    // "Cachoeira da Iara" lá; a Iara é a lenda, o lugar é o festival dos bois.
    riverTheme: 'Parintins · Ilha Tupinambarana, Rio Amazonas',
    frequencyHz: 392.0,
  },
];

type CrystalPuzzle = Pick<IaraCrystalTarget, 'maxLevel' | 'targetLevel' | 'clueLabel' | 'hint'>;

function fractionCrystal(rng: Rng): CrystalPuzzle {
  const maxLevel = pick(rng, [8, 12]);
  const fractions: Array<readonly [number, number]> =
    maxLevel === 8
      ? [[1, 2], [1, 4], [3, 4], [3, 8], [5, 8]]
      : [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [5, 12]];
  const [num, den] = pick(rng, fractions);
  return {
    maxLevel,
    targetLevel: (maxLevel / den) * num,
    clueLabel: `Fração ${num}/${den} da coluna (de ${maxLevel})`,
    hint:
      num === 1
        ? `Divida a coluna de ${maxLevel} em ${den} partes iguais e suba uma parte.`
        : `Ache quanto vale 1/${den} de ${maxLevel} e junte ${num} partes dessas.`,
  };
}

function percentCrystal(rng: Rng): CrystalPuzzle {
  const maxLevel = 20;
  const pct = pick(rng, [20, 25, 40, 60, 75, 80]);
  return {
    maxLevel,
    targetLevel: (maxLevel * pct) / 100,
    clueLabel: `${pct}% da coluna de ${maxLevel} unidades`,
    hint:
      pct % 25 === 0
        ? `25% é a quarta parte: divida ${maxLevel} por 4${pct === 75 ? ' e junte 3 partes' : ''}.`
        : `Ache 10% de ${maxLevel} (divida por 10) e monte ${pct}% juntando partes de 10%.`,
  };
}

/** The clue is in words: turning it into an equation is part of the challenge. */
function equationCrystal(level: 1 | 2 | 3, rng: Rng): CrystalPuzzle {
  const maxLevel = pick(rng, [12, 20]);
  const x = randInt(rng, 3, maxLevel - 2);
  const b = randInt(rng, 1, 5);
  if (level === 3) {
    const c = 2 * x - b;
    return {
      maxLevel,
      targetLevel: x,
      clueLabel: `O triplo do nível, menos ${b}, é igual ao nível mais ${c}`,
      hint: `Chame o nível de x: 3x − ${b} = x + ${c}. Deixe os termos com x de um lado só.`,
    };
  }
  const factor = pick(rng, [2, 3]);
  const minus = rng() < 0.5;
  const result = factor * x + (minus ? -b : b);
  return {
    maxLevel,
    targetLevel: x,
    clueLabel: `O ${factor === 2 ? 'dobro' : 'triplo'} do nível, ${minus ? 'menos' : 'mais'} ${b}, dá ${result}`,
    hint: `Chame o nível de x: ${factor}x ${minus ? '−' : '+'} ${b} = ${result}. Desfaça uma operação de cada vez.`,
  };
}

export function generateIaraCrystals(
  gradeBand: GradeBand,
  level: 1 | 2 | 3,
  rng: Rng = Math.random,
): IaraCrystalTarget[] {
  return CRYSTAL_SPECS.map((spec) => ({
    ...spec,
    ...(gradeBand === 'naturalista_12_14'
      ? equationCrystal(level, rng)
      : level > 1 && rng() < 0.5
        ? percentCrystal(rng)
        : fractionCrystal(rng)),
  }));
}

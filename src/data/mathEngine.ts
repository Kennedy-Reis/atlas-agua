import type { AdaptiveState, AgeProfile } from '../types/game';
import { formatDecimalBR } from './format';

/**
 * Motor de matemática gerada.
 *
 * Todas as questões são GERADAS na hora (operandos sorteados), não uma lista
 * fixa decorável: repetir o desafio traz números novos e a alternativa
 * correta muda de posição. Cada gerador aceita um `rng` opcional injetável
 * (retorna [0,1)) para testes determinísticos; o padrão é Math.random.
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

/**
 * Nível adaptativo inicial por faixa etária: quem tem 5–8 anos começa no
 * nível 1 (não no 2, como os mais velhos). Quem cria o estado inicial deve
 * usar `createInitialAdaptiveState` (App/worldData integram chamando isto).
 */
export function getInitialAdaptiveLevel(profile: AgeProfile): 1 | 2 | 3 {
  return profile === 'mirim_5_8' ? 1 : 2;
}

export function createInitialAdaptiveState(profile: AgeProfile): AdaptiveState {
  return {
    profile,
    level: getInitialAdaptiveLevel(profile),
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

export function getBoatPrepRules(profile: AgeProfile, level: 1 | 2 | 3): BoatPrepRules {
  if (profile === 'mirim_5_8') {
    return {
      budget: 75,
      maxCargoKg: 46,
      requiredIds: ['bussola_solar', 'sonda_fluvial', 'lanterna_igapo'],
      minOptionalCount: 1,
      guidance:
        'Escolha os 3 instrumentos essenciais de Samuel e mais pelo menos 1 item extra, mantendo o peso até 46 kg e gastando até 75 moedas.',
    };
  }
  if (profile === 'cartografo_9_11') {
    return {
      budget: level === 3 ? 65 : 70,
      maxCargoKg: level === 3 ? 40 : 42,
      requiredIds: ['bussola_solar', 'sonda_fluvial', 'lanterna_igapo'],
      minOptionalCount: 1,
      guidance:
        'Inclua os 3 instrumentos essenciais e pelo menos 1 provisão extra sem ultrapassar o limite de peso (kg) nem o orçamento de Manaus.',
    };
  }
  return {
    budget: level === 1 ? 70 : 65,
    maxCargoKg: level === 1 ? 42 : 40,
    requiredIds: ['bussola_solar', 'sonda_fluvial', 'lanterna_igapo'],
    minOptionalCount: 1,
    guidance:
      'Otimize o carregamento do barco "Esperança do Negro": leve os 3 instrumentos essenciais e ao menos 1 suprimento respeitando orçamento e linha d\'água.',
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
  const ordered = shuffle(rng, Array.from(values));
  const ids = ['a', 'b', 'c'];
  let correctOptionId = 'a';
  const options = ordered.map((value, idx) => {
    if (value === correct) correctOptionId = ids[idx];
    return { id: ids[idx], label: format(value) };
  });
  return { options, correctOptionId };
}

export function generateCobraGrandeQuestions(
  profile: AgeProfile,
  level: 1 | 2 | 3,
  rng: Rng = Math.random,
): MathChoiceQuestion[] {
  if (profile === 'mirim_5_8') {
    const step = level === 1 ? randInt(rng, 2, 3) : level === 2 ? randInt(rng, 2, 5) : randInt(rng, 3, 6);
    const start = level === 1 ? randInt(rng, 2, 6) : randInt(rng, 3, 12);
    const third = start + step * 2;
    const ans1 = third + step;
    const tempNegro = randInt(rng, 27, 29);
    const diffTemp = randInt(rng, 3, level === 1 ? 5 : 8);
    const tempSolimoes = tempNegro - diffTemp;
    const ringA = randInt(rng, 3, level === 1 ? 7 : 12);
    const ringB = randInt(rng, 2, level === 1 ? 7 : 11);
    const sumRings = ringA + ringB;

    const q1 = buildShuffledOptions(rng, ans1, [ans1 - step, ans1 + step, ans1 + 1, ans1 - 1, ans1 + 2], (v) => `${v} m`);
    const q2 = buildShuffledOptions(rng, diffTemp, [diffTemp + 1, diffTemp + 2, diffTemp - 1, diffTemp + 3], (v) => `${v} °C`);
    const q3 = buildShuffledOptions(rng, sumRings, [sumRings - 1, sumRings + 1, sumRings + 2, Math.abs(ringA - ringB)], (v) => `${v} metros`);

    return [
      {
        id: 'cg_1',
        stageTitle: 'Anel 1 · Padrão das Escamas da Boiúna',
        folklorePrompt:
          'Os pilares luminosos da Cobra Grande acendem seguindo um ritmo regular nas águas do Careiro, a sudeste de Manaus.',
        dataCard: [
          { label: 'Pilar 1', value: `${start} m` },
          { label: 'Pilar 2', value: `${start + step} m` },
          { label: 'Pilar 3', value: `${third} m` },
          { label: 'Pilar 4', value: '? m' },
        ],
        question: 'Qual é a medida do 4º pilar para completar a sequência da Boiúna?',
        options: q1.options,
        correctOptionId: q1.correctOptionId,
        hintLevel1: `Observe quanto aumenta de um pilar para o outro: de ${start} para ${start + step}.`,
        // Dica 2 é caminho guiado: monta a conta, mas quem calcula é a criança.
        hintLevel2: `A cada pilar somamos o mesmo tanto. Pegue o 3º pilar (${third}) e some esse tanto mais uma vez, contando nos dedos se precisar.`,
        successNote: 'O primeiro anel da Cobra Grande acendeu sobre o Encontro das Águas!',
      },
      {
        id: 'cg_2',
        stageTitle: 'Anel 2 · Temperatura dos Dois Rios',
        folklorePrompt:
          'A sonda do Professor Samuel mediu as águas escuras do Rio Negro e as águas barrentas do Rio Solimões.',
        dataCard: [
          { label: 'Rio Negro (escuro)', value: `${tempNegro} °C` },
          { label: 'Rio Solimões (barrento)', value: `${tempSolimoes} °C` },
        ],
        question: 'Quantos graus o Rio Negro é mais quente que o Rio Solimões?',
        options: q2.options,
        correctOptionId: q2.correctOptionId,
        hintLevel1: `Conte quantos números faltam para ir de ${tempSolimoes} até chegar em ${tempNegro}.`,
        hintLevel2: `Monte a subtração ${tempNegro} − ${tempSolimoes} e conte para trás a partir de ${tempNegro}, um dedo para cada grau.`,
        successNote: 'A diferença de temperatura ajuda a explicar por que os dois rios não se misturam logo!',
      },
      {
        id: 'cg_3',
        stageTitle: 'Anel 3 · Altura Total do Arco Fluvial',
        folklorePrompt:
          'Para liberar a correnteza em Careiro da Várzea, precisamos somar os dois blocos do arco da Boiúna.',
        dataCard: [
          { label: 'Base na Várzea', value: `${ringA} metros` },
          { label: 'Crista da Serpente', value: `${ringB} metros` },
        ],
        question: 'Qual é a altura total do arco somando a base e a crista?',
        options: q3.options,
        correctOptionId: q3.correctOptionId,
        hintLevel1: `Junte os ${ringA} metros da base com os ${ringB} metros da crista.`,
        hintLevel2: `Comece do número maior e conte para frente: a partir de ${Math.max(ringA, ringB)}, avance ${Math.min(ringA, ringB)} passos.`,
        successNote: 'Todos os anéis da Cobra Grande brilham! O Selo de Careiro da Várzea é seu!',
      },
    ];
  }

  if (profile === 'cartografo_9_11') {
    const negroVel = pick(rng, [2, 2, 3] as const);
    const ratio = randInt(rng, 2, level === 1 ? 3 : 4);
    const solimoesVel = negroVel * ratio;
    const baseSeq = randInt(rng, 2, level === 1 ? 4 : 7);
    const seq3 = baseSeq * 4;
    const seq4 = baseSeq * 8;
    const speed = randInt(rng, 3, level === 1 ? 6 : 9);
    const hours = randInt(rng, 2, level === 1 ? 4 : 6);
    const ansDist = speed * hours;

    const q1 = buildShuffledOptions(rng, ratio, [ratio + 1, ratio - 1, ratio + 2, solimoesVel - negroVel], (v) => `${v} vezes mais rápida`);
    const q2 = buildShuffledOptions(rng, seq4, [baseSeq * 6, seq4 + baseSeq, seq3 + baseSeq * 2, seq4 - baseSeq], (v) => `${v} m`);
    const q3 = buildShuffledOptions(rng, ansDist, [ansDist - speed, ansDist + speed, speed + hours, ansDist + hours], (v) => `${v} km`);

    return [
      {
        id: 'cg_1',
        stageTitle: 'Anel 1 · Velocidade do Encontro das Águas',
        folklorePrompt:
          'A sonda de Samuel registrou que a correnteza do Solimões em Careiro corre muito mais depressa que a do Rio Negro.',
        dataCard: [
          { label: 'Rio Negro', value: `${negroVel} km/h` },
          { label: 'Rio Solimões', value: `${solimoesVel} km/h` },
        ],
        question: 'Quantas vezes a correnteza do Rio Solimões é mais rápida que a do Rio Negro?',
        options: q1.options,
        correctOptionId: q1.correctOptionId,
        hintLevel1: `Veja quantas vezes o número ${negroVel} cabe dentro de ${solimoesVel}.`,
        hintLevel2: `Monte a divisão ${solimoesVel} ÷ ${negroVel}: conte de ${negroVel} em ${negroVel} até chegar em ${solimoesVel} e veja quantos saltos foram.`,
        successNote: 'Perfeito! A diferença de velocidade impede a mistura imediata dos rios.',
      },
      {
        id: 'cg_2',
        stageTitle: 'Anel 2 · Padrão Geométrico da Boiúna',
        folklorePrompt:
          'Cada anel da Cobra Grande dobra o comprimento do anel anterior ao longo do canal fluvial.',
        dataCard: [
          { label: 'Anel 1', value: `${baseSeq} m` },
          { label: 'Anel 2', value: `${baseSeq * 2} m` },
          { label: 'Anel 3', value: `${seq3} m` },
          { label: 'Anel 4', value: '? m' },
        ],
        question: 'Seguindo o padrão de dobrar a cada anel, quanto mede o 4º anel?',
        options: q2.options,
        correctOptionId: q2.correctOptionId,
        hintLevel1: `Dobrar é somar o número com ele mesmo: o 3º anel mede ${seq3} m.`,
        hintLevel2: `Some ${seq3} + ${seq3} (ou multiplique ${seq3} × 2) e confira se o resultado é o dobro do anel anterior.`,
        successNote: 'O segundo anel da Cobra Grande ecoou pelas águas barrentas!',
      },
      {
        id: 'cg_3',
        stageTitle: 'Anel 3 · Travessia na Correnteza',
        folklorePrompt:
          'Uma folha de vitória-régia desliza pela correnteza constante do Solimões a partir de Careiro da Várzea.',
        dataCard: [
          { label: 'Velocidade da correnteza', value: `${speed} km/h` },
          { label: 'Tempo de observação', value: `${hours} horas` },
        ],
        question: 'Quantos quilômetros a folha percorre ao todo nesse tempo?',
        options: q3.options,
        correctOptionId: q3.correctOptionId,
        hintLevel1: `A cada 1 hora ela anda ${speed} km. São ${hours} horas de viagem.`,
        hintLevel2: `Some ${speed} repetido ${hours} vezes (uma para cada hora) — ou monte a multiplicação ${speed} × ${hours}.`,
        successNote: 'A Cobra Grande despertou em plena harmonia com o Encontro das Águas!',
      },
    ];
  }

  // Naturalista 12-14+
  const vSolimoes = pick(rng, [4, 5, 6, 8] as const);
  const vNegro = randInt(rng, 2, 3);
  const timeHours = pick(rng, level === 1 ? [0.5, 1, 1.5] : [0.5, 1, 1.5, 2] as const);
  const distMeet = vSolimoes * timeHours;
  const timeSolMin = timeHours * 60;
  const avgDepth = randInt(rng, 18, level === 1 ? 32 : 48);
  const depthSpread = randInt(rng, 3, 12);
  const depthA = avgDepth - depthSpread;
  const depthB = avgDepth + depthSpread;
  const flowBase = pick(rng, [80, 100, 120, 140, 150, 160, 180, 200] as const);
  const flowIncreasePct = pick(rng, level === 1 ? [10, 20] : [10, 20, 25, 50] as const);
  const flowIncrease = (flowBase * flowIncreasePct) / 100;
  const flowFlood = flowBase + flowIncrease;

  const q1 = buildShuffledOptions(rng, timeSolMin, [timeSolMin + 30, timeSolMin / 2, timeSolMin + 15, Math.round((distMeet / vNegro) * 60)], (v) => `${v} minutos`);
  const q2 = buildShuffledOptions(rng, avgDepth, [avgDepth - 3, avgDepth + 4, depthA, depthB], (v) => `${v} m`);
  const q3 = buildShuffledOptions(rng, flowFlood, [flowBase + flowIncreasePct, flowFlood + 15, flowBase + flowIncrease / 2, flowFlood - 10], (v) => `${formatDecimalBR(v)} mil m³/s`);

  return [
    {
      id: 'cg_1',
      stageTitle: 'Anel 1 · Tempo no Trecho do Encontro das Águas',
      folklorePrompt:
        'Os dois rios correm paralelos por um trecho de observação marcado pelas boias do Professor Samuel.',
      dataCard: [
        { label: 'Extensão monitorada', value: `${formatDecimalBR(distMeet)} km` },
        { label: 'Velocidade Solimões', value: `${vSolimoes} km/h` },
        { label: 'Velocidade Negro', value: `${vNegro} km/h` },
      ],
      question:
        'Em quantos minutos uma partícula de sedimento no Rio Solimões cruza esse trecho monitorado?',
      options: q1.options,
      correctOptionId: q1.correctOptionId,
      hintLevel1: `Use tempo = distância ÷ velocidade, com a velocidade do Solimões (${vSolimoes} km/h), e depois converta horas para minutos (× 60).`,
      hintLevel2: `Primeiro calcule ${formatDecimalBR(distMeet)} ÷ ${vSolimoes} para achar o tempo em horas; depois multiplique esse resultado por 60.`,
      successNote: 'Cálculo hidrométrico exato! O primeiro anel da Boiúna ilumina o canal.',
    },
    {
      id: 'cg_2',
      stageTitle: 'Anel 2 · Profundidade Média do Canal',
      folklorePrompt:
        'A sonda registrou duas profundidades distintas nas margens de Careiro da Várzea.',
      dataCard: [
        { label: 'Margem do Negro', value: `${depthA} m` },
        { label: 'Calha do Solimões', value: `${depthB} m` },
      ],
      question: 'Qual é a profundidade média entre as duas medições do canal?',
      options: q2.options,
      correctOptionId: q2.correctOptionId,
      hintLevel1: `A média fica bem no meio do caminho entre ${depthA} m e ${depthB} m.`,
      hintLevel2: `Some as duas profundidades (${depthA} + ${depthB}) e divida o total por 2.`,
      successNote: 'A batimetria do canal foi mapeada no Atlas do Professor Samuel!',
    },
    {
      id: 'cg_3',
      stageTitle: 'Anel 3 · Vazão na Cheia Amazônica',
      folklorePrompt:
        `Durante a cheia, a vazão local registrada nos sensores da Boiúna sobe ${flowIncreasePct}% em relação à média.`,
      dataCard: [
        { label: 'Vazão média', value: `${flowBase} mil m³/s` },
        { label: 'Aumento na cheia', value: `+${flowIncreasePct}%` },
      ],
      question: 'Qual será a vazão total durante o pico da cheia?',
      options: q3.options,
      correctOptionId: q3.correctOptionId,
      hintLevel1: `Primeiro ache quanto é ${flowIncreasePct}% de ${flowBase}; 10% é só dividir por 10.`,
      hintLevel2: `Calcule o aumento (${flowIncreasePct}% de ${flowBase}) e depois some esse aumento à vazão média de ${flowBase}.`,
      successNote: 'Os três anéis da Cobra Grande ressoam! O Selo Ecológico é seu!',
    },
  ];
}

const ROUTE_NAMES = [
  { id: 'rota_igapo', name: 'Canal das Vitórias-Régias' },
  { id: 'rota_boto', name: 'Furo do Boto-Cor-de-Rosa' },
  { id: 'rota_raiz', name: 'Curva das Samaúmas' },
] as const;

export function generateCurupiraRoutes(
  profile: AgeProfile,
  level: 1 | 2 | 3,
  rng: Rng = Math.random,
): {
  prompt: string;
  goalLabel: string;
  routes: RouteOption[];
  bestRouteId: string;
  hintLevel1: string;
  hintLevel2: string;
} {
  // Nomes sorteados para os papéis (melhor/pior) e ordem embaralhada:
  // a rota ótima NÃO fica sempre no meio nem sempre com o mesmo nome.
  const names = shuffle(rng, [...ROUTE_NAMES]);

  if (profile === 'mirim_5_8') {
    const bestDist = pick(rng, [6, 8, 10, 12] as const);
    const specs = [
      { distanceKm: bestDist, note: 'Água calma e caminho direto entre as ilhas.' },
      { distanceKm: bestDist + pick(rng, [4, 6] as const), note: 'Desvio contornando um banco de areia.' },
      { distanceKm: bestDist + pick(rng, [8, 10, 12] as const), note: 'Volta longa contornando as ilhas.' },
    ];
    const routes: RouteOption[] = specs.map((spec, i) => ({
      id: names[i].id,
      name: names[i].name,
      distanceKm: spec.distanceKm,
      speedKmH: 4,
      fuelPerKm: 1,
      timeHours: spec.distanceKm / 4,
      fuelCost: spec.distanceKm,
      note: spec.note,
    }));
    const shuffled = shuffle(rng, routes);
    return {
      prompt:
        'Em Novo Airão, no Baixo Rio Negro, o arquipélago de Anavilhanas tem centenas de ilhas! Escolha a rota que gasta MENOS combustível e chega mais rápido ao Altar do Curupira.',
      goalLabel: 'Menor distância e menor gasto de combustível',
      routes: shuffled,
      bestRouteId: names[0].id,
      hintLevel1: 'Compare o número de quilômetros de cada canal: o menor caminho gasta menos.',
      hintLevel2: 'Coloque as três distâncias em ordem, da menor para a maior, e escolha a primeira da fila.',
    };
  }

  const bestDist = pick(rng, level === 1 ? [18, 24] : [24, 30, 36] as const);
  const bestSpeed = pick(rng, [10, 12] as const);
  const bestTime = bestDist / bestSpeed;
  const bestFuel = bestDist; // 1 L/km
  // Rota curta mas lenta e gastona; rota longa e segura. Ambas perdem nos
  // dois critérios (tempo E combustível) para a melhor rota.
  const slowDist = Math.max(10, bestDist - pick(rng, [3, 6] as const));
  const longDist = bestDist + pick(rng, [10, 14, 18] as const);
  const specs = [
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
  ];
  const routes: RouteOption[] = specs.map((spec, i) => ({
    id: names[i].id,
    name: names[i].name,
    distanceKm: spec.distanceKm,
    speedKmH: spec.speedKmH,
    fuelPerKm: spec.fuelPerKm,
    timeHours: spec.distanceKm / spec.speedKmH,
    fuelCost: spec.distanceKm * spec.fuelPerKm,
    note: spec.note,
  }));
  // Garantia de construção: a melhor rota vence em tempo e combustível.
  // (slowDist/5 > bestTime e slowDist*2 > bestFuel para os valores acima;
  // longDist/10 > bestTime porque longDist > bestDist e bestSpeed >= 10.)
  void bestTime;
  void bestFuel;
  const shuffled = shuffle(rng, routes);
  return {
    prompt:
      'Compare distância, velocidade da embarcação e consumo por km nos canais de Anavilhanas, no Baixo Rio Negro. Qual rota chega em MENOS TEMPO e economiza mais combustível?',
    goalLabel: 'Calcule Tempo = Distância ÷ Velocidade e Combustível = Distância × Consumo',
    routes: shuffled,
    bestRouteId: names[0].id,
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
  profile: AgeProfile,
  level: 1 | 2 | 3,
  rng: Rng = Math.random,
): CurupiraStepChallenge {
  const len =
    profile === 'mirim_5_8' ? 3 : profile === 'cartografo_9_11' ? (level === 3 ? 4 : 3) : level === 1 ? 4 : 5;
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

export function generateIaraCrystals(
  profile: AgeProfile,
  level: 1 | 2 | 3,
  rng: Rng = Math.random,
): IaraCrystalTarget[] {
  const usedTargets = new Set<number>();

  return CRYSTAL_SPECS.map((spec, index) => {
    let maxLevel: number;
    let targetLevel: number;
    let clueLabel: string;
    let hint: string;

    if (profile === 'mirim_5_8') {
      maxLevel = pick(rng, [8, 10] as const);
      const kind = pick(rng, ['metade', 'soma', 'subtracao'] as const);
      if (kind === 'metade') {
        targetLevel = maxLevel / 2;
        clueLabel = `Metade de ${maxLevel} níveis`;
        hint = `Divida ${maxLevel} em duas partes iguais e suba só uma das partes.`;
      } else if (kind === 'soma') {
        targetLevel = randInt(rng, 3, maxLevel - 2);
        const a = randInt(rng, 1, targetLevel - 1);
        clueLabel = `${a} + ${targetLevel - a} níveis`;
        hint = `Comece em ${a} e conte mais ${targetLevel - a} níveis para cima.`;
      } else {
        targetLevel = randInt(rng, 2, maxLevel - 3);
        clueLabel = `${maxLevel} − ${maxLevel - targetLevel} níveis`;
        hint = `Comece no topo (${maxLevel}) e desça ${maxLevel - targetLevel} níveis.`;
      }
    } else if (profile === 'cartografo_9_11') {
      maxLevel = pick(rng, [8, 12] as const);
      const fractions: Array<readonly [number, number]> =
        maxLevel === 8
          ? [[1, 2], [1, 4], [3, 4], [3, 8], [5, 8]]
          : [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [5, 12]];
      const [num, den] = pick(rng, fractions);
      targetLevel = (maxLevel / den) * num;
      clueLabel = `Fração ${num}/${den} da coluna (de ${maxLevel})`;
      hint =
        num === 1
          ? `Divida a coluna de ${maxLevel} em ${den} partes iguais e suba uma parte.`
          : `Ache quanto vale 1/${den} de ${maxLevel} e junte ${num} partes dessas.`;
    } else {
      maxLevel = pick(rng, [12, 20] as const);
      const percents =
        maxLevel === 12 ? ([25, 50, 75] as const) : ([20, 40, 50, 60, 80] as const);
      const pct = pick(rng, level === 1 ? percents.slice(0, 2) : percents);
      targetLevel = (maxLevel * pct) / 100;
      clueLabel = `${pct}% da coluna de ${maxLevel} unidades`;
      hint =
        pct === 50
          ? `50% é a metade: divida ${maxLevel} em duas partes iguais.`
          : `Ache 10% de ${maxLevel} (divida por 10) e monte ${pct}% juntando partes de 10%.`;
    }

    // Evita três cristais idênticos na mesma rodada quando dá para variar.
    if (usedTargets.has(targetLevel) && index > 0 && targetLevel < maxLevel - 1 && profile === 'mirim_5_8') {
      // Mantém a pista coerente: só ajusta se a pista for de soma/subtração,
      // recalculando o rótulo a partir do novo alvo.
      targetLevel += 1;
      clueLabel = `${maxLevel} − ${maxLevel - targetLevel} níveis`;
      hint = `Comece no topo (${maxLevel}) e desça ${maxLevel - targetLevel} níveis.`;
    }
    usedTargets.add(targetLevel);

    return {
      id: spec.id,
      name: spec.name,
      riverTheme: spec.riverTheme,
      maxLevel,
      targetLevel,
      clueLabel,
      frequencyHz: spec.frequencyHz,
      hint,
    };
  });
}

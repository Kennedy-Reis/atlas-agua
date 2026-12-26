import type { AdaptiveState, AgeProfile } from '../types/game';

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

export function updateAdaptiveState(
  prev: AdaptiveState,
  wasCorrect: boolean,
  usedHint: boolean,
): AdaptiveState {
  if (wasCorrect) {
    const streak = usedHint ? prev.streak : prev.streak + 1;
    let level = prev.level;
    if (streak >= 2 && level < 3) {
      level = (level + 1) as 1 | 2 | 3;
    }
    return {
      ...prev,
      level,
      streak,
      solvedCount: prev.solvedCount + 1,
      hintsUsed: prev.hintsUsed + (usedHint ? 1 : 0),
    };
  }
  const mistakes = prev.mistakes + 1;
  let level = prev.level;
  if (mistakes >= 2 && level > 1) {
    level = (level - 1) as 1 | 2 | 3;
  }
  return {
    ...prev,
    level,
    streak: 0,
    mistakes,
  };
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

export function generateCobraGrandeQuestions(
  profile: AgeProfile,
  level: 1 | 2 | 3,
): MathChoiceQuestion[] {
  if (profile === 'mirim_5_8') {
    const step = level === 1 ? 2 : level === 2 ? 3 : 4;
    const start = level === 1 ? 4 : 6;
    const ans1 = start + step * 3;
    const tempNegro = 28;
    const tempSolimoes = level === 1 ? 23 : 22;
    const diffTemp = tempNegro - tempSolimoes;
    const ringA = level === 1 ? 5 : 7;
    const ringB = level === 1 ? 4 : 6;
    const sumRings = ringA + ringB;

    return [
      {
        id: 'cg_1',
        stageTitle: 'Anel 1 · Padrão das Escamas da Boiúna',
        folklorePrompt:
          'Os pilares luminosos da Cobra Grande acendem seguindo um ritmo regular nas águas do Careiro.',
        dataCard: [
          { label: 'Pilar 1', value: `${start} m` },
          { label: 'Pilar 2', value: `${start + step} m` },
          { label: 'Pilar 3', value: `${start + step * 2} m` },
          { label: 'Pilar 4', value: '? m' },
        ],
        question: 'Qual é a medida do 4º pilar para completar a sequência da Boiúna?',
        options: [
          { id: 'a', label: `${ans1 - step + 1} m` },
          { id: 'b', label: `${ans1} m` },
          { id: 'c', label: `${ans1 + 2} m` },
        ],
        correctOptionId: 'b',
        hintLevel1: `Observe quanto aumenta de um pilar para o outro: de ${start} para ${start + step}.`,
        hintLevel2: `A cada pilar somamos +${step}. Então ${start + step * 2} + ${step} = ${ans1}.`,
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
        options: [
          { id: 'a', label: `${diffTemp} °C` },
          { id: 'b', label: `${diffTemp + 2} °C` },
          { id: 'c', label: `${diffTemp - 1} °C` },
        ],
        correctOptionId: 'a',
        hintLevel1: `Conte quantos números faltam para ir de ${tempSolimoes} até chegar em ${tempNegro}.`,
        hintLevel2: `Fazendo a subtração ${tempNegro} − ${tempSolimoes}, encontramos ${diffTemp} °C.`,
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
        options: [
          { id: 'a', label: `${sumRings - 1} metros` },
          { id: 'b', label: `${sumRings + 2} metros` },
          { id: 'c', label: `${sumRings} metros` },
        ],
        correctOptionId: 'c',
        hintLevel1: `Junte os ${ringA} metros da base com os ${ringB} metros da crista.`,
        hintLevel2: `Somando ${ringA} + ${ringB}, o arco inteiro mede ${sumRings} metros.`,
        successNote: 'Todos os anéis da Cobra Grande brilham! O Selo de Careiro da Várzea é seu!',
      },
    ];
  }

  if (profile === 'cartografo_9_11') {
    const mult = level === 1 ? 4 : level === 2 ? 6 : 7;
    const hours = level === 1 ? 3 : 4;
    const ansDist = mult * hours;
    const negroVel = 2;
    const solimoesVel = 6;
    const ratio = solimoesVel / negroVel;
    const baseSeq = level === 1 ? 3 : 4;
    const seq4 = baseSeq * 8;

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
        options: [
          { id: 'a', label: `${ratio} vezes mais rápida` },
          { id: 'b', label: `${ratio + 1} vezes mais rápida` },
          { id: 'c', label: '2 vezes mais rápida' },
        ],
        correctOptionId: 'a',
        hintLevel1: `Veja quantas vezes o número ${negroVel} cabe dentro de ${solimoesVel}.`,
        hintLevel2: `Dividindo ${solimoesVel} ÷ ${negroVel}, descobrimos que é ${ratio} vezes mais rápida!`,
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
          { label: 'Anel 3', value: `${baseSeq * 4} m` },
          { label: 'Anel 4', value: '? m' },
        ],
        question: 'Seguindo o padrão de dobrar a cada anel, quanto mede o 4º anel?',
        options: [
          { id: 'a', label: `${baseSeq * 6} m` },
          { id: 'b', label: `${seq4} m` },
          { id: 'c', label: `${seq4 + baseSeq} m` },
        ],
        correctOptionId: 'b',
        hintLevel1: `Multiplique a medida do 3º anel (${baseSeq * 4}) por 2.`,
        hintLevel2: `Como cada anel dobra, ${baseSeq * 4} × 2 = ${seq4} metros.`,
        successNote: 'O segundo anel da Cobra Grande ecoou pelas águas barrentas!',
      },
      {
        id: 'cg_3',
        stageTitle: 'Anel 3 · Travessia na Correnteza',
        folklorePrompt:
          'Uma folha de vitória-régia desliza pela correnteza constante do Solimões a partir de Careiro da Várzea.',
        dataCard: [
          { label: 'Velocidade da correnteza', value: `${mult} km/h` },
          { label: 'Tempo de observação', value: `${hours} horas` },
        ],
        question: 'Quantos quilômetros a folha percorre ao todo nesse tempo?',
        options: [
          { id: 'a', label: `${ansDist - mult} km` },
          { id: 'b', label: `${ansDist + mult} km` },
          { id: 'c', label: `${ansDist} km` },
        ],
        correctOptionId: 'c',
        hintLevel1: `A cada 1 hora ela anda ${mult} km. Multiplique por ${hours} horas.`,
        hintLevel2: `${mult} × ${hours} = ${ansDist} km percorridos pela correnteza.`,
        successNote: 'A Cobra Grande despertou em plena harmonia com o Encontro das Águas!',
      },
    ];
  }

  // Naturalista 12-14+
  const vNegro = 2;
  const vSolimoes = 6;
  const distMeet = level === 1 ? 6 : level === 2 ? 9 : 12;
  const timeSolMin = (distMeet / vSolimoes) * 60;
  const depthA = level === 1 ? 24 : 30;
  const depthB = level === 1 ? 36 : 45;
  const avgDepth = (depthA + depthB) / 2;
  const flowBase = level === 1 ? 120 : 150;
  const flowIncreasePct = 20;
  const flowFlood = flowBase + (flowBase * flowIncreasePct) / 100;

  return [
    {
      id: 'cg_1',
      stageTitle: 'Anel 1 · Tempo no Trecho do Encontro das Águas',
      folklorePrompt:
        'Os dois rios correm paralelos por um trecho de observação marcado pelas boias do Professor Samuel.',
      dataCard: [
        { label: 'Extensão monitorada', value: `${distMeet} km` },
        { label: 'Velocidade Solimões', value: `${vSolimoes} km/h` },
        { label: 'Velocidade Negro', value: `${vNegro} km/h` },
      ],
      question:
        'Em quantos minutos uma partícula de sedimento no Rio Solimões cruza esse trecho monitorado?',
      options: [
        { id: 'a', label: `${timeSolMin} minutos` },
        { id: 'b', label: `${timeSolMin + 30} minutos` },
        { id: 'c', label: `${Math.round(timeSolMin / 2)} minutos` },
      ],
      correctOptionId: 'a',
      hintLevel1: `Use t = distância ÷ velocidade (${distMeet} ÷ ${vSolimoes} horas) e converta para minutos (× 60).`,
      hintLevel2: `${distMeet} ÷ ${vSolimoes} = ${distMeet / vSolimoes} h. Multiplicando por 60, dá ${timeSolMin} minutos.`,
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
      options: [
        { id: 'a', label: `${avgDepth - 3} m` },
        { id: 'b', label: `${avgDepth} m` },
        { id: 'c', label: `${avgDepth + 4} m` },
      ],
      correctOptionId: 'b',
      hintLevel1: `Some as duas profundidades (${depthA} + ${depthB}) e divida por 2.`,
      hintLevel2: `(${depthA} + ${depthB}) ÷ 2 = ${depthA + depthB} ÷ 2 = ${avgDepth} metros.`,
      successNote: 'A batimetria do canal foi mapeada no Atlas do Professor Samuel!',
    },
    {
      id: 'cg_3',
      stageTitle: 'Anel 3 · Vazão na Cheia Amazônica',
      folklorePrompt:
        'Durante a cheia, a vazão local registrada nos sensores da Boiúna sobe 20% em relação à média.',
      dataCard: [
        { label: 'Vazão média', value: `${flowBase} mil m³/s` },
        { label: 'Aumento na cheia', value: `+${flowIncreasePct}%` },
      ],
      question: 'Qual será a vazão total durante o pico da cheia?',
      options: [
        { id: 'a', label: `${flowBase + 20} mil m³/s` },
        { id: 'b', label: `${flowFlood + 15} mil m³/s` },
        { id: 'c', label: `${flowFlood} mil m³/s` },
      ],
      correctOptionId: 'c',
      hintLevel1: `Calcule 10% de ${flowBase} (= ${flowBase / 10}) e dobre para obter 20%.`,
      hintLevel2: `20% de ${flowBase} é ${(flowBase * 20) / 100}. Somando com ${flowBase}, temos ${flowFlood} mil m³/s.`,
      successNote: 'Os três anéis da Cobra Grande ressoam! O Selo Ecológico é seu!',
    },
  ];
}

export function generateCurupiraRoutes(
  profile: AgeProfile,
  level: 1 | 2 | 3,
): {
  prompt: string;
  goalLabel: string;
  routes: RouteOption[];
  bestRouteId: string;
  hintLevel1: string;
  hintLevel2: string;
} {
  if (profile === 'mirim_5_8') {
    const routes: RouteOption[] = [
      {
        id: 'rota_igapo',
        name: 'Canal das Vitórias-Régias',
        distanceKm: 12,
        speedKmH: 4,
        fuelPerKm: 1,
        timeHours: 3,
        fuelCost: 12,
        note: 'Água calma, sem desvio pela floresta.',
      },
      {
        id: 'rota_boto',
        name: 'Furo do Boto-Cor-de-Rosa',
        distanceKm: 8,
        speedKmH: 4,
        fuelPerKm: 1,
        timeHours: 2,
        fuelCost: 8,
        note: 'Caminho mais curto guiado pelos botos!',
      },
      {
        id: 'rota_raiz',
        name: 'Curva das Samaúmas',
        distanceKm: 16,
        speedKmH: 4,
        fuelPerKm: 1,
        timeHours: 4,
        fuelCost: 16,
        note: 'Volta longa contornando as ilhas.',
      },
    ];
    return {
      prompt:
        'Em Novo Airão, o arquipélago de Anavilhanas tem centenas de ilhas! Escolha a rota que gasta MENOS combustível e chega mais rápido ao Altar do Curupira.',
      goalLabel: 'Menor distância e menor gasto de combustível',
      routes,
      bestRouteId: 'rota_boto',
      hintLevel1: 'Compare o número de quilômetros e o gasto de combustível de cada canal.',
      hintLevel2: 'O Furo do Boto tem apenas 8 km e gasta só 8 unidades de combustível — o menor de todos!',
    };
  }

  const fastDist = level === 1 ? 18 : 24;
  const slowDist = level === 1 ? 15 : 20;
  const routes: RouteOption[] = [
    {
      id: 'rota_a',
      name: 'Canal do Igapó Raso',
      distanceKm: slowDist,
      speedKmH: 5,
      fuelPerKm: 2,
      timeHours: slowDist / 5,
      fuelCost: slowDist * 2,
      note: 'Curto, mas com raízes que deixam o barco mais lento (5 km/h).',
    },
    {
      id: 'rota_b',
      name: 'Canal Central de Anavilhanas',
      distanceKm: fastDist,
      speedKmH: 12,
      fuelPerKm: 1,
      timeHours: fastDist / 12,
      fuelCost: fastDist * 1,
      note: 'Correnteza favorável (12 km/h) e baixo consumo (1 L/km)!',
    },
    {
      id: 'rota_c',
      name: 'Braço do Rio Negro Norte',
      distanceKm: 30,
      speedKmH: 10,
      fuelPerKm: 1,
      timeHours: 3,
      fuelCost: 30,
      note: 'Largo e seguro, mas exige 3 horas de viagem.',
    },
  ];
  return {
    prompt:
      'Compare distância, velocidade da embarcação e consumo por km nos canais de Anavilhanas. Qual rota chega em MENOS TEMPO e economiza mais combustível?',
    goalLabel: 'Calcule Tempo = Distância ÷ Velocidade e Combustível = Distância × Consumo',
    routes,
    bestRouteId: 'rota_b',
    hintLevel1:
      'Divida a distância pela velocidade em cada rota para descobrir quantas horas leva cada viagem.',
    hintLevel2: `No Canal Central: ${fastDist} ÷ 12 = ${fastDist / 12} h e consome ${fastDist} L — mais rápido e econômico que os outros!`,
  };
}

export function invertDirection(dir: 'N' | 'S' | 'L' | 'O'): 'N' | 'S' | 'L' | 'O' {
  if (dir === 'N') return 'S';
  if (dir === 'S') return 'N';
  if (dir === 'L') return 'O';
  return 'L';
}

export function generateCurupiraFootprints(
  profile: AgeProfile,
  level: 1 | 2 | 3,
): CurupiraStepChallenge {
  const len = profile === 'mirim_5_8' ? 3 : profile === 'cartografo_9_11' ? (level === 3 ? 4 : 3) : 4;
  const presets: Array<Array<'N' | 'S' | 'L' | 'O'>> = [
    ['N', 'L', 'S', 'O'],
    ['S', 'O', 'N', 'L'],
    ['L', 'N', 'O', 'S'],
  ];
  const base = presets[(level - 1) % presets.length].slice(0, len);
  const correctReal = base.map(invertDirection);

  return {
    prompt:
      'Os pés do Curupira apontam para trás! Se a pegada na lama aponta para o NORTE (↑), o guardião realmente caminhou para o SUL (↓). Descubra o caminho VERDADEIRO invertendo cada pegada:',
    footprintSequence: base,
    correctRealSequence: correctReal,
    hintLevel1:
      'Lembre-se dos pares opostos da bússola: Norte (↑) ↔ Sul (↓) e Leste (→) ↔ Oeste (←).',
    hintLevel2: `A sequência verdadeira invertida é: ${correctReal.join(' → ')}.`,
  };
}

export function generateIaraCrystals(
  profile: AgeProfile,
  level: 1 | 2 | 3,
): IaraCrystalTarget[] {
  if (profile === 'mirim_5_8') {
    return [
      {
        id: 'cristal_negro',
        name: 'Cristal do Rio Negro',
        riverTheme: 'Manaus · Águas Escuras',
        maxLevel: 8,
        targetLevel: 4,
        clueLabel: 'Metade de 8 níveis',
        frequencyHz: 261.63,
        hint: 'Divida 8 em duas partes iguais: metade de 8 é 4.',
      },
      {
        id: 'cristal_solimoes',
        name: 'Cristal do Solimões',
        riverTheme: 'Careiro · Encontro das Águas',
        maxLevel: 8,
        targetLevel: level === 1 ? 6 : 7,
        clueLabel: level === 1 ? '4 + 2 níveis' : '4 + 3 níveis',
        frequencyHz: 329.63,
        hint: level === 1 ? 'Some 4 com 2 para chegar em 6.' : 'Some 4 com 3 para chegar em 7.',
      },
      {
        id: 'cristal_amazonas',
        name: 'Cristal do Amazonas',
        riverTheme: 'Parintins · Cachoeira da Iara',
        maxLevel: 8,
        targetLevel: 2,
        clueLabel: '8 − 6 níveis',
        frequencyHz: 392.0,
        hint: 'Tire 6 de 8: restam 2 níveis.',
      },
    ];
  }

  if (profile === 'cartografo_9_11') {
    return [
      {
        id: 'cristal_negro',
        name: 'Cristal do Rio Negro',
        riverTheme: 'Manaus · Águas Escuras',
        maxLevel: 8,
        targetLevel: 4,
        clueLabel: 'Fração 1/2 da coluna (de 8)',
        frequencyHz: 261.63,
        hint: '1/2 (metade) de 8 é 4.',
      },
      {
        id: 'cristal_solimoes',
        name: 'Cristal do Solimões',
        riverTheme: 'Careiro · Encontro das Águas',
        maxLevel: 8,
        targetLevel: 6,
        clueLabel: 'Fração 3/4 da coluna (de 8)',
        frequencyHz: 329.63,
        hint: '1/4 de 8 é 2; então 3/4 são 3 × 2 = 6.',
      },
      {
        id: 'cristal_amazonas',
        name: 'Cristal do Amazonas',
        riverTheme: 'Parintins · Cachoeira da Iara',
        maxLevel: 8,
        targetLevel: level === 3 ? 2 : 3,
        clueLabel: level === 3 ? 'Fração 1/4 da coluna (de 8)' : '3/8 da coluna (de 8)',
        frequencyHz: 392.0,
        hint: level === 3 ? '1/4 de 8 é 8 ÷ 4 = 2.' : '3/8 de uma coluna de 8 níveis equivale diretamente a 3.',
      },
    ];
  }

  // Naturalista 12-14+
  return [
    {
      id: 'cristal_negro',
      name: 'Cristal do Rio Negro',
      riverTheme: 'Manaus · Razão 1:2',
      maxLevel: 12,
      targetLevel: 6,
      clueLabel: '50% da coluna de 12 unidades',
      frequencyHz: 261.63,
      hint: '50% de 12 = 6 unidades.',
    },
    {
      id: 'cristal_solimoes',
      name: 'Cristal do Solimões',
      riverTheme: 'Careiro · Razão 3:4',
      maxLevel: 12,
      targetLevel: 9,
      clueLabel: '75% (3/4) da coluna de 12 unidades',
      frequencyHz: 329.63,
      hint: '3/4 de 12 = (12 ÷ 4) × 3 = 9 unidades.',
    },
    {
      id: 'cristal_amazonas',
      name: 'Cristal do Amazonas',
      riverTheme: 'Parintins · Razão 1:3',
      maxLevel: 12,
      targetLevel: level === 1 ? 4 : 8,
      clueLabel:
        level === 1
          ? '1/3 da coluna de 12 unidades'
          : '2/3 da coluna de 12 unidades',
      frequencyHz: 392.0,
      hint:
        level === 1
          ? '12 ÷ 3 = 4 unidades.'
          : '1/3 de 12 é 4; portanto 2/3 são 8 unidades.',
    },
  ];
}

import type { GradeBand, StoryState } from '../types/game';
import { FAROIS_DA_ROTA, faroisAcesos, pick, shuffledOptions } from './storyLogic';

/**
 * The final lock: the clasp on the last page of the Atlas, opened in Manaus
 * once the six lighthouses are lit. It takes three turns, and each one joins
 * what two lighthouses taught, in route order, into a single calculation.
 *
 * 6th-7th combines percentage, fraction and proportion. 8th-9th writes an
 * equation, a system and an inequality.
 *
 * Every wrong answer raises the flood by one mark. At the last mark the lock
 * goes back to its first turn with new numbers; the lighthouses stay lit, so no
 * earlier calculation is asked again.
 */

export const LOCK_FLOOD_MARKS = 3;
export const LIGHTHOUSES_PER_TURN = 2;

export interface LockChallenge {
  id: 'load' | 'catch' | 'trip';
  titulo: string;
  prompt: string;
  equacao: string;
  answer: number;
  unit: string;
  options: number[];
  hint: string;
  explanation: string;
}

/** The lock needs all six lighthouses and opens only once per story. */
export function canOpenFinalLock(story: StoryState | undefined): boolean {
  return (
    story !== undefined &&
    faroisAcesos(story) === FAROIS_DA_ROTA.length &&
    !story.finalLockOpened &&
    !story.historiaCompleta
  );
}

export function isLockFlooded(mistakes: number): boolean {
  return mistakes >= LOCK_FLOOD_MARKS;
}

export function generateFinalLock(
  gradeBand: GradeBand,
  rng: () => number = Math.random,
): LockChallenge[] {
  return gradeBand === 'naturalista_12_14' ? algebraicLock(rng) : proportionalLock(rng);
}

function pickPair(rng: () => number, pairs: Array<[number, number]>): [number, number] {
  return pairs[Math.floor(rng() * pairs.length)];
}

const TURN_TITLES = {
  load: 'Volta 1 · Manaus e Encontro das Águas',
  catch: 'Volta 2 · Careiro e Novo Airão',
  trip: 'Volta 3 · Itacoatiara e Parintins',
} as const;

function proportionalLock(rng: () => number): LockChallenge[] {
  // 1) Percentage of the flood over the weight limit, then how many boxes fit.
  const boxKg = pick(rng, [10, 15, 20]);
  const dryBoxes = pick(rng, [12, 16, 20]);
  const floodPct = pick(rng, [25, 50]);
  const dryLimit = boxKg * dryBoxes;
  const extraKg = (dryLimit * floodPct) / 100;
  const floodLimit = dryLimit + extraKg;
  const boxes = floodLimit / boxKg;

  // 2) Fraction of the catch goes back to the river; the rest sells at a proportional price.
  const [smallNum, smallDen] = pickPair(rng, [[1, 4], [2, 5], [1, 3], [3, 8]]);
  const caught = smallDen * pick(rng, [3, 4, 5]);
  const released = (caught * smallNum) / smallDen;
  const sold = caught - released;
  const knownQty = pick(rng, [2, 3]);
  const unitPrice = pick(rng, [6, 7, 8, 9]);
  const knownPrice = knownQty * unitPrice;

  // 3) Fraction of the tank, then what is left shared in proportion.
  const [ratioG, ratioC] = pickPair(rng, [[3, 2], [2, 1], [3, 1]]);
  const parts = ratioG + ratioC;
  const perPart = pick(rng, [6, 12, 18]);
  const left = parts * perPart;
  const [usedNum, usedDen] = pickPair(rng, [[1, 4], [2, 5], [1, 3]]);
  const tank = (left * usedDen) / (usedDen - usedNum);
  const litersG = ratioG * perPart;
  const litersC = ratioC * perPart;

  return [
    {
      id: 'load',
      titulo: TURN_TITLES.load,
      prompt: `No rio baixo, o porão leva até ${dryLimit} kg. Com a cheia, o barco pode levar ${floodPct}% a mais. Quantas caixas de ${boxKg} kg cabem agora no limite?`,
      equacao: `(${dryLimit} + ${floodPct}% de ${dryLimit}) ÷ ${boxKg} = ?`,
      answer: boxes,
      unit: 'caixas',
      options: shuffledOptions(boxes, [dryBoxes, boxes - dryBoxes], rng),
      hint: `Ache ${floodPct}% de ${dryLimit} kg e some ao limite. Só depois divida pelo peso de uma caixa.`,
      explanation: `${floodPct}% de ${dryLimit} = ${extraKg} kg. O limite vai a ${floodLimit} kg, e ${floodLimit} ÷ ${boxKg} = ${boxes} caixas.`,
    },
    {
      id: 'catch',
      titulo: TURN_TITLES.catch,
      prompt: `Dos ${caught} tucunarés pescados, ${smallNum}/${smallDen} são menores que o mínimo e voltam ao rio. Na feira, ${knownQty} tucunarés valem R$ ${knownPrice}. Quanto rendem os que ficaram?`,
      equacao: `${knownQty} → R$ ${knownPrice} · os que ficaram → ?`,
      answer: sold * unitPrice,
      unit: 'reais',
      options: shuffledOptions(sold * unitPrice, [released * unitPrice, caught * unitPrice], rng),
      hint: `Primeiro conte quantos ficaram: tire ${smallNum}/${smallDen} de ${caught}. Depois ache o preço de um só.`,
      explanation: `${smallNum}/${smallDen} de ${caught} = ${released} voltam, e ${sold} ficam. Cada um vale ${knownPrice} ÷ ${knownQty} = R$ ${unitPrice}. ${sold} × ${unitPrice} = R$ ${sold * unitPrice}.`,
    },
    {
      id: 'trip',
      titulo: TURN_TITLES.trip,
      prompt: `O tanque tem ${tank} L, e a viagem gasta ${usedNum}/${usedDen}. O que sobra é repartido na proporção dos brincantes: ${ratioG * 20} do Garantido e ${ratioC * 20} do Caprichoso. Quantos litros vão para o Garantido?`,
      equacao: `sobra de ${tank} L · ${ratioG * 20} : ${ratioC * 20}`,
      answer: litersG,
      unit: 'L',
      options: shuffledOptions(litersG, [litersC, left / 2], rng),
      hint: `Ache quanto sobra no tanque. Depois simplifique ${ratioG * 20} : ${ratioC * 20} e divida a sobra em ${parts} partes iguais.`,
      explanation: `Gasta ${tank - left} L e sobram ${left} L. São ${parts} partes de ${perPart} L: Garantido ${ratioG} × ${perPart} = ${litersG} L, Caprichoso ${ratioC} × ${perPart} = ${litersC} L.`,
    },
  ];
}

function algebraicLock(rng: () => number): LockChallenge[] {
  // 1) The weight limit is a linear function of the days of flood.
  const days = pick(rng, [5, 6, 8]);
  const dailyKg = pick(rng, [10, 20]);
  const gearKg = pick(rng, [20, 40]);
  const boxKg = pick(rng, [20, 30]);
  const boxes = pick(rng, [12, 15, 18]);
  const cargoKg = boxes * boxKg;
  const todayKg = gearKg + cargoKg - dailyKg * days;

  // 2) Reverse of a release percentage, then a system of quantity and price.
  const [releasedPct, keptShare] = pickPair(rng, [[25, 3], [20, 4], [40, 3]]);
  const group = pick(rng, [4, 5, 6]);
  const kept = keptShare * group;
  const caught = (kept * 100) / (100 - releasedPct);
  const tucunares = pick(rng, [5, 7]);
  const jaraquis = kept - tucunares;
  const highPrice = pick(rng, [12, 14, 15]);
  const lowPrice = pick(rng, [8, 9, 10]);
  const revenue = tucunares * highPrice + jaraquis * lowPrice;

  // 3) Fuel left as a function of speed, with a share of it that must be enough.
  const [ratioG, ratioC] = pickPair(rng, [[5, 3], [3, 2], [5, 4]]);
  const parts = ratioG + ratioC;
  const perPart = pick(rng, [4, 5, 6]);
  const litersPerKmh = pick(rng, [5, 6]);
  const maxSpeed = pick(rng, [12, 14, 15, 18]);
  const minLeft = parts * perPart;
  const tank = minLeft + litersPerKmh * maxSpeed;
  const litersG = ratioG * perPart;
  /** What comes out when the Caprichoso's share is forgotten. */
  const forgottenShare = Math.floor((tank - litersG) / litersPerKmh);

  return [
    {
      id: 'load',
      titulo: TURN_TITLES.load,
      prompt: `O limite do barco hoje é ${todayKg} kg e sobe ${dailyKg} kg por dia com a cheia. Os instrumentos pesam ${gearKg} kg, e faltam embarcar ${boxes} caixas de ${boxKg} kg. Em quantos dias tudo cabe no limite?`,
      equacao: `limite: ${todayKg} kg, +${dailyKg} kg por dia`,
      answer: days,
      unit: 'dias',
      options: shuffledOptions(days, [days - gearKg / dailyKg, days + gearKg / dailyKg], rng),
      hint: `Depois de t dias o limite é ${todayKg} + ${dailyKg}t. Iguale ao peso das caixas mais os instrumentos.`,
      explanation: `${todayKg} + ${dailyKg}t = ${gearKg} + ${boxes} × ${boxKg} = ${gearKg + cargoKg}. Então ${dailyKg}t = ${dailyKg * days} e t = ${days} dias.`,
    },
    {
      id: 'catch',
      titulo: TURN_TITLES.catch,
      prompt: `De ${caught} peixes, ${releasedPct}% eram pequenos e voltaram ao rio. O resto rendeu R$ ${revenue}: cada tucunaré a R$ ${highPrice} e cada jaraqui a R$ ${lowPrice}. Quantos tucunarés foram vendidos?`,
      equacao: 'tucunarés = x · jaraquis = y',
      answer: tucunares,
      unit: 'peixes',
      options: shuffledOptions(tucunares, [jaraquis, tucunares + 1, tucunares - 1], rng),
      hint: `Ache quantos peixes ficaram: isso é x + y. A outra equação é ${highPrice}x + ${lowPrice}y = ${revenue}.`,
      explanation: `Ficaram ${kept}: x + y = ${kept}. Trocando y por ${kept} − x: ${highPrice}x + ${lowPrice}(${kept} − x) = ${revenue}, então ${highPrice === lowPrice + 1 ? '' : highPrice - lowPrice}x = ${revenue - lowPrice * kept} e x = ${tucunares}.`,
    },
    {
      id: 'trip',
      titulo: TURN_TITLES.trip,
      prompt: `O tanque tem ${tank} L, e a viagem a v km/h gasta ${litersPerKmh}v litros. A sobra é repartida entre Garantido e Caprichoso em ${ratioG} : ${ratioC}, e o Garantido precisa de ${litersG} L. Qual é a maior velocidade possível?`,
      equacao: `sobra = ${tank} − ${litersPerKmh}v`,
      answer: maxSpeed,
      unit: 'km/h',
      options: shuffledOptions(maxSpeed, [forgottenShare, maxSpeed - 3], rng),
      hint: `Se ${ratioG} partes são ${litersG} L, ache a sobra inteira, com ${parts} partes. Depois resolva ${tank} − ${litersPerKmh}v ≥ sobra.`,
      explanation: `Cada parte tem ${litersG} ÷ ${ratioG} = ${perPart} L, e a sobra precisa de ${parts} × ${perPart} = ${minLeft} L. ${tank} − ${litersPerKmh}v ≥ ${minLeft} dá v ≤ ${maxSpeed} km/h.`,
    },
  ];
}

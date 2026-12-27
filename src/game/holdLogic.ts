import { formatDecimalBR, formatMeters } from '../data/format';
import type { AgeProfile, StoryState } from '../types/game';
import { pick, shuffledOptions } from './storyLogic';

/**
 * Manaus hold challenge (grades 6-9): how many boxes embark when both space
 * and weight limit the load? Pure logic, no UI or storage.
 * Lengths are integer decimeters so grid and volume math stay exact.
 */

export interface BoxDimensions {
  length: number;
  width: number;
  height: number;
}

export interface HoldScenario {
  holdDm: BoxDimensions;
  boxDm: BoxDimensions;
  boxWeightKg: number;
  weightLimitKg: number;
}

export interface HoldChallenge extends HoldScenario {
  /** Whole boxes that fit along each dimension of the hold. */
  boxesPerAxis: BoxDimensions;
  volumeFit: number;
  weightCapacity: number;
  answer: number;
}

export type HoldStepId = 'space' | 'weight' | 'decision';

export interface HoldStep {
  id: HoldStepId;
  title: string;
  question: string;
  options: number[];
  answer: number;
  hint: string;
  explanation: string;
}

/** 2.0 x 1.2 x 0.5 m hold, 0.4 x 0.4 x 0.5 m boxes of 8 kg, 100 kg limit. */
export const CANONICAL_HOLD_SCENARIO: HoldScenario = {
  holdDm: { length: 20, width: 12, height: 5 },
  boxDm: { length: 4, width: 4, height: 5 },
  boxWeightKg: 8,
  weightLimitKg: 100,
};

export function volumeDm3(size: BoxDimensions): number {
  return size.length * size.width * size.height;
}

export function solveHold(scenario: HoldScenario): HoldChallenge {
  const { holdDm, boxDm, boxWeightKg, weightLimitKg } = scenario;
  const boxesPerAxis = {
    length: Math.floor(holdDm.length / boxDm.length),
    width: Math.floor(holdDm.width / boxDm.width),
    height: Math.floor(holdDm.height / boxDm.height),
  };
  const volumeFit = volumeDm3(boxesPerAxis);
  const weightCapacity = Math.floor(weightLimitKg / boxWeightKg);
  return {
    ...scenario,
    boxesPerAxis,
    volumeFit,
    weightCapacity,
    answer: Math.min(volumeFit, weightCapacity),
  };
}

/**
 * Random variant that keeps the lesson of the canonical case:
 * - the hold is an exact grid of boxes, so grid fit equals volume division;
 * - weight runs out at least 2 boxes before space does (never a tie);
 * - the weight division leaves a remainder, so "half a box" always comes up.
 */
export function generateHoldScenario(rng: () => number = Math.random): HoldScenario {
  const boxDm = {
    length: pick(rng, [3, 4, 5]),
    width: pick(rng, [3, 4, 5]),
    height: pick(rng, [4, 5]),
  };
  const holdDm = {
    length: boxDm.length * pick(rng, [4, 5]),
    width: boxDm.width * pick(rng, [2, 3]),
    height: boxDm.height * pick(rng, [1, 2]),
  };
  const boxWeightKg = pick(rng, [6, 7, 8, 9, 12]);
  const volumeFit = volumeDm3(holdDm) / volumeDm3(boxDm);

  // Never empty for the ranges above: the tests cover every combination.
  const weightLimits: number[] = [];
  for (let limit = 10; limit < volumeFit * boxWeightKg; limit += 10) {
    const capacity = Math.floor(limit / boxWeightKg);
    if (capacity >= volumeFit / 2 && capacity <= volumeFit - 2 && limit % boxWeightKg !== 0) {
      weightLimits.push(limit);
    }
  }
  return { holdDm, boxDm, boxWeightKg, weightLimitKg: pick(rng, weightLimits) };
}

export function formatDimensions(size: BoxDimensions): string {
  return [size.length, size.width, size.height].map((dm) => formatMeters(dm / 10)).join(' × ');
}

function formatVolume(size: BoxDimensions): string {
  return `${formatDecimalBR(volumeDm3(size) / 1000, 3)} m³`;
}

export function buildHoldSteps(
  challenge: HoldChallenge,
  rng: () => number = Math.random,
): HoldStep[] {
  const { holdDm, boxDm, boxesPerAxis, boxWeightKg, weightLimitKg } = challenge;
  const { volumeFit, weightCapacity, answer } = challenge;
  const leftoverKg = weightLimitKg - weightCapacity * boxWeightKg;
  const ratio = (axis: keyof BoxDimensions) =>
    `${formatDecimalBR(holdDm[axis] / 10)} ÷ ${formatDecimalBR(boxDm[axis] / 10)}`;

  return [
    {
      id: 'space',
      title: 'Passo 1 · O espaço',
      question: 'Olhando só para o espaço, quantas caixas cabem no porão?',
      options: shuffledOptions(
        volumeFit,
        [volumeFit - boxesPerAxis.length, boxesPerAxis.length + boxesPerAxis.width],
        rng,
      ),
      answer: volumeFit,
      hint: `Veja quantas caixas cabem em cada direção: ${ratio('length')} no comprimento, ${ratio('width')} na largura e ${ratio('height')} na altura. Depois multiplique as três quantidades.`,
      explanation: `${boxesPerAxis.length} × ${boxesPerAxis.width} × ${boxesPerAxis.height} = ${volumeFit} caixas. Pelo volume dá o mesmo: ${formatVolume(holdDm)} ÷ ${formatVolume(boxDm)} = ${volumeFit}.`,
    },
    {
      id: 'weight',
      title: 'Passo 2 · O peso',
      question: `Olhando só para o peso, quantas caixas inteiras o limite de ${weightLimitKg} kg permite?`,
      options: shuffledOptions(weightCapacity, [weightCapacity + 1, weightCapacity - 1], rng),
      answer: weightCapacity,
      hint: `Divida ${weightLimitKg} por ${boxWeightKg} e fique só com as caixas inteiras.`,
      explanation: `${weightCapacity} × ${boxWeightKg} kg = ${weightCapacity * boxWeightKg} kg e sobram ${leftoverKg} kg. Essa sobra não completa outra caixa de ${boxWeightKg} kg, e meia caixa não embarca.`,
    },
    {
      id: 'decision',
      title: 'Passo 3 · A decisão',
      question: `Pelo espaço cabem ${volumeFit} caixas. Pelo peso, ${weightCapacity}. Quantas você embarca?`,
      options: shuffledOptions(answer, [volumeFit, weightCapacity + 1], rng),
      answer,
      hint: 'O barco precisa respeitar os dois limites ao mesmo tempo. Qual deles acaba primeiro?',
      explanation: `São ${answer} caixas, e não ${volumeFit}. Ainda sobra espaço para ${volumeFit - answer}, mas o peso acaba primeiro: ${volumeFit} caixas pesariam ${volumeFit * boxWeightKg} kg, acima dos ${weightLimitKg} kg. Quando há dois limites, quem decide é o menor.`,
    },
  ];
}

/** Shows the consequence of a wrong choice with its own numbers, without the answer. */
export function explainWrongChoice(
  challenge: HoldChallenge,
  stepId: HoldStepId,
  value: number,
): string {
  if (stepId === 'space') {
    return `Com ${value} caixas a conta do espaço ainda não fecha. Confira o comprimento, a largura e a altura, uma direção de cada vez.`;
  }
  const { boxWeightKg, weightLimitKg, volumeFit } = challenge;
  const totalKg = value * boxWeightKg;
  if (totalKg <= weightLimitKg) {
    return `${value} × ${boxWeightKg} kg = ${totalKg} kg. Ainda dá para embarcar mais dentro dos ${weightLimitKg} kg.`;
  }
  const fitsSpace = stepId === 'decision' && value <= volumeFit ? 'No espaço cabe, mas ' : '';
  return `${fitsSpace}${value} × ${boxWeightKg} kg = ${totalKg} kg, ${totalKg - weightLimitKg} kg acima do limite de ${weightLimitKg} kg.`;
}

/**
 * The challenge comes before the first Manaus cargo clipboard, for the
 * target audience (grades 6-9; profiles 6th-7th and 8th-9th). Legacy
 * profiles from before that decision migrate on load and never reach here
 * unmigrated; saves that already lit the Manaus lighthouse skip it.
 */
export function shouldOpenHoldChallenge(ageProfile: AgeProfile, story?: StoryState): boolean {
  return ageProfile !== 'mirim_5_8' && !story?.manausHoldSolved && !story?.farolManausAceso;
}

/**
 * Adaptive bookkeeping: the challenge counts exactly once, when the final
 * decision is solved in the first (canonical) round. Practice rounds never
 * count, so replaying cannot farm the adaptive level.
 */
export function shouldRecordHoldAttempt(input: {
  isPractice: boolean;
  alreadyRecorded: boolean;
  isLastStep: boolean;
  correct: boolean;
}): boolean {
  return !input.isPractice && !input.alreadyRecorded && input.isLastStep && input.correct;
}

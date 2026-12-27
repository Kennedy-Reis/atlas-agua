import type { GradeBand, GradeBandInfo, PersistedExpeditionState } from '../types/game';

/**
 * Grade bands the player or teacher can pick. The ids predate the 6th-9th grade
 * decision and stay as they are because they are written in every save.
 */
export const GRADE_BANDS: readonly GradeBandInfo[] = [
  {
    id: 'cartografo_9_11',
    label: '6º e 7º ano',
    nickname: 'Cartógrafo do Rio',
    focus: 'Proporção, fração e porcentagem na feira, na rota e na festa',
  },
  {
    id: 'naturalista_12_14',
    label: '8º e 9º ano',
    nickname: 'Naturalista',
    focus: 'Equações, sistemas, funções e a melhor escolha entre limites',
  },
];

export const DEFAULT_GRADE_BAND: GradeBand = 'cartografo_9_11';

export function getGradeBandInfo(band: GradeBand): GradeBandInfo {
  return GRADE_BANDS.find((info) => info.id === band) ?? GRADE_BANDS[0];
}

/** Band from a saved game: the retired 5-8 mode and unknown values become the 6th-7th band. */
export function normalizeGradeBand(saved: unknown): GradeBand {
  return GRADE_BANDS.find((info) => info.id === saved)?.id ?? DEFAULT_GRADE_BAND;
}

/** Only the next challenges change: progress, coins and adaptive level all stay. */
export function changeGradeBand(
  expedition: PersistedExpeditionState,
  band: GradeBand,
): PersistedExpeditionState {
  if (expedition.ageProfile === band) return expedition;
  return {
    ...expedition,
    ageProfile: band,
    adaptive: { ...expedition.adaptive, profile: band },
  };
}

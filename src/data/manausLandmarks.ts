/**
 * Real places of Manaus standing in the world. Exploration only: visiting one
 * changes no objective and nothing is saved.
 */
export type LandmarkId =
  | 'porto_flutuante'
  | 'mercado_adolpho_lisboa'
  | 'teatro_amazonas'
  | 'feira_manaus_moderna'
  | 'igarape';

/** Axis-aligned rectangle in the local frame of its landmark. */
export interface LandmarkRect {
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
}

export interface LandmarkSpec {
  id: LandmarkId;
  name: string;
  /** The two lines painted on the sign. */
  signLines: [string, string];
  /** World position of the local origin. */
  pos: [number, number];
  /** Follows the three.js rotation.y convention; local +z is the front. */
  yaw: number;
  /** Center of the sign: local x and z, y above the ground at `pos`. */
  signOffset: [number, number, number];
  /** Where the player is offered the visit, in local coordinates. */
  interact: { x: number; z: number; range: number };
  /** Parts that stop the player on foot. */
  solids: LandmarkRect[];
  /** Decks over the water: walkable on foot, solid for the boat. */
  decks: LandmarkRect[];
  /** Moored boats: solid for the player's boat. */
  moorings: LandmarkRect[];
  /** One short idea, at most two sentences. */
  info: string;
}

export const MANAUS_LANDMARKS: readonly LandmarkSpec[] = [
  {
    id: 'porto_flutuante',
    name: 'Porto Flutuante',
    signLines: ['PORTO', 'FLUTUANTE'],
    // Off the southeast beach, local +z pointing away from the island.
    pos: [17.95, 20.97],
    yaw: 0.708,
    signOffset: [0, 3.55, -6.6],
    interact: { x: 0, z: -4, range: 6.5 },
    solids: [
      { x: -1.45, z: -6.6, halfX: 0.15, halfZ: 0.15 },
      { x: 1.45, z: -6.6, halfX: 0.15, halfZ: 0.15 },
      { x: -3.6, z: 0.6, halfX: 1.1, halfZ: 0.8 },
    ],
    decks: [
      { x: 0, z: -4.6, halfX: 1.1, halfZ: 3.5 },
      { x: 0, z: 0, halfX: 5.5, halfZ: 2 },
    ],
    moorings: [{ x: 1.5, z: 3.5, halfX: 4, halfZ: 1.3 }],
    info: 'O cais do Porto de Manaus flutua: ele sobe quando o Rio Negro enche e desce quando o rio seca. Entre a cheia e a seca, a água costuma variar cerca de 10 metros!',
  },
  {
    id: 'mercado_adolpho_lisboa',
    name: 'Mercado Adolpho Lisboa',
    signLines: ['MERCADO', 'ADOLPHO LISBOA'],
    pos: [13.5, -2.5],
    yaw: 0,
    signOffset: [0, 2.75, 2.62],
    interact: { x: 0, z: 3.9, range: 4.5 },
    solids: [{ x: 0, z: 0, halfX: 3.5, halfZ: 2.4 }],
    decks: [],
    moorings: [],
    info: 'O Mercado Adolpho Lisboa abriu em 1883, na beira do Rio Negro. Suas peças de ferro vieram da Europa de navio e foram montadas aqui.',
  },
  {
    id: 'teatro_amazonas',
    name: 'Teatro Amazonas',
    signLines: ['TEATRO', 'AMAZONAS'],
    pos: [-9, -11],
    yaw: 0,
    signOffset: [0, 3.3, 2.76],
    interact: { x: 1.2, z: 4.6, range: 5 },
    solids: [{ x: 0, z: 0.1, halfX: 3.5, halfZ: 2.7 }],
    decks: [],
    moorings: [],
    info: 'O Teatro Amazonas abriu em 1896, no tempo da borracha. Sua cúpula tem cerca de 36 mil peças de cerâmica, com as cores da bandeira do Brasil!',
  },
  {
    id: 'feira_manaus_moderna',
    name: 'Feira da Manaus Moderna',
    signLines: ['FEIRA DA', 'MANAUS MODERNA'],
    pos: [-14.3, 0],
    yaw: 0,
    signOffset: [0, 3.3, 3],
    interact: { x: 0, z: 0, range: 4.5 },
    solids: [
      { x: -1.75, z: -1.9, halfX: 1.25, halfZ: 0.55 },
      { x: 1.75, z: -1.9, halfX: 1.25, halfZ: 0.55 },
      { x: -1.75, z: 1.9, halfX: 1.25, halfZ: 0.55 },
      { x: 1.75, z: 1.9, halfX: 1.25, halfZ: 0.55 },
      { x: -2.2, z: 3, halfX: 0.12, halfZ: 0.12 },
      { x: 2.2, z: 3, halfX: 0.12, halfZ: 0.12 },
    ],
    decks: [],
    moorings: [],
    info: 'Banana, farinha, tucumã e peixe fresco chegam à feira de barco. Quem compara o preço por quilo compra melhor!',
  },
  {
    id: 'igarape',
    // Same creek as the existing fishing spot, so it keeps the same name.
    name: 'Igarapé das Samaúmas',
    signLines: ['IGARAPÉ', 'DAS SAMAÚMAS'],
    pos: [-7.5, -25.4],
    yaw: 0,
    signOffset: [2.2, 2.9, 2.9],
    interact: { x: 1.5, z: 3.8, range: 4.2 },
    solids: [
      { x: 2.9, z: -2.9, halfX: 1.4, halfZ: 1.1 },
      { x: -4.6, z: -3.1, halfX: 1.4, halfZ: 1.1 },
      { x: 1.2, z: 0, halfX: 1.4, halfZ: 0.35 },
      { x: 0.4, z: 2.9, halfX: 0.12, halfZ: 0.12 },
      { x: 4, z: 2.9, halfX: 0.12, halfZ: 0.12 },
    ],
    decks: [],
    moorings: [],
    info: 'Igarapé vem do tupi e quer dizer “caminho de canoa”. As palafitas ficam no alto para a água subir sem entrar em casa.',
  },
];

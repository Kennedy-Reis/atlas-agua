import { DEFAULT_GEAR } from '../game/economyLogic';
import { DEFAULT_STORY_STATE } from '../game/storyLogic';
import type {
  AgeProfileInfo,
  AtlasPage,
  BlockedTrailSpec,
  DialogueSpeaker,
  ExpeditionItem,
  FishingSpotSpec,
  ForageSpotSpec,
  ForestChestSpec,
  MarketStallSpec,
  MunicipalityId,
  MunicipalityMeta,
  PersistedExpeditionState,
} from '../types/game';

// Alvo definido pelo Japiim: ensino fundamental, 6º ao 9º ano.
// Os ids antigos ficam por compatibilidade de save; o modo 5 a 8 saiu da tela.
export const AGE_PROFILES: AgeProfileInfo[] = [
  {
    id: 'cartografo_9_11',
    label: 'Cartógrafo do Rio',
    ageRange: '6º e 7º ano',
    focus: 'Volume, área, aritmética, soma e divisão no mundo real',
  },
  {
    id: 'naturalista_12_14',
    label: 'Naturalista',
    ageRange: '8º e 9º ano',
    focus: 'Proporções, velocidade fluvial, área, volume e razões',
  },
];

export const MUNICIPALITIES: Record<MunicipalityId, MunicipalityMeta> = {
  manaus: {
    id: 'manaus',
    name: 'Manaus',
    regionSubtitle: 'Porto do Professor Samuel · Rio Negro',
    riverName: 'Rio Negro',
    guardianName: 'Uirapuru & Feira Flutuante',
    sealTitle: 'Selo I · Sabedoria de Manaus',
    pillarName: 'Economicamente Viável',
    distanceFromManausKm: 0,
    islandCenter: [0, 0],
    islandRadius: 21,
    pierPosition: [0, 21],
    boatDockPosition: [0, 28.3],
    boatDockHeading: 0,
    accentHex: '#E5A93C',
  },
  careiro: {
    id: 'careiro',
    name: 'Careiro da Várzea',
    regionSubtitle: 'Encontro das Águas · Negro e Solimões',
    riverName: 'Encontro das Águas',
    guardianName: 'Cobra Grande (Boiúna)',
    sealTitle: 'Selo II · Guardiã das Águas',
    pillarName: 'Ecologicamente Adequado',
    distanceFromManausKm: 28,
    islandCenter: [-190, 135],
    islandRadius: 20,
    pierPosition: [-174, 123],
    boatDockPosition: [-168.2, 118.2],
    boatDockHeading: 2.26,
    accentHex: '#26C6B8',
  },
  novo_airao: {
    id: 'novo_airao',
    name: 'Novo Airão',
    regionSubtitle: 'Arquipélago de Anavilhanas · Floresta de Igapó',
    riverName: 'Baixo Rio Negro',
    guardianName: 'Curupira & Boto-Cor-de-Rosa',
    sealTitle: 'Selo III · Guardião da Floresta',
    pillarName: 'Socialmente Justo',
    distanceFromManausKm: 115,
    islandCenter: [-155, -185],
    islandRadius: 21,
    pierPosition: [-139, -171],
    boatDockPosition: [-133.7, -165.6],
    boatDockHeading: 0.78,
    accentHex: '#4FA85D',
  },
  parintins: {
    id: 'parintins',
    name: 'Parintins',
    regionSubtitle: 'Ilha Tupinambarana · Rio Amazonas · Festival dos Bois Garantido e Caprichoso',
    riverName: 'Rio Amazonas',
    guardianName: 'Iara & Coração da Amazônia',
    sealTitle: 'Selo IV · Harmonia das Águas',
    pillarName: 'Politicamente Equilibrado',
    distanceFromManausKm: 369,
    islandCenter: [200, 50],
    islandRadius: 23,
    pierPosition: [178, 46],
    boatDockPosition: [169.7, 47],
    boatDockHeading: -1.45,
    accentHex: '#D45B3E',
  },
};

/** Deck width shared by every pier, in world units. */
export const PIER_WIDTH = 4.2;

/** Pier decks: single source for both the visible model and the walkable area. */
export const WORLD_PIERS: Record<
  MunicipalityId,
  { center: [number, number]; yaw: number; length: number }
> = {
  manaus: { center: [0, 20.5], yaw: 0, length: 9 },
  careiro: { center: [-174, 123], yaw: -0.88, length: 8.5 },
  novo_airao: { center: [-139, -171], yaw: 0.78, length: 8.5 },
  parintins: { center: [178, 46], yaw: -1.45, length: 9 },
};

export const MUNICIPALITY_ORDER: MunicipalityId[] = [
  'manaus',
  'careiro',
  'novo_airao',
  'parintins',
];

/**
 * Centros das florestas (hinterland) de cada município, já deslocados junto
 * com os portos na expansão do mundo (2,5x a partir de Manaus).
 * Fonte única de coordenadas: engine, assets e Atlas leem daqui.
 * (MUNICIPALITY_BIOMES em survivalLogic guarda só dificuldade/multiplicadores;
 * o forestCenter de lá está defasado e não deve ser usado para posição.)
 */
export const WORLD_FOREST_CENTERS: Record<MunicipalityId, [number, number]> = {
  manaus: [2, -22],
  careiro: [-212, 155],
  novo_airao: [-179, -205],
  parintins: [226, 58],
};

/** Limites navegáveis do mundo expandido (unidades de mundo). */
export const WORLD_BOUNDS = { minX: -310, maxX: 330, minZ: -300, maxZ: 260 } as const;

export type RiverPoiKind = 'comunidade' | 'ilha' | 'pesca';

export interface RiverPoiSpec {
  id: string;
  name: string;
  kind: RiverPoiKind;
  pos: [number, number];
  /** Raio da ilhazinha decorativa (a colisão do barco parte dele). */
  radius: number;
}

/** Deck size shared by every small river dock, in world units. */
export const POI_DOCK_WIDTH = 2.0;
export const POI_DOCK_LENGTH = 5.2;

/** Dock of a river point, facing Manaus: used by the visible model and the collision. */
export function getPoiDock({ pos: [x, z], radius }: RiverPoiSpec): {
  x: number;
  z: number;
  yaw: number;
} {
  const yaw = Math.atan2(-x, -z);
  return { x: x + Math.sin(yaw) * (radius + 1.6), z: z + Math.cos(yaw) * (radius + 1.6), yaw };
}

/**
 * Pontos de interesse entre os portos: comunidades ribeirinhas, ilhas de
 * furo e pesqueiros ao longo das rotas Manaus<->Careiro/Novo Airão/Parintins.
 * Decorativos e descobríveis navegando (toast na primeira aproximação).
 */
export const WORLD_RIVER_POIS: RiverPoiSpec[] = [
  { id: 'poi_janauari', name: 'Comunidade do Janauari', kind: 'comunidade', pos: [-58, 74], radius: 10 },
  { id: 'poi_furo_paracuuba', name: 'Furo do Paracuúba', kind: 'ilha', pos: [-134, 78], radius: 8 },
  { id: 'poi_pesqueiro_encontro', name: 'Pesqueiro do Encontro das Águas', kind: 'pesca', pos: [-88, 44], radius: 6 },
  { id: 'poi_sao_jose_negro', name: 'Comunidade São José do Rio Negro', kind: 'comunidade', pos: [-46, -64], radius: 10 },
  { id: 'poi_furos_anavilhanas', name: 'Furos de Anavilhanas', kind: 'ilha', pos: [-100, -130], radius: 9 },
  { id: 'poi_pesqueiro_igapo', name: 'Pesqueiro do Igapó', kind: 'pesca', pos: [-72, -104], radius: 6 },
  { id: 'poi_itacoatiara', name: 'Itacoatiara', kind: 'comunidade', pos: [82, 80], radius: 11 },
  { id: 'poi_uatuma', name: 'Comunidade do Uatumã', kind: 'comunidade', pos: [132, 6], radius: 9 },
  { id: 'poi_pesqueiro_amazonas', name: 'Pesqueiro dos Pirarucus', kind: 'pesca', pos: [44, 64], radius: 6 },
  { id: 'poi_manaquiri', name: 'Comunidade do Manaquiri', kind: 'comunidade', pos: [-196, -28], radius: 9 },
];

export const EXPEDITION_ITEMS: ExpeditionItem[] = [
  {
    id: 'bussola_solar',
    name: 'Bússola Solar de Samuel',
    category: 'instrumento',
    weightKg: 6,
    cost: 15,
    essential: true,
    description: 'Indica rumo exato entre Manaus, Careiro, Novo Airão e Parintins.',
  },
  {
    id: 'sonda_fluvial',
    name: 'Sonda Hidrométrica',
    category: 'instrumento',
    weightKg: 12,
    cost: 20,
    essential: true,
    description: 'Mede temperatura, pH e velocidade no Encontro das Águas.',
  },
  {
    id: 'lanterna_igapo',
    name: 'Lanterna de Igapó',
    category: 'instrumento',
    weightKg: 8,
    cost: 15,
    essential: true,
    description: 'Revela marcas ocultas e pegadas na mata alagada de Anavilhanas.',
  },
  {
    id: 'galao_extra',
    name: 'Galão de Biocombustível',
    category: 'suprimento',
    weightKg: 14,
    cost: 15,
    essential: false,
    fuelBonus: 40,
    description: 'Amplia a autonomia do barco para cruzar os grandes rios.',
  },
  {
    id: 'cesta_farinha',
    name: 'Cesta de Castanha e Farinha',
    category: 'suprimento',
    weightKg: 10,
    cost: 10,
    essential: false,
    description: 'Provisões da bioeconomia local para compartilhar com ribeirinhos.',
  },
  {
    id: 'maraca_festiva',
    name: 'Maracá de Parintins',
    category: 'cultura',
    weightKg: 5,
    cost: 10,
    essential: false,
    description: 'Instrumento artesanal que ressoa com os cantos da Ilha Tupinambarana.',
  },
  {
    id: 'ancora_ferro',
    name: 'Âncora Pesada de Ferro',
    category: 'suprimento',
    weightKg: 28,
    cost: 25,
    essential: false,
    description: 'Pesada demais para um barco regional leve — cuidado com a carga!',
  },
];

export const DIALOGUES: Record<string, DialogueSpeaker> = {
  dona_raimunda: {
    id: 'dona_raimunda',
    name: 'Dona Raimunda',
    role: 'Feirante do porto · Manaus',
    municipality: 'manaus',
    greeting: [
      'Denis! Seu avô Samuel me pediu para te entregar isto: o Atlas das Águas, o caderno onde ele anotava cada porto, cada medida do rio e cada combinado de pesca.',
      'Os faróis do rio estão apagando, meu neto. A grande cheia vem em sete dias, e sem farol aceso as comunidades entram na cheia sem régua, sem estoque e sem rota segura.',
      'O Coração da Amazônia não é tesouro escondido: é o acordo entre rio e gente. Acende os faróis, porto a porto, e volta contando o que cada um te ensinou. Começa carregando o barco, sem passar do limite!',
    ],
    afterSealLines: [
      'O Farol de Manaus está aceso e o barco, leve e equilibrado. Que orgulho!',
      'Agora navega até o Encontro das Águas, onde o Negro e o Solimões correm lado a lado. A Cobra Grande só deixa passar quem mede o rio antes de atravessar.',
    ],
    actionLabel: 'Carregar o barco na prancheta',
    actionType: 'boat_prep',
    grantsPageId: 'page_samuel_pilares',
  },
  seu_raimundo: {
    id: 'seu_raimundo',
    name: 'Seu Raimundo Barqueiro',
    role: 'Prático do Encontro das Águas · Careiro da Várzea',
    municipality: 'careiro',
    greeting: [
      'Chegou, Denis! Viu os dois rios correndo juntos sem se misturar? O Negro é escuro e devagar. O Solimões é barrento e apressado.',
      'O farol daqui apagou porque ninguém mais mede o rio. A Cobra Grande guarda a régua: quem mede, compara e anota, acende o farol.',
      'Sobe até o santuário e mede com calma. Errar não tem vergonha: a gente olha de novo e aprende.',
    ],
    afterSealLines: [
      'Olha o Farol do Encontro aceso! Você leu o rio como seu avô lia.',
      'O próximo farol é o da feira de Careiro da Várzea, onde preço justo é o combinado. Descansa, pesca um pouco e segue quando quiser.',
    ],
    actionLabel: 'Medir o rio com a Cobra Grande',
    actionType: 'guardian_puzzle',
    grantsPageId: 'page_encontro_aguas',
  },
  mestre_joaquim: {
    id: 'mestre_joaquim',
    name: 'Mestre Joaquim',
    role: 'Construtor Naval · Novo Airão (Anavilhanas)',
    municipality: 'novo_airao',
    greeting: [
      'Bem-vindo a Novo Airão, Denis! Viu os botos-cor-de-rosa escoltando sua embarcação entre as vitórias-régias de Anavilhanas?',
      'Aqui a floresta vive metade do ano dentro d\'água — é o igapó. Quem tenta cortar caminho desrespeitando a mata se perde nas trilhas do Curupira, o guardião de cabelos de fogo e pés voltados para trás.',
      'Seu avô anotou que o Curupira respeita quem mede o caminho com cuidado e protege quem vive da floresta. Siga pela passarela até o Altar do Curupira!',
    ],
    afterSealLines: [
      'O Curupira abriu a névoa de Anavilhanas! Você provou que logística, respeito à floresta e justiça social caminham juntos.',
      'Agora desça o grande rio rumo ao leste, até a Ilha Tupinambarana em Parintins, terra do Festival Folclórico dos bois Garantido e Caprichoso, onde a Iara guarda o Coração da Amazônia!',
    ],
    actionLabel: 'Enfrentar a Trilha do Curupira',
    actionType: 'guardian_puzzle',
    grantsPageId: 'page_boto_anavilhanas',
  },
  cantadora_iracema: {
    id: 'cantadora_iracema',
    name: 'Cantadora Iracema',
    role: 'Guardiã das Lendas · Parintins (Ilha Tupinambarana)',
    municipality: 'parintins',
    greeting: [
      'A Ilha Tupinambarana te recebe em festa, Denis! Aqui em Parintins, no Rio Amazonas, o boi Garantido, de vermelho e branco, disputa com o boi Caprichoso, de azul e preto, no maior festival folclórico da Amazônia!',
      'Nas águas do Rio Amazonas, em frente à ilha, canta a Iara, a Mãe d\'Água da lenda. Ela só desperta o Coração da Amazônia quando os quatro pilares do seu avô vibram em perfeita proporção.',
      'Aproxime-se do Altar da Iara para afinar os cristais d\'água e revelar o segredo final do Atlas!',
    ],
    afterSealLines: [
      'A Samaúma do Coração da Amazônia floresceu sobre toda a bacia! O legado do Professor Samuel vive em cada rio e em cada comunidade que você conectou.',
      'Continue navegando livremente entre Manaus, Careiro da Várzea, Novo Airão e Parintins para completar todas as 12 páginas do Atlas!',
    ],
    actionLabel: 'Afinar o Santuário da Iara',
    actionType: 'guardian_puzzle',
    grantsPageId: 'page_parintins_festa',
  },
};

export const ATLAS_PAGES: AtlasPage[] = [
  {
    id: 'page_samuel_pilares',
    number: 1,
    title: 'Os Quatro Pilares de Samuel Benchimol',
    category: 'Saberes da Amazônia',
    municipality: 'manaus',
    summary: 'O equilíbrio que sustenta a floresta em pé e seu povo próspero.',
    legendText:
      'Na mesa do ateliê em Manaus, o Professor Samuel deixou uma bússola desenhada com quatro pontas douradas. Ela lembra que a Amazônia não é um museu vazio: é casa viva de milhões de pessoas.',
    samuelNote:
      'Frase de homenagem do jogo, inspirada nas ideias de Samuel Benchimol (não é citação literal): cuidar da Amazônia pede projetos economicamente viáveis, ecologicamente adequados, socialmente justos e politicamente equilibrados.',
    mathInsight: 'Equilíbrio de sistemas: somas de recursos, limites de carga e orçamento sustentável.',
    pillarTag: 'Homenagem inspirada em Samuel Benchimol',
  },
  {
    id: 'page_uirapuru',
    number: 2,
    title: 'O Canto do Uirapuru',
    category: 'Folclore & Guardiões',
    municipality: 'manaus',
    summary: 'O pequeno pássaro da mata cujo canto silencia toda a floresta.',
    legendText:
      'Diz a lenda amazônica que, quando o uirapuru canta, até o vento e as folhas param para ouvir sua melodia rara. Os ribeirinhos acreditam que escutá-lo ao zarpar traz sorte e clareza de pensamento.',
    samuelNote:
      'Anotação de campo #14: O canto do uirapuru tem intervalos musicais precisos que lembram escalas matemáticas naturais.',
    mathInsight: 'Intervalos e ritmo: padrões repetitivos ajudam a prever fenômenos da natureza.',
  },
  {
    id: 'page_bioeconomia_manaus',
    number: 3,
    title: 'Porto de Manaus e a Bioeconomia',
    category: 'Saberes da Amazônia',
    municipality: 'manaus',
    summary: 'Castanha, açaí, barcos regionais e tecnologia a serviço da floresta.',
    legendText:
      'Do porto flutuante de Manaus partem embarcações que ligam dezenas de municípios do Amazonas. Cada quilo de carga bem planejado economiza combustível e leva alimento, ciência e trabalho às comunidades.',
    samuelNote:
      'Anotação de campo #21: Pesando cada caixa antes da partida, a embarcação navega mais rápido e segura nas cheias e vazantes.',
    mathInsight: 'Capacidade de carga (kg) e orçamento: otimização com restrições.',
    pillarTag: 'Pilar I · Economicamente Viável',
  },
  {
    id: 'page_encontro_aguas',
    number: 4,
    title: 'O Encontro das Águas',
    category: 'Saberes da Amazônia',
    municipality: 'careiro',
    summary: 'Onde o Rio Negro (escuro) e o Solimões (barrento) correm lado a lado.',
    legendText:
      'Diante de Manaus e Careiro da Várzea acontece um dos espetáculos mais famosos do planeta: o Rio Negro, escuro e ácido (~28 °C, 2 km/h), encontra o Rio Solimões, barrento e denso (~22 °C, 6 km/h), caminhando juntos por mais de 6 km sem se misturar.',
    samuelNote:
      'Anotação de campo #37: Diferenças de temperatura, velocidade e densidade explicam por que os dois rios dançam lado a lado.',
    mathInsight: 'Comparação de grandezas: diferença de temperatura (°C), velocidade (km/h) e proporções.',
    pillarTag: 'Pilar II · Ecologicamente Adequado',
  },
  {
    id: 'page_cobra_grande',
    number: 5,
    title: 'A Cobra Grande (Boiúna)',
    category: 'Folclore & Guardiões',
    municipality: 'careiro',
    summary: 'A serpente colossal guardiã dos canais e das curvas dos rios.',
    legendText:
      'Nas narrativas amazônicas, a Boiúna é a grande cobra d\'água cujos olhos brilham como tochas na noite do rio. Dizem que seu corpo sinuoso esculpiu os furos, igarapés e curvas por onde os barcos navegam.',
    samuelNote:
      'Anotação de campo #42: A sinuosidade dos rios (meandros) segue padrões geométricos regulares observáveis do alto.',
    mathInsight: 'Sequências numéricas e medições de altura/comprimento.',
  },
  {
    id: 'page_varzea_careiro',
    number: 6,
    title: 'As Terras de Várzea do Careiro',
    category: 'Saberes da Amazônia',
    municipality: 'careiro',
    summary: 'O pulso das cheias e vazantes que fertiliza as margens do Solimões.',
    legendText:
      'Todos os anos, as águas barrentas ricas em nutrientes dos Andes sobem e descem, renovando o solo de Careiro da Várzea. As casas em palafita acompanham o ritmo do rio com engenhosidade.',
    samuelNote:
      'Anotação de campo #49: Medir a régua linimétrica do rio permite às famílias planejar o plantio e a colheita no tempo exato.',
    mathInsight: 'Leitura de escalas, variação de nível (metros) e ciclos sazonais.',
  },
  {
    id: 'page_boto_anavilhanas',
    number: 7,
    title: 'O Boto-Cor-de-Rosa de Novo Airão',
    category: 'Folclore & Guardiões',
    municipality: 'novo_airao',
    summary: 'O encantado das águas negras e símbolo vivo do Rio Negro.',
    legendText:
      'Em Novo Airão, o boto-cor-de-rosa nada graciosamente perto dos trapiches. O folclore conta que nas noites de festa ele se transforma em jovem elegante de chapéu branco, sempre ligado ao mistério dos rios.',
    samuelNote:
      'Anotação de campo #63: O boto navega usando ecolocalização sonora — calculando distâncias pelo tempo do eco sob as águas escuras.',
    mathInsight: 'Tempo, velocidade e distância percorrida nos canais fluviais.',
  },
  {
    id: 'page_curupira',
    number: 8,
    title: 'O Curupira e as Pegadas Invertidas',
    category: 'Folclore & Guardiões',
    municipality: 'novo_airao',
    summary: 'O protetor da floresta com cabelos de fogo e pés voltados para trás.',
    legendText:
      'O Curupira defende árvores e animais da destruição. Seus pés virados para trás enganam invasores que tentam rastreá-lo, mas quem conhece simetria e respeita a mata entende seu aviso.',
    samuelNote:
      'Anotação de campo #71: Inverter uma direção no plano cartesiano (Norte ↔ Sul, Leste ↔ Oeste) revela o caminho verdadeiro do guardião.',
    mathInsight: 'Simetria espacial, coordenadas e lógica inversa.',
    pillarTag: 'Pilar III · Socialmente Justo',
  },
  {
    id: 'page_vitoria_regia',
    number: 9,
    title: 'A Vitória-Régia e a Lenda de Naiá',
    category: 'Folclore & Guardiões',
    municipality: 'novo_airao',
    summary: 'A estrela das águas nascida do encontro com o reflexo da lua.',
    legendText:
      'Conta a lenda indígena que a jovem Naiá admirava tanto a lua (Jaci) que mergulhou no igapó ao ver seu reflexo na água. Tocada por seu encanto, Jaci transformou Naiá na vitória-régia, a rainha das águas.',
    samuelNote:
      'Anotação de campo #78: As nervuras sob a folha circular da vitória-régia distribuem o peso de maneira extraordinária — verdadeira engenharia geométrica.',
    mathInsight: 'Círculos, área e distribuição uniforme de peso na superfície.',
  },
  {
    id: 'page_parintins_festa',
    number: 10,
    title: 'Parintins e a Ilha Tupinambarana',
    category: 'Folclore & Guardiões',
    municipality: 'parintins',
    summary: 'Garantido (vermelho) e Caprichoso (azul) na maior celebração folclórica da floresta.',
    legendText:
      'Na Ilha Tupinambarana, em Parintins, às margens do Rio Amazonas, acontece o Festival Folclórico: o boi Garantido, de vermelho e branco, e o boi Caprichoso, de azul e preto, disputam em toadas, alegorias e histórias dos povos da floresta.',
    samuelNote:
      'Anotação de campo #88: Cultura e identidade fortalecem o cuidado com a Amazônia tanto quanto a ciência.',
    mathInsight: 'Simetria, ritmo musical e organização coletiva.',
  },
  {
    id: 'page_iara',
    number: 11,
    title: 'Iara, a Mãe d\'Água',
    category: 'Folclore & Guardiões',
    municipality: 'parintins',
    summary: 'A Mãe d\'Água da lenda, cuja canção harmoniza todos os rios.',
    legendText:
      'Na lenda amazônica, Iara, a Mãe d\'Água, entoa melodias nas águas dos rios e igarapés. No jogo, o altar dela fica em Parintins, na Ilha Tupinambarana; sua música nasce quando cada correnteza encontra sua proporção certa.',
    samuelNote:
      'Anotação de campo #95: As notas musicais harmônicas correspondem a frações simples de comprimento e volume d\'água.',
    mathInsight: 'Frações equivalentes, proporções e razões harmônicas.',
    pillarTag: 'Pilar IV · Politicamente Equilibrado',
  },
  {
    id: 'page_coracao_amazonia',
    number: 12,
    title: 'A Samaúma e o Coração da Amazônia',
    category: 'Saberes da Amazônia',
    municipality: 'parintins',
    summary: 'A árvore-mãe que conecta rios voadores, solo, povos e futuro.',
    legendText:
      'A samaúma — conhecida como a Rainha da Floresta — ergue sua copa acima de todas as árvores e bombeia rios invisíveis de vapor para o céu. Ela simboliza o Coração da Amazônia: tudo está conectado.',
    samuelNote:
      'Última página do Atlas (texto do jogo, em homenagem): compreender os padrões das águas, da floresta e das pessoas é a chave para proteger o Coração da Amazônia. O futuro agora navega com você, Denis.',
    mathInsight: 'Síntese de padrões, equilíbrio de sistemas e visão integrada.',
    pillarTag: 'O Coração da Amazônia',
  },
];

/** Talkable characters: single source for both the models and the prop exclusion. */
export const WORLD_NPCS: Array<{
  id: string;
  municipality: MunicipalityId;
  offset: [number, number];
  shirt: number;
  hat: number;
}> = [
  { id: 'dona_raimunda', municipality: 'manaus', offset: [5.5, 9.5], shirt: 0xd45b3e, hat: 0xe5a93c },
  { id: 'seu_raimundo', municipality: 'careiro', offset: [9, -5], shirt: 0x2b6cb0, hat: 0xd9a85b },
  { id: 'mestre_joaquim', municipality: 'novo_airao', offset: [8, 9], shirt: 0x3b7d4f, hat: 0xc28a4b },
  { id: 'cantadora_iracema', municipality: 'parintins', offset: [-10, -2], shirt: 0xc83e3b, hat: 0x2674c4 },
];

export const WORLD_COLLECTIBLE_PAGES: Array<{
  pageId: string;
  municipality: MunicipalityId;
  offset: [number, number];
}> = [
  { pageId: 'page_uirapuru', municipality: 'manaus', offset: [-10, -7] },
  { pageId: 'page_bioeconomia_manaus', municipality: 'manaus', offset: [11, 5] },
  { pageId: 'page_varzea_careiro', municipality: 'careiro', offset: [-9, -8] },
  { pageId: 'page_cobra_grande', municipality: 'careiro', offset: [10, 8] },
  { pageId: 'page_vitoria_regia', municipality: 'novo_airao', offset: [-11, 6] },
  { pageId: 'page_curupira', municipality: 'novo_airao', offset: [9, -9] },
  { pageId: 'page_iara', municipality: 'parintins', offset: [-8, -11] },
  { pageId: 'page_coracao_amazonia', municipality: 'parintins', offset: [12, 8] },
];

export const WORLD_TREASURE_CRATES: Array<{
  id: string;
  label: string;
  municipality: MunicipalityId;
  pos: [number, number];
  rewardCoins: number;
}> = [
  { id: 'crate_manaus_1', label: 'Caixa de Castanha-do-Brasil', municipality: 'manaus', pos: [14, -10], rewardCoins: 45 },
  { id: 'crate_rio_negro', label: 'Bóia de Suprimentos do Rio Negro', municipality: 'manaus', pos: [-28, -14], rewardCoins: 55 },
  { id: 'crate_careiro_1', label: 'Reserva de Bio-Óleo da Várzea', municipality: 'careiro', pos: [-178, 143], rewardCoins: 60 },
  { id: 'crate_encontro', label: 'Cápsula Hidrográfica do Solimões', municipality: 'careiro', pos: [-64, 58], rewardCoins: 65 },
  { id: 'crate_anavilhanas', label: 'Baú Artesanal de Novo Airão', municipality: 'novo_airao', pos: [-165, -167], rewardCoins: 75 },
  { id: 'crate_parintins', label: 'Relíquia Festiva de Parintins', municipality: 'parintins', pos: [186, 62], rewardCoins: 90 },
];

export const WORLD_FOREST_CHESTS: ForestChestSpec[] = [
  // Manaus (Fácil · Tutorial — Trilhas sinalizadas)
  {
    id: 'chest_manaus_clareira',
    municipality: 'manaus',
    label: 'Baú da Clareira das Samaúmas',
    pos: [-8, -28],
    rewardCoins: 65,
    rewardFood: 2,
    rewardAntidotes: 1,
  },
  {
    id: 'chest_manaus_igarape',
    municipality: 'manaus',
    label: 'Baú do Igarapé Tranquilo',
    pos: [12, -31],
    rewardCoins: 75,
    rewardFood: 1,
    rewardAntidotes: 1,
  },
  // Careiro da Várzea (Médio — Várzea alagada & Jacarés)
  {
    id: 'chest_careiro_varzea',
    municipality: 'careiro',
    label: 'Baú da Várzea Alagada',
    pos: [-217, 149],
    rewardCoins: 95,
    rewardFood: 2,
    rewardAntidotes: 1,
  },
  {
    id: 'chest_careiro_cipo',
    municipality: 'careiro',
    label: 'Baú das Raízes do Solimões',
    pos: [-220, 168],
    rewardCoins: 115,
    rewardFood: 2,
    rewardAntidotes: 2,
  },
  // Novo Airão (Difícil — Mata fechada, Neblina & Cobras)
  {
    id: 'chest_novo_neblina',
    municipality: 'novo_airao',
    label: 'Baú da Trilha da Neblina',
    pos: [-187, -199],
    rewardCoins: 130,
    rewardFood: 2,
    rewardAntidotes: 2,
  },
  {
    id: 'chest_novo_samauma',
    municipality: 'novo_airao',
    label: 'Baú da Grande Samaúma',
    pos: [-181, -221],
    rewardCoins: 155,
    rewardFood: 3,
    rewardAntidotes: 2,
  },
  // Parintins (Muito Difícil — Todos os perigos juntos)
  {
    id: 'chest_parintins_selva',
    municipality: 'parintins',
    label: 'Baú da Clareira Rubro-Azul',
    pos: [228, 44],
    rewardCoins: 175,
    rewardFood: 2,
    rewardAntidotes: 2,
  },
  {
    id: 'chest_parintins_tesouro',
    municipality: 'parintins',
    label: 'Tesouro Ancestral de Tupinambarana',
    pos: [241, 68],
    rewardCoins: 240,
    rewardFood: 3,
    rewardAntidotes: 3,
  },
];

export const WORLD_FISHING_SPOTS: FishingSpotSpec[] = [
  // Manaus (Rio Negro + Igarapé da mata)
  {
    id: 'fish_manaus_porto',
    municipality: 'manaus',
    label: 'Deck de Pesca do Rio Negro',
    waterType: 'rio',
    pos: [10.8, 12.2],
  },
  {
    id: 'fish_manaus_igarape',
    municipality: 'manaus',
    label: 'Igarapé das Samaúmas',
    waterType: 'igarape',
    pos: [6.8, -23.5],
  },
  // Careiro da Várzea (Rio Solimões + Igarapé da Várzea)
  {
    id: 'fish_careiro_porto',
    municipality: 'careiro',
    label: 'Margem de Pesca do Solimões',
    waterType: 'rio',
    pos: [-178.5, 126.5],
  },
  {
    id: 'fish_careiro_varzea',
    municipality: 'careiro',
    label: 'Lagoa dos Tambaquis',
    waterType: 'igarape',
    pos: [-208, 152],
  },
  // Novo Airão (Anavilhanas + Igarapé da Neblina)
  {
    id: 'fish_novo_porto',
    municipality: 'novo_airao',
    label: 'Canal de Pesca de Anavilhanas',
    waterType: 'rio',
    pos: [-142.5, -177.5],
  },
  {
    id: 'fish_novo_igarape',
    municipality: 'novo_airao',
    label: 'Igarapé dos Tucunarés',
    waterType: 'igarape',
    pos: [-175, -202],
  },
  // Parintins (Rio Amazonas + Igarapé Tupinambarana)
  {
    id: 'fish_parintins_porto',
    municipality: 'parintins',
    label: 'Enseada de Observação dos Pirarucus',
    waterType: 'rio',
    pos: [187.5, 59.5],
  },
  {
    id: 'fish_parintins_igarape',
    municipality: 'parintins',
    label: 'Poço Profundo de Tupinambarana',
    waterType: 'igarape',
    pos: [222, 54],
  },
];

export const WORLD_MARKET_STALLS: MarketStallSpec[] = [
  {
    id: 'market_manaus',
    municipality: 'manaus',
    vendorName: 'Seu Raimundo da Feira',
    stallTitle: 'Feira da Banana & Porto de Manaus',
    pos: [-6.8, 10.2],
  },
  {
    id: 'market_careiro',
    municipality: 'careiro',
    vendorName: 'Dona Marinalva da Várzea',
    stallTitle: 'Feira Flutuante de Careiro',
    pos: [-184.5, 128.5],
  },
  {
    id: 'market_novo_airao',
    municipality: 'novo_airao',
    vendorName: 'Mestre Bento de Anavilhanas',
    stallTitle: 'Mercado Ribeirinho de Novo Airão',
    pos: [-148.5, -178.5],
  },
  {
    id: 'market_parintins',
    municipality: 'parintins',
    vendorName: 'Tia Cleonice da Ilha',
    stallTitle: 'Feira Grande de Parintins',
    pos: [191.5, 43.5],
  },
];

export const WORLD_FORAGE_SPOTS: ForageSpotSpec[] = [
  {
    id: 'forage_manaus_acai',
    municipality: 'manaus',
    itemId: 'fruit_acai',
    label: 'Palmeira de Açaí',
    pos: [-5.5, -16.5],
  },
  {
    id: 'forage_manaus_cupuacu',
    municipality: 'manaus',
    itemId: 'fruit_cupuacu',
    label: 'Pé de Cupuaçu',
    pos: [10.5, -19.0],
  },
  {
    id: 'forage_careiro_acai',
    municipality: 'careiro',
    itemId: 'fruit_acai',
    label: 'Açaizeiro da Várzea',
    pos: [-202, 144],
  },
  {
    id: 'forage_careiro_castanha',
    municipality: 'careiro',
    itemId: 'fruit_castanha',
    label: 'Castanheira do Solimões',
    pos: [-224, 158],
  },
  {
    id: 'forage_novo_resina',
    municipality: 'novo_airao',
    itemId: 'forest_resina',
    label: 'Tronco de Breu-Branco',
    pos: [-171, -194],
  },
  {
    id: 'forage_novo_castanha',
    municipality: 'novo_airao',
    itemId: 'fruit_castanha',
    label: 'Ouriço de Castanha',
    pos: [-192, -209],
  },
  {
    id: 'forage_parintins_cupuacu',
    municipality: 'parintins',
    itemId: 'fruit_cupuacu',
    label: 'Cupuaçuzeiro da Ilha',
    pos: [215, 47],
  },
  {
    id: 'forage_parintins_ceramica',
    municipality: 'parintins',
    itemId: 'forest_ceramica',
    label: 'Sítio de Cerâmica Antiga (fotografar, não retirar)',
    pos: [237, 51],
  },
];

export const WORLD_BLOCKED_TRAILS: BlockedTrailSpec[] = [
  {
    id: 'trail_manaus_cipo',
    municipality: 'manaus',
    label: 'Cipós Fechados da Clareira Norte',
    pos: [-1.5, -31.5],
    rewardItemId: 'forest_orquidea',
    rewardCoins: 35,
  },
  {
    id: 'trail_careiro_cipo',
    municipality: 'careiro',
    label: 'Matagal Fechado da Várzea',
    pos: [-222, 163],
    rewardItemId: 'forest_orquidea',
    rewardCoins: 55,
  },
  {
    id: 'trail_novo_cipo',
    municipality: 'novo_airao',
    label: 'Barreira de Cipós de Anavilhanas',
    pos: [-187, -215],
    rewardItemId: 'forest_ceramica',
    rewardCoins: 75,
  },
  {
    id: 'trail_parintins_cipo',
    municipality: 'parintins',
    label: 'Trilha Secreta de Tupinambarana',
    pos: [235, 64],
    rewardItemId: 'forest_ceramica',
    rewardCoins: 95,
  },
];

export function createInitialExpeditionState(
  ageProfile: PersistedExpeditionState['ageProfile'] = 'cartografo_9_11',
): PersistedExpeditionState {
  return {
    ageProfile,
    adaptive: {
      profile: ageProfile,
      level: ageProfile === 'mirim_5_8' ? 1 : 2,
      streak: 0,
      mistakes: 0,
      hintsUsed: 0,
      solvedCount: 0,
    },
    coins: 90,
    respect: 0,
    maxCargoKg: 42,
    fuel: 100,
    maxFuel: 100,
    selectedItemIds: ['bussola_solar'],
    boatPrepared: false,
    missionPhase: 'fase1_porto',
    completedPhases: [],
    upgrades: {
      engineLevel: 1,
      hullLevel: 1,
      sonarLevel: 1,
    },
    timeOfDay: 'entardecer',
    seals: {
      manaus: false,
      careiro: false,
      novo_airao: false,
      parintins: false,
    },
    collectedPageIds: [],
    collectedCrateIds: [],
    openedChestIds: [],
    clearedTrailIds: [],
    collectedForageIds: [],
    foodCount: 2,
    antidoteCount: 2,
    baitCount: 2,
    inventory: {
      fruit_acai: 1,
    },
    gear: { ...DEFAULT_GEAR },
    visitedMunicipalities: ['manaus'],
    trackedMunicipality: 'manaus',
    heartAwakened: false,
    story: { ...DEFAULT_STORY_STATE },
  };
}

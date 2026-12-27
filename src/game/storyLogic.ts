import type { StoryState } from '../types/game';

/**
 * História da Fase A — O Atlas das Águas.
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
};

/** Faróis da rota completa (Fase A acende os dois primeiros). */
export const FAROIS_DA_ROTA = [
  { id: 'manaus', nome: 'Farol de Manaus', mundo: 'Manaus · carregar o barco' },
  { id: 'encontro', nome: 'Farol do Encontro das Águas', mundo: 'Encontro · medir o rio' },
  { id: 'careiro', nome: 'Farol de Careiro da Várzea', mundo: 'Careiro · feira justa' },
  { id: 'novo_airao', nome: 'Farol de Novo Airão', mundo: 'Novo Airão · tempo do peixe' },
  { id: 'itacoatiara', nome: 'Farol de Itacoatiara', mundo: 'Itacoatiara · rota e relógio' },
  { id: 'parintins', nome: 'Farol de Parintins', mundo: 'Parintins · repartir a festa' },
] as const;

export function faroisAcesosFaseA(story: StoryState): number {
  return (story.farolManausAceso ? 1 : 0) + (story.farolEncontroAceso ? 1 : 0);
}

/** A grande cheia vem em sete dias de jogo; cada farol aceso é um dia de rota. */
export function diasParaCheia(story: StoryState): number {
  return Math.max(1, 7 - faroisAcesosFaseA(story));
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
  return {
    titulo: 'Próximo farol: Careiro da Várzea',
    texto: 'A feira justa da Dona Raimunda espera. Explore, pesque e negocie no caminho.',
    proximoDestino: 'Careiro da Várzea',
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

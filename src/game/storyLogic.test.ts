import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_STORY_STATE,
  diasParaCheia,
  faroisAcesos,
  faroisAcesosFaseA,
  generateFeiraJustaDeals,
  generateIaraFishCases,
  getStoryObjective,
  buildUltimaPagina,
  direcaoDaPegada,
  escolhasCaminhoDoRio,
  generateFestaChallenges,
  generatePegadasSequence,
  generateRotaChallenges,
  nextFootprintIndex,
  resolveAcelinoCareiroChoice,
  resolveAcelinoChoice,
  resolveAcelinoParintinsChoice,
  restoreStoryState,
} from './storyLogic';
import { evaluateCatchLegality } from './economyLogic';

function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('história começa sem Atlas e objetivo é falar com Dona Raimunda', () => {
  const obj = getStoryObjective(DEFAULT_STORY_STATE);
  assert.match(obj.titulo, /Atlas/);
  assert.equal(faroisAcesosFaseA(DEFAULT_STORY_STATE), 0);
  assert.equal(diasParaCheia(DEFAULT_STORY_STATE), 7);
});

test('progressão de objetivos: carga, Encontro, depois Careiro', () => {
  const comAtlas = { ...DEFAULT_STORY_STATE, atlasReceived: true };
  assert.match(getStoryObjective(comAtlas).titulo, /Carregue/);
  const manaus = { ...comAtlas, farolManausAceso: true };
  assert.match(getStoryObjective(manaus).titulo, /Cobra Grande/);
  assert.equal(diasParaCheia(manaus), 6);
  const encontro = { ...manaus, farolEncontroAceso: true };
  assert.match(getStoryObjective(encontro).proximoDestino, /Careiro/);
  assert.equal(faroisAcesosFaseA(encontro), 2);
  assert.equal(diasParaCheia(encontro), 5);
});

test('atalho do Acelino: ganha 80, reboque cobra 100, saldo mostra a conta', () => {
  const out = resolveAcelinoChoice('atalho', 90);
  assert.equal(out.coinsBefore, 90);
  assert.equal(out.coinsAfter, 70);
  assert.match(out.licao, /90 \+ 80 − 100 = 70/);
  assert.ok(out.fuelDelta < 0);
});

test('atalho nunca deixa saldo negativo', () => {
  const out = resolveAcelinoChoice('atalho', 0);
  assert.equal(out.coinsAfter, 0);
});

test('caminho do rio: saldo intacto e respeito sobe', () => {
  const out = resolveAcelinoChoice('caminho_do_rio', 90);
  assert.equal(out.coinsAfter, 90);
  assert.equal(out.respectDelta, 50);
  assert.equal(out.fuelDelta, 0);
});

test('Fase B: objetivos Careiro, Novo Airão e depois Itacoatiara', () => {
  const encontro = {
    ...DEFAULT_STORY_STATE,
    atlasReceived: true,
    farolManausAceso: true,
    farolEncontroAceso: true,
  };
  assert.match(getStoryObjective(encontro).titulo, /feira justa de Careiro/);
  const careiro = { ...encontro, farolCareiroAceso: true };
  assert.match(getStoryObjective(careiro).titulo, /Iara/);
  assert.equal(faroisAcesos(careiro), 3);
  assert.equal(diasParaCheia(careiro), 4);
  const novo = { ...careiro, farolNovoAiraoAceso: true };
  assert.match(getStoryObjective(novo).proximoDestino, /Itacoatiara/);
  assert.equal(faroisAcesos(novo), 4);
  assert.equal(diasParaCheia(novo), 3);
});

test('Acelino em Careiro: atalho ganha 120 e devolução cobra 150', () => {
  const out = resolveAcelinoCareiroChoice('atalho', 200);
  assert.equal(out.coinsAfter, 170);
  assert.match(out.licao, /200 \+ 120 − 150 = 170/);
  assert.equal(resolveAcelinoCareiroChoice('atalho', 0).coinsAfter, 0);
  const rio = resolveAcelinoCareiroChoice('caminho_do_rio', 200);
  assert.equal(rio.coinsAfter, 200);
  assert.equal(rio.respectDelta, 60);
});

test('feira justa: multiplicação, troco e lucro são a conta real em qualquer idade', () => {
  for (const profile of ['mirim_5_8', 'cartografo_9_11', 'naturalista_12_14'] as const) {
    for (let seed = 1; seed <= 300; seed++) {
      const deals = generateFeiraJustaDeals(profile, seededRng(seed));
      assert.equal(deals.length, 3);
      assert.deepEqual(deals.map((d) => d.id), ['multiplicacao', 'troco', 'lucro']);
      for (const deal of deals) {
        assert.ok(deal.options.includes(deal.answer), `${profile}/${seed}/${deal.id}`);
        assert.equal(new Set(deal.options).size, deal.options.length);
        assert.ok(deal.answer > 0);
        assert.ok(deal.objetos >= 2);
      }
      // A explicação fecha com a resposta do negócio.
      assert.match(deals[0].explanation, new RegExp(`= R\\$ ${deals[0].answer}`));
      assert.match(deals[1].explanation, new RegExp(`= R\\$ ${deals[1].answer} de troco`));
      assert.match(deals[2].explanation, new RegExp(`= R\\$ ${deals[2].answer} de lucro`));
    }
  }
});

test('Iara: pequeno solta, grande em defeso solta, dentro da regra fica', () => {
  const cases = generateIaraFishCases(seededRng(7));
  assert.equal(cases.length, 3);
  assert.deepEqual(cases.map((c) => c.correctDecision), ['soltar', 'soltar', 'ficar']);
  for (const c of cases) {
    // A decisão da história bate com a regra de conservação do jogo.
    const legality = evaluateCatchLegality(c.fishId, { month: c.month, sizeCm: c.sizeCm });
    assert.equal(legality.mustRelease, c.correctDecision === 'soltar', c.id);
    assert.equal(c.mathAnswer, Math.abs(c.sizeCm - c.minSizeCm));
    assert.ok(c.mathOptions.includes(c.mathAnswer));
    if (c.correctDecision === 'soltar') assert.ok(c.releaseRewardCoins > 0);
  }
  // Tambaqui de 42 cm: faltam 13 cm para o mínimo de 55.
  assert.equal(cases[0].mathAnswer, 13);
});

test('Fase C: objetivos Itacoatiara, Parintins, volta e Rio Livre', () => {
  const novo = {
    ...DEFAULT_STORY_STATE, atlasReceived: true, farolManausAceso: true,
    farolEncontroAceso: true, farolCareiroAceso: true, farolNovoAiraoAceso: true,
  };
  assert.match(getStoryObjective(novo).titulo, /Curupira/);
  const ita = { ...novo, farolItacoatiaraAceso: true };
  assert.match(getStoryObjective(ita).titulo, /Parintins/);
  assert.equal(faroisAcesos(ita), 5);
  assert.equal(diasParaCheia(ita), 2);
  const par = { ...ita, farolParintinsAceso: true };
  assert.match(getStoryObjective(par).titulo, /Volte a Manaus/);
  assert.equal(faroisAcesos(par), 6);
  const fim = { ...par, historiaCompleta: true };
  assert.match(getStoryObjective(fim).titulo, /Rio Livre/);
});

test('rota do Curupira: tempo, fração do tanque e comparação fecham inteiros', () => {
  for (const profile of ['cartografo_9_11', 'naturalista_12_14'] as const) {
    for (let seed = 1; seed <= 300; seed++) {
      const [tempo, tanque, rota] = generateRotaChallenges(profile, seededRng(seed));
      for (const c of [tempo, tanque, rota]) {
        assert.ok(Number.isInteger(c.answer) && c.answer > 0, `${profile}/${seed}/${c.id}`);
        assert.ok(c.options.includes(c.answer));
        assert.equal(new Set(c.options).size, c.options.length);
      }
      // O furo, mais curto contra a correnteza, demora mais que o rio principal.
      assert.ok(rota.answer >= 1);
      assert.match(rota.explanation, /mais curto nem sempre é o mais rápido/);
    }
  }
});

test('pegadas invertidas: direção certa é o contrário da pegada', () => {
  assert.equal(direcaoDaPegada('esquerda'), 'direita');
  assert.equal(direcaoDaPegada('direita'), 'esquerda');
  const seq = generatePegadasSequence(seededRng(3));
  assert.equal(seq.length, 4);
  assert.ok(seq.every((d) => d === 'esquerda' || d === 'direita'));
});

test('a wrong turn repeats the same footprint; a right one moves on', () => {
  const footprints = ['esquerda', 'direita', 'esquerda'] as const;
  assert.equal(nextFootprintIndex([...footprints], 1, 'direita'), 1);
  assert.equal(nextFootprintIndex([...footprints], 1, 'esquerda'), 2);
  assert.equal(nextFootprintIndex([...footprints], 2, 'direita'), footprints.length);
});

test('a save made during the chase reopens its briefing', () => {
  const story = {
    ...DEFAULT_STORY_STATE,
    farolNovoAiraoAceso: true,
    pendingStep: 'chase_briefing' as const,
  };
  const saved = JSON.parse(JSON.stringify({ missionPhase: 'livre', story }));
  assert.equal(restoreStoryState(saved).pendingStep, 'chase_briefing');
});

test('festa de Parintins: divisão, área e proporcional com os dois bois', () => {
  for (const profile of ['cartografo_9_11', 'naturalista_12_14'] as const) {
    for (let seed = 1; seed <= 300; seed++) {
      const [divisao, area, proporcional] = generateFestaChallenges(profile, seededRng(seed));
      for (const c of [divisao, area, proporcional]) {
        assert.ok(Number.isInteger(c.answer) && c.answer > 0, `${profile}/${seed}/${c.id}`);
        assert.ok(c.options.includes(c.answer));
        assert.equal(new Set(c.options).size, c.options.length);
      }
      assert.match(proporcional.explanation, /Garantido/);
      assert.match(proporcional.explanation, /Caprichoso/);
      assert.match(area.explanation, /m²/);
    }
  }
});

test('Acelino em Parintins: atalho ganha 200 e devolução cobra 260', () => {
  const out = resolveAcelinoParintinsChoice('atalho', 300);
  assert.equal(out.coinsAfter, 240);
  assert.match(out.licao, /300 \+ 200 − 260 = 240/);
  assert.equal(resolveAcelinoParintinsChoice('atalho', 0).coinsAfter, 0);
  const rio = resolveAcelinoParintinsChoice('caminho_do_rio', 300);
  assert.equal(rio.coinsAfter, 300);
  assert.equal(rio.respectDelta, 80);
});

test('última página usa os feitos reais da partida', () => {
  const story = {
    ...DEFAULT_STORY_STATE,
    acelinoChoice: 'caminho_do_rio' as const,
    acelinoCareiroChoice: 'atalho' as const,
    acelinoParintinsChoice: 'caminho_do_rio' as const,
  };
  assert.equal(escolhasCaminhoDoRio(story), 2);
  const pagina = buildUltimaPagina({
    farois: 6, peixesSoltos: 2, escolhasCaminhoDoRio: 2, paginasDoAtlas: 9, respeito: 640,
  });
  assert.match(pagina[0], /6 de 6 faróis/);
  assert.match(pagina[1], /2 peixes/);
  assert.match(pagina[2], /2 vezes/);
  assert.match(pagina[4], /acordo entre rio e gente/);
});

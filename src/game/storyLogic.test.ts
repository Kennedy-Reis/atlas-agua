import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_STORY_STATE,
  diasParaCheia,
  faroisAcesosFaseA,
  getStoryObjective,
  resolveAcelinoChoice,
} from './storyLogic';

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

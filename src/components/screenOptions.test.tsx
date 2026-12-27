import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { FullscreenButtonView, InstallOptionView } from './ScreenOptions';

test('the fullscreen button names what it will do and disappears when it cannot act', () => {
  const render = (action: 'enter' | 'exit' | 'hidden') =>
    renderToStaticMarkup(<FullscreenButtonView action={action} className="" />);
  assert.match(render('enter'), /<button.*Tela cheia<\/button>/);
  assert.match(render('exit'), /<button.*Sair da tela cheia<\/button>/);
  assert.equal(render('hidden'), '');
});

test('installing is a button with the browser prompt and plain text on iOS', () => {
  const render = (offer: 'prompt' | 'ios_hint' | 'hidden') =>
    renderToStaticMarkup(<InstallOptionView offer={offer} className="" />);
  assert.match(render('prompt'), /<button.*Instalar o jogo<\/button>/);
  assert.match(render('ios_hint'), /Compartilhar → Adicionar à Tela de Início/);
  assert.doesNotMatch(render('ios_hint'), /<button/);
  assert.equal(render('hidden'), '');
});

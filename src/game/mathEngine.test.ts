import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialAdaptiveState,
  generateCobraGrandeQuestions,
  generateCurupiraFootprints,
  generateCurupiraRoutes,
  generateIaraCrystals,
  invertDirection,
  updateAdaptiveState,
} from '../data/mathEngine';
import { formatBRL, formatKg } from '../data/format';
import type { AdaptiveState, GradeBand } from '../types/game';

/** RNG determinístico (mulberry32) para testes reproduzíveis. */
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

const PROFILES: GradeBand[] = ['cartografo_9_11', 'naturalista_12_14'];

test('questões da Cobra Grande são geradas: 2000 gerações rendem >100 questões únicas e correta nas 3 posições', () => {
  const unique = new Set<string>();
  const positions = new Set<string>();
  for (const profile of PROFILES) {
    for (let level = 1; level <= 3; level++) {
      const rng = seededRng(1000 + level * 17 + profile.length);
      for (let i = 0; i < 250; i++) {
        const questions = generateCobraGrandeQuestions(profile, level as 1 | 2 | 3, rng);
        assert.equal(questions.length, 3);
        for (const q of questions) {
          unique.add(`${profile}|${q.id}|${q.dataCard.map((d) => d.value).join(',')}|${q.question}`);
          const idx = q.options.findIndex((o) => o.id === q.correctOptionId);
          assert.ok(idx >= 0, 'correta existe entre as opções');
          positions.add(String(idx));
          // Alternativas distintas e dica 2 sem entregar o resultado pronto.
          assert.equal(new Set(q.options.map((o) => o.label)).size, 3);
          const correctLabel = q.options[idx].label;
          assert.ok(
            !q.hintLevel2.includes(`= ${correctLabel}`),
            `dica 2 não entrega a resposta: ${q.hintLevel2}`,
          );
        }
      }
    }
  }
  assert.ok(unique.size > 100, `questões únicas: ${unique.size}`);
  assert.deepEqual([...positions].sort(), ['0', '1', '2'], 'correta aparece nas 3 posições');
});

test('Curupira routes: 6th-7th has one winner; 8th-9th needs the deadline and the fuel', () => {
  const bestPositions = new Set<number>();
  const bestNames = new Set<string>();
  for (const profile of PROFILES) {
    const rng = seededRng(42 + profile.length);
    for (let i = 0; i < 300; i++) {
      const challenge = generateCurupiraRoutes(profile, 2, rng);
      const bestIdx = challenge.routes.findIndex((r) => r.id === challenge.bestRouteId);
      assert.ok(bestIdx >= 0);
      bestPositions.add(bestIdx);
      bestNames.add(challenge.routes[bestIdx].name);
      const best = challenge.routes[bestIdx];
      const others = challenge.routes.filter((r) => r.id !== best.id);
      const limit = challenge.timeLimitHours;
      assert.equal(limit === null, profile === 'cartografo_9_11');
      if (limit === null) {
        for (const other of others) {
          assert.ok(best.timeHours < other.timeHours, 'melhor rota é a mais rápida');
          assert.ok(best.fuelCost < other.fuelCost, 'melhor rota gasta menos');
        }
      } else {
        assert.ok(best.timeHours <= limit, 'the best route arrives in time');
        for (const other of others.filter((r) => r.timeHours <= limit)) {
          assert.ok(best.fuelCost < other.fuelCost, 'nothing in time burns less');
        }
        assert.ok(others.some((r) => r.timeHours < best.timeHours), 'the fastest is not the best');
        assert.ok(others.some((r) => r.fuelCost < best.fuelCost), 'nor is the cheapest');
      }
      // Números coerentes: tempo e combustível batem com distância/velocidade/consumo.
      for (const r of challenge.routes) {
        assert.ok(Math.abs(r.timeHours - r.distanceKm / r.speedKmH) < 1e-9);
        assert.equal(r.fuelCost, r.distanceKm * r.fuelPerKm);
      }
    }
  }
  assert.deepEqual([...bestPositions].sort(), [0, 1, 2], 'melhor rota nas 3 posições');
  assert.ok(bestNames.size >= 2, 'melhor rota não tem sempre o mesmo nome');
});

test('pegadas do Curupira são geradas e a resposta é a inversão exata', () => {
  const sequences = new Set<string>();
  const rng = seededRng(7);
  for (let i = 0; i < 300; i++) {
    const challenge = generateCurupiraFootprints('cartografo_9_11', 3, rng);
    sequences.add(challenge.footprintSequence.join(''));
    assert.deepEqual(
      challenge.correctRealSequence,
      challenge.footprintSequence.map(invertDirection),
    );
    // Dica 2 não entrega a sequência inteira.
    assert.ok(!challenge.hintLevel2.includes(challenge.correctRealSequence.join(' → ')));
  }
  assert.ok(sequences.size > 50, `sequências únicas: ${sequences.size}`);
});

test('cristais da Iara: alvos gerados e coerentes com a pista', () => {
  const combos = new Set<string>();
  for (const profile of PROFILES) {
    const rng = seededRng(99 + profile.length);
    for (let i = 0; i < 600; i++) {
      const crystals = generateIaraCrystals(profile, ((i % 3) + 1) as 1 | 2 | 3, rng);
      combos.add(crystals.map((c) => `${c.targetLevel}/${c.maxLevel}`).join('|'));
      for (const c of crystals) {
        assert.ok(c.targetLevel >= 2 && c.targetLevel < c.maxLevel, 'alvo dentro da coluna');
        assert.ok(!c.riverTheme.includes('Cachoeira'), 'sem cachoeira inventada');
        // A pista precisa ser uma expressão que resulta no alvo.
        const clue = c.clueLabel;
        let expected: number | null = null;
        let m = clue.match(/^O (dobro|triplo) do nível, (mais|menos) (\d+), dá (\d+)$/);
        if (m) {
          expected =
            (Number(m[4]) + (m[2] === 'menos' ? 1 : -1) * Number(m[3])) / (m[1] === 'dobro' ? 2 : 3);
        }
        m = clue.match(/^O triplo do nível, menos (\d+), é igual ao nível mais (\d+)$/);
        if (m) expected = (Number(m[1]) + Number(m[2])) / 2;
        assert.equal(m !== null || expected !== null, profile === 'naturalista_12_14', clue);
        m = clue.match(/Fração (\d+)\/(\d+) da coluna \(de (\d+)\)/);
        if (m) expected = (Number(m[3]) / Number(m[2])) * Number(m[1]);
        m = clue.match(/^(\d+)% da coluna de (\d+)/);
        if (m) expected = (Number(m[2]) * Number(m[1])) / 100;
        assert.equal(expected, c.targetLevel, `pista "${clue}" deve dar ${c.targetLevel}`);
      }
    }
  }
  assert.ok(combos.size > 30, `combinações únicas: ${combos.size}`);
});

test('adaptativo: nasce no nível 2; sobe/desce zerando contadores; dica vale meio passo', () => {
  for (const profile of PROFILES) assert.equal(createInitialAdaptiveState(profile).level, 2);
  const beginner: AdaptiveState = { ...createInitialAdaptiveState('cartografo_9_11'), level: 1 };

  let state = beginner;
  // Um erro, depois acerto: erros zeram no acerto.
  state = updateAdaptiveState(state, false, false);
  assert.equal(state.mistakes, 1);
  state = updateAdaptiveState(state, true, false);
  assert.equal(state.mistakes, 0);
  assert.equal(state.streak, 1);
  // Segundo acerto sem dica: sobe e zera tudo.
  state = updateAdaptiveState(state, true, false);
  assert.equal(state.level, 2);
  assert.equal(state.streak, 0);
  assert.equal(state.mistakes, 0);

  // Acerto com dica conta meio passo: 4 com dica sobem um nível.
  let hinted = beginner;
  for (let i = 0; i < 3; i++) hinted = updateAdaptiveState(hinted, true, true);
  assert.equal(hinted.level, 1);
  assert.equal(hinted.streak, 1.5);
  hinted = updateAdaptiveState(hinted, true, true);
  assert.equal(hinted.level, 2);
  assert.equal(hinted.streak, 0);

  // Combinação: 1 sem dica + 2 com dica = 2 passos, sobe.
  let mixed = beginner;
  mixed = updateAdaptiveState(mixed, true, false);
  mixed = updateAdaptiveState(mixed, true, true);
  mixed = updateAdaptiveState(mixed, true, true);
  assert.equal(mixed.level, 2);

  // Dois erros seguidos descem e zeram: o erro seguinte NÃO derruba de novo.
  let falling: AdaptiveState = { ...createInitialAdaptiveState('cartografo_9_11'), level: 3 };
  falling = updateAdaptiveState(falling, false, false);
  assert.equal(falling.level, 3);
  falling = updateAdaptiveState(falling, false, false);
  assert.equal(falling.level, 2);
  assert.equal(falling.mistakes, 0);
  falling = updateAdaptiveState(falling, false, false);
  assert.equal(falling.level, 2, 'contador zerado: um erro isolado não desce');
  assert.equal(falling.mistakes, 1);
});

test('formatação pt-BR usa vírgula decimal', () => {
  assert.equal(formatBRL(12), 'R$ 12');
  assert.equal(formatBRL(12.5), 'R$ 12,50');
  assert.equal(formatKg(1.5), '1,5 kg');
  assert.equal(formatKg(42), '42 kg');
});

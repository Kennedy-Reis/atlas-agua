/**
 * Writes the golden vectors that keep the GDScript port of the maths engine
 * identical to src/data/mathEngine.ts.
 *
 *   npx tsx scripts/generateGodotGolden.ts          rewrites the file
 *   npx tsx scripts/generateGodotGolden.ts --check  fails when it is out of date
 *
 * Random draws are stored as 32-bit integers (the generator receives
 * draw / 2^32), because integers survive any JSON parser without rounding.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatDecimalBR } from '../src/data/format';
import {
  createInitialAdaptiveState,
  generateCobraGrandeQuestions,
  updateAdaptiveState,
} from '../src/data/mathEngine';
import type { GradeBand } from '../src/types/game';

const OUTPUT = fileURLToPath(new URL('../godot/tests/golden/math_vectors.json', import.meta.url));
const TWO_POW_32 = 4294967296;
const SEEDS_PER_LEVEL = 12;
const BANDS: GradeBand[] = ['cartografo_9_11', 'naturalista_12_14'];
const LEVELS = [1, 2, 3] as const;

/** mulberry32, returning the raw 32-bit integer. */
function seededDraws(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

function questionCase(name: string, band: GradeBand, level: 1 | 2 | 3, next: () => number) {
  const draws: number[] = [];
  const rng = () => {
    const draw = next();
    draws.push(draw);
    return draw / TWO_POW_32;
  };
  const questions = generateCobraGrandeQuestions(band, level, rng);
  return { name, band, level, draws, questions };
}

function questionCases() {
  const cases: ReturnType<typeof questionCase>[] = [];
  for (const band of BANDS) {
    for (const level of LEVELS) {
      const label = `${band}/level${level}`;
      for (let seed = 1; seed <= SEEDS_PER_LEVEL; seed++) {
        cases.push(questionCase(`${label}/seed${seed}`, band, level, seededDraws(seed * 7919 + level)));
      }
      // Both ends of [0, 1): every pick lands on the first or on the last item.
      cases.push(questionCase(`${label}/lowest`, band, level, () => 0));
      cases.push(questionCase(`${label}/highest`, band, level, () => TWO_POW_32 - 1));
    }
  }
  return cases;
}

function adaptiveCases() {
  return BANDS.map((band, i) => {
    const next = seededDraws(31 + i);
    let state = createInitialAdaptiveState(band);
    const initial = state;
    const steps = Array.from({ length: 60 }, () => {
      const correct = next() / TWO_POW_32 < 0.6;
      const usedHint = next() / TWO_POW_32 < 0.4;
      state = updateAdaptiveState(state, correct, usedHint);
      return { correct, usedHint, state };
    });
    return { band, initial, steps };
  });
}

function render(): string {
  const formats = [0, 1, 1.5, 2.25, 7, 10.5, 105, 112.5, 999.99, 1000, 1234.5, 1234567.891].map(
    (value) => ({ value, text: formatDecimalBR(value) }),
  );
  // One case per line keeps the diffs readable.
  const lines = (items: unknown[]) => items.map((item) => `    ${JSON.stringify(item)}`).join(',\n');
  return [
    '{',
    '  "source": "scripts/generateGodotGolden.ts",',
    `  "questions": [\n${lines(questionCases())}\n  ],`,
    `  "adaptive": [\n${lines(adaptiveCases())}\n  ],`,
    `  "formats": [\n${lines(formats)}\n  ]`,
    '}',
    '',
  ].join('\n');
}

const content = render();
if (process.argv.includes('--check')) {
  if (readFileSync(OUTPUT, 'utf8') !== content) {
    console.error('Golden vectors are out of date: run npx tsx scripts/generateGodotGolden.ts');
    process.exit(1);
  }
  console.log('Golden vectors are up to date.');
} else {
  mkdirSync(dirname(OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, content);
  console.log(`Wrote ${OUTPUT}`);
}

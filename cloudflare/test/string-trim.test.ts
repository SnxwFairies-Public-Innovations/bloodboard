import assert from 'node:assert/strict';
import test from 'node:test';

import { trimEdgeChar, trimTrailingChar } from '../src/string-trim.ts';

// The regexes these helpers replace. They are kept here only as the reference
// behaviour; production code no longer uses them.
const oldEdgeDashes = (s: string): string => s.replace(/^-+|-+$/g, '');
const oldTrailingSlashes = (s: string): string => s.replace(/\/+$/, '');

const EDGE_DASH_TABLE = [
  '',
  '-',
  '--',
  '---',
  'a',
  '-a',
  'a-',
  '-a-',
  'a-b',
  'a--b',
  '--a--b--',
  '-a--b-c-',
  'abc',
  '---abc',
  'abc---',
  '-----a-----b-----',
  'a' + '-'.repeat(50),
  '-'.repeat(50) + 'a',
  '-'.repeat(20) + 'a' + '-'.repeat(20),
  '--@x--',
  ' - ',
  '-\t-',
  'a-\n',
  '-\n',
  'a-\n-',
  '---\n---',
  '-\u2028',
  '--😀--',
];

const TRAILING_SLASH_TABLE = [
  '',
  '/',
  '//',
  '///',
  'a',
  '/a',
  'a/',
  '/a/',
  '//a//',
  'a//b',
  'a//b//',
  '//a//b//',
  '/a/b/c/',
  'http://example.com/',
  'http://example.com//',
  'http://example.com/x/',
  '/'.repeat(30) + 'x',
  'x' + '/'.repeat(30),
  'x/' + '/'.repeat(30) + 'y',
  '/ /',
  'a/\n',
  '/\n',
  'a/\r\n',
  '😀/',
];

test('trimEdgeChar matches the old /^-+|-+$/g replace on the table', () => {
  for (const input of EDGE_DASH_TABLE) {
    assert.equal(trimEdgeChar(input, '-'), oldEdgeDashes(input), `input=${JSON.stringify(input)}`);
  }
});

test('trimTrailingChar matches the old /\\/+$/ replace on the table', () => {
  for (const input of TRAILING_SLASH_TABLE) {
    assert.equal(
      trimTrailingChar(input, '/'),
      oldTrailingSlashes(input),
      `input=${JSON.stringify(input)}`,
    );
  }
});

test('helpers match the old regexes on seeded random inputs', () => {
  // Small deterministic LCG so failures are reproducible.
  let seed = 0x2f6e2b1;
  const next = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const alphabet = ['-', '/', 'a', 'b', '.', '\n', '\r', '\u2028', '😀'];
  for (let i = 0; i < 2000; i += 1) {
    const length = Math.floor(next() * 14);
    let s = '';
    for (let j = 0; j < length; j += 1) {
      s += alphabet[Math.floor(next() * alphabet.length)];
    }
    assert.equal(trimEdgeChar(s, '-'), oldEdgeDashes(s), `input=${JSON.stringify(s)}`);
    assert.equal(trimTrailingChar(s, '/'), oldTrailingSlashes(s), `input=${JSON.stringify(s)}`);
  }
});

test('trimEdgeChar does not touch other characters or inner runs', () => {
  assert.equal(trimEdgeChar('--a-b--c--', '-'), 'a-b--c');
  assert.equal(trimEdgeChar('/-/', '-'), '/-/');
});

test('trimTrailingChar removes only the trailing run', () => {
  assert.equal(trimTrailingChar('/a//b//', '/'), '/a//b');
  assert.equal(trimTrailingChar('//', '/'), '');
});

test('adversarial long runs finish quickly (linear time)', () => {
  const n = 200_000;
  // Long runs followed by a non-matching character: the shape that makes the
  // old regexes backtrack quadratically.
  const edgeInputs = [
    '-'.repeat(n) + 'x',
    'a' + '-'.repeat(n) + 'b',
    'a' + '-'.repeat(n) + 'b' + '-'.repeat(n),
  ];
  const slashInputs = [
    '/'.repeat(n) + 'x',
    'a' + '/'.repeat(n) + 'b',
    'a' + '/'.repeat(n) + 'b' + '/'.repeat(n),
  ];

  // Generous bound: the work is a few hundred thousand char comparisons, so
  // this only fails if the implementation regresses to super-linear time.
  const budgetMs = 2000;

  const started = performance.now();
  for (const input of edgeInputs) {
    trimEdgeChar(input, '-');
  }
  for (const input of slashInputs) {
    trimTrailingChar(input, '/');
  }
  const elapsed = performance.now() - started;
  assert.ok(elapsed < budgetMs, `took ${elapsed.toFixed(1)} ms, budget ${budgetMs} ms`);

  // Spot-check the results are still correct at this size.
  assert.equal(trimEdgeChar(edgeInputs[0], '-'), 'x');
  assert.equal(trimEdgeChar(edgeInputs[2], '-'), 'a' + '-'.repeat(n) + 'b');
  assert.equal(trimTrailingChar(slashInputs[0], '/'), slashInputs[0]);
  assert.equal(trimTrailingChar(slashInputs[2], '/'), 'a' + '/'.repeat(n) + 'b');
});

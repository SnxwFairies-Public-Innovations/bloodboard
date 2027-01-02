import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Miniflare } from 'miniflare';
import { makeBlood } from '../worker/blood.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.resolve(here, '..');
export const wasmPath = path.join(root, 'worker', 'blood_causal.wasm');
export const workerEntry = path.join(root, 'worker', 'index.mjs');

/** Node-side instance of the same wasm file the DO loads. Used as an oracle and for raw timing. */
export function loadNodeBlood() {
  const bytes = fs.readFileSync(wasmPath);
  const mod = new WebAssembly.Module(bytes);
  const inst = new WebAssembly.Instance(mod, {});
  return { mod, blood: makeBlood(inst.exports) };
}

export function newMiniflare() {
  return new Miniflare({
    scriptPath: workerEntry,
    modules: [
      { type: 'ESModule', path: workerEntry },
      { type: 'ESModule', path: path.join(root, 'worker', 'blood.mjs') },
      { type: 'CompiledWasm', path: wasmPath },
    ],
    compatibilityDate: '2025-09-01',
    durableObjects: { CAUSAL_LOG: { className: 'CausalLog', useSQLite: true } },
  });
}

/** Sorted numeric percentile (nearest-rank). */
export function pct(sorted, p) {
  if (!sorted.length) return NaN;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[i];
}

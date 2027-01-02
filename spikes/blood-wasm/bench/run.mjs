// Measurements for the spike. Numbers are from local Miniflare/workerd on this sandbox VM.
// They are indicative against the 50 ms budget; they are NOT an edge (Cloudflare network) measurement.
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { loadNodeBlood, newMiniflare, pct, wasmPath } from '../test/helpers.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const RUNS = Number(process.env.RUNS ?? 400);
const COLD_SAMPLES = Number(process.env.COLD ?? 7);
const out = { generated_at: new Date().toISOString(), host: `${process.platform} ${process.arch} node ${process.version}` };

const stats = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return { n: s.length, p50: +pct(s, 50).toFixed(3), p95: +pct(s, 95).toFixed(3), max: +s[s.length - 1].toFixed(3) };
};

// ── 1. size ───────────────────────────────────────────────────────────────────
const raw = fs.readFileSync(wasmPath);
out.size = { raw_bytes: raw.length, gzip9_bytes: zlib.gzipSync(raw, { level: 9 }).length };

// ── 2. wasm compile + instantiate in Node (proxy for isolate-start cost) ──────
{
  const t = [];
  for (let i = 0; i < 30; i++) {
    const a = performance.now();
    const m = new WebAssembly.Module(raw);
    new WebAssembly.Instance(m, {});
    t.push(performance.now() - a);
  }
  out.node_wasm_compile_instantiate_ms = stats(t.slice(1)); // first sample dropped (JIT warm-up)
}

// ── 3. raw Blood calls in Node (no DO, no SQL) ────────────────────────────────
{
  const { blood } = loadNodeBlood();
  const rand = Uint8Array.from({ length: 10 }, (_, i) => (i * 37 + 11) & 255);
  const N = 20000;
  const batch = [];
  for (let b = 0; b < 50; b++) {
    const a = performance.now();
    for (let i = 0; i < N / 50; i++) {
      blood.appendCheck({ head: BigInt(i), expectedHead: BigInt(i), parent: 0n, from: 0, to: 1 });
      blood.ulid(1700000000000 + i, rand);
      blood.eventHash({ prev: 1n, seq: BigInt(i), parent: 0n, from: 0, to: 1, ulid: '01ARYZ6S410000000000000000', actor: 'agent:bench' });
    }
    batch.push(((performance.now() - a) * 1000) / (N / 50)); // µs per 3-call group
  }
  out.node_blood_group_us = stats(batch); // one group = appendCheck + ulid + eventHash
}

// ── 4. cold start ─────────────────────────────────────────────────────────────
// Split in two: (a) the runtime comes up (mf.ready: workerd process spawn), then (b) the first
// append on a fresh DO id (isolate start, wasm instantiate in the isolate, DO object + schema).
{
  const ready = [];
  const firstAppend = [];
  for (let i = 0; i < COLD_SAMPLES; i++) {
    const mf = newMiniflare();
    const a = performance.now();
    await mf.ready;
    ready.push(performance.now() - a);
    const b = performance.now();
    const r = await mf.dispatchFetch(`http://localhost/runs/cold-${i}/append`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor: 'agent:cold', to_state: 1 }),
    });
    await r.text();
    firstAppend.push(performance.now() - b);
    await mf.dispose();
  }
  out.cold_runtime_ready_ms = stats(ready);
  out.cold_first_append_after_ready_ms = stats(firstAppend);
}

// ── 5. warm per-call latency, end to end through Miniflare dispatch ───────────
{
  const mf = newMiniflare();
  const post = (id, body) => mf.dispatchFetch(`http://localhost/runs/${id}/append`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  // warm the isolate and the wasm instance
  await (await post('warm-up', { actor: 'w', to_state: 1 })).text();

  const first = [];  // first append on a run: creates the DO object + schema
  const second = []; // second append on the same DO object (Running -> Succeeded)
  const reject = []; // refused append on an existing DO (no write)
  for (let i = 0; i < RUNS; i++) {
    const id = `bench-${i}`;
    let a = performance.now();
    await (await post(id, { actor: 'agent:bench', to_state: 1 })).text();
    first.push(performance.now() - a);
    a = performance.now();
    await (await post(id, { actor: 'agent:bench', to_state: 2, parent_seq: 1 })).text();
    second.push(performance.now() - a);
    a = performance.now();
    await (await post(id, { actor: 'agent:bench', to_state: 1 })).text(); // terminal: refused
    reject.push(performance.now() - a);
  }
  const all = [...first, ...second, ...reject];
  out.warm_call_ms = {
    first_append_new_run: stats(first),
    second_append_same_run: stats(second),
    refused_append_no_write: stats(reject),
    all_calls: stats(all),
  };

  // read-back cost: SELECT the whole log of one run
  const logs = [];
  for (let i = 0; i < 100; i++) {
    const a = performance.now();
    await (await mf.dispatchFetch('http://localhost/runs/bench-1/log')).text();
    logs.push(performance.now() - a);
  }
  out.warm_read_log_ms = stats(logs);
  await mf.dispose();
}

out.budget_ms = 50;
out.verdict_note = 'Local workerd on a sandbox VM; end-to-end numbers include in-process Miniflare dispatch. Not an edge measurement.';
fs.writeFileSync(path.join(here, 'results.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));

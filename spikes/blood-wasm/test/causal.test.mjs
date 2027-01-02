import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadNodeBlood, newMiniflare, wasmPath } from './helpers.mjs';
import fs from 'node:fs';
import zlib from 'node:zlib';

const { mod, blood } = loadNodeBlood();
const ULID_ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

// Independent oracle: ULID spec encoding with BigInt (no Blood code involved).
function refUlid(t, hi, lo) {
  let n = (BigInt(t) << 80n) | (BigInt(hi) << 64n) | BigInt(lo);
  let s = '';
  for (let i = 0; i < 26; i++) { s = ULID_ALPHA[Number(n & 31n)] + s; n >>= 5n; }
  return s;
}

// Independent oracle for the transition table.
const REF_EDGES = new Set(['0>1', '0>4', '1>2', '1>3', '1>4']);
const refOk = (from, to) => REF_EDGES.has(`${from}>${to}`);

describe('wasm module', () => {
  test('imports nothing (no clock, RNG, host calls)', () => {
    assert.equal(WebAssembly.Module.imports(mod).length, 0);
  });

  test('exports the Blood entry points and the allocator', () => {
    const names = WebAssembly.Module.exports(mod).map((e) => e.name);
    for (const n of ['b_causal_append_check', 'b_causal_ulid', 'b_causal_event_hash', 'blood_alloc', 'blood_free', 'memory']) {
      assert.ok(names.includes(n), `missing export ${n}`);
    }
  });

  test('ULID encoding matches the BigInt oracle', () => {
    const cases = [
      [0, 0, 0],
      [1469918176385, 0, 0], // timestamp from the ULID spec examples
      [1469918176385, 0xffff, 0xffffffffffffffffn],
      [281474976710655, 0xabcd, 0x0123456789abcdefn], // max 48-bit time
      [Date.now(), 0x1234, 0xdeadbeefcafebaben],
    ];
    for (const [t, hi, lo] of cases) {
      const got = blood.ulid(t, Uint8Array.from([hi >> 8, hi & 255, ...bytesOf(lo)]));
      assert.equal(got, refUlid(t, hi, lo));
    }
  });

  test('ULID time range is enforced in Blood (2^48 ms)', () => {
    const r = blood.exports.b_causal_ulid(281474976710656n, 0n, 0n, 0, 0);
    assert.equal(BigInt(r), -5n);
  });

  test('transition table matches the oracle for all 25 state pairs', () => {
    for (let from = 0; from <= 4; from++) {
      for (let to = 0; to <= 4; to++) {
        const r = blood.appendCheck({ head: 7, expectedHead: 7, parent: 7, from, to });
        if (refOk(from, to)) {
          assert.equal(r.seq, 8n, `${from}->${to} should be legal`);
        } else {
          assert.equal(r.error, 'BAD_TRANSITION', `${from}->${to} should be refused`);
        }
      }
    }
  });

  test('out-of-range states are refused as BAD_STATE', () => {
    assert.equal(blood.appendCheck({ head: 0, expectedHead: 0, parent: 0, from: 0, to: 5 }).error, 'BAD_STATE');
    assert.equal(blood.appendCheck({ head: 0, expectedHead: 0, parent: 0, from: 9, to: 1 }).error, 'BAD_STATE');
  });

  test('stale expected head and future parent are refused', () => {
    assert.equal(blood.appendCheck({ head: 5, expectedHead: 4, parent: 0, from: 0, to: 1 }).error, 'STALE_HEAD');
    assert.equal(blood.appendCheck({ head: 5, expectedHead: 5, parent: 6, from: 0, to: 1 }).error, 'PARENT_NOT_FOUND');
    assert.equal(blood.appendCheck({ head: 5, expectedHead: 5, parent: 5, from: 0, to: 1 }).seq, 6n);
  });
});

describe('Durable Object (SQLite) under Miniflare/workerd', () => {
  let mf;
  before(async () => { mf = newMiniflare(); });
  after(async () => { await mf?.dispose(); });

  const post = (id, body) =>
    mf.dispatchFetch(`http://localhost/runs/${id}/append`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  const get = async (id, what) => (await mf.dispatchFetch(`http://localhost/runs/${id}/${what}`)).json();

  test('write then read back from a separate request (SELECT)', async () => {
    const id = 'rw-1';
    const a = await (await post(id, { actor: 'agent:alpha', to_state: 1 })).json();
    assert.equal(a.ok, true);
    assert.equal(a.seq, 1);
    const b = await (await post(id, { actor: 'agent:alpha', to_state: 2, parent_seq: 1 })).json();
    assert.equal(b.ok, true);
    assert.equal(b.seq, 2);
    const log = await get(id, 'log');
    assert.equal(log.events.length, 2);
    const state = await get(id, 'state');
    assert.equal(state.state, b.state);
    assert.equal(state.head_seq, b.seq);
  });

  test('read-back rows match what the append returned', async () => {
    const id = 'rw-2';
    const a = await (await post(id, { actor: 'agent:beta', to_state: 1 })).json();
    const b = await (await post(id, { actor: 'agent:beta', to_state: 2, parent_seq: 1 })).json();
    assert.equal(b.ok, true);
    const { events } = await get(id, 'log');
    assert.equal(events.length, 2);
    assert.deepEqual(events.map((e) => [e.seq, e.from_state, e.to_state, e.parent_seq]), [[1, 0, 1, 0], [2, 1, 2, 1]]);
    assert.equal(events[0].ulid, a.ulid);
    assert.equal(events[1].hash, b.hash);
    assert.equal(events[1].actor, 'agent:beta');
  });

  test('invalid transition is refused and writes no row', async () => {
    const id = 'bad-transition';
    await post(id, { actor: 'a', to_state: 1 });
    await post(id, { actor: 'a', to_state: 2, parent_seq: 1 }); // Running -> Succeeded (legal)
    const before = (await get(id, 'log')).events.length;
    const r = await post(id, { actor: 'a', to_state: 1 }); // Succeeded -> Running: terminal
    assert.equal(r.status, 409);
    assert.equal((await r.json()).error, 'BAD_TRANSITION');
    assert.equal((await get(id, 'log')).events.length, before);
    assert.equal((await get(id, 'state')).state, 2);
  });

  test('stale expected_head is refused and writes no row', async () => {
    const id = 'stale-head';
    await post(id, { actor: 'a', to_state: 1 }); // head = 1
    const before = (await get(id, 'log')).events.length;
    const r = await post(id, { actor: 'b', to_state: 4, expected_head: 0 });
    assert.equal(r.status, 409);
    assert.equal((await r.json()).error, 'STALE_HEAD');
    assert.equal((await get(id, 'log')).events.length, before);
  });

  test('parent_seq that does not exist yet is refused and writes no row', async () => {
    const id = 'future-parent';
    const r = await post(id, { actor: 'a', to_state: 1, parent_seq: 9 });
    assert.equal(r.status, 409);
    assert.equal((await r.json()).error, 'PARENT_NOT_FOUND');
    assert.equal((await get(id, 'log')).events.length, 0);
  });

  test('boundary inputs the ABI cannot represent are refused before Blood sees them', async () => {
    const id = 'boundary';
    const cases = [
      { actor: 'a', to_state: 4294967297 }, // would wrap to 1 as u32
      { actor: 'a', to_state: 1.9 }, // would truncate to 1
      { actor: 'a', to_state: '1' },
      { actor: 'a', to_state: -1 },
      { actor: 'a', to_state: 1, parent_seq: 1.5 },
      { actor: 'a', to_state: 1, expected_head: 2 ** 60 }, // not a safe integer
      { actor: '', to_state: 1 },
      { to_state: 1 },
    ];
    for (const body of cases) {
      const r = await post(id, body);
      assert.equal(r.status, 400, JSON.stringify(body));
      assert.equal((await r.json()).error, 'BAD_INPUT');
    }
    assert.equal((await get(id, 'log')).events.length, 0);
    // Well-formed but out-of-range state reaches Blood and is refused there.
    const r = await post(id, { actor: 'a', to_state: 5 });
    assert.equal(r.status, 409);
    assert.equal((await r.json()).error, 'BAD_STATE');
    assert.equal((await get(id, 'log')).events.length, 0);
  });

  test('hash chain recomputes identically through the Node Blood oracle', async () => {
    const id = 'chain';
    await post(id, { actor: 'x', to_state: 1 });
    await post(id, { actor: 'y', to_state: 4, parent_seq: 1 }); // Running -> Cancelled
    const { events } = await get(id, 'log');
    let prev = 0n;
    for (const e of events) {
      const h = blood.eventHash({
        prev, seq: e.seq, parent: e.parent_seq, from: e.from_state, to: e.to_state, ulid: e.ulid, actor: e.actor,
      });
      assert.equal(h, e.hash);
      prev = BigInt('0x' + e.hash);
    }
    // ULID timestamps are the server clock at append time: decode the 10-char time prefix.
    const ms = [...events[0].ulid.slice(0, 10)].reduce((acc, c) => acc * 32 + ULID_ALPHA.indexOf(c), 0);
    assert.ok(Math.abs(ms - Date.now()) < 60_000);
  });
});

function bytesOf(v) {
  const out = [];
  let x = BigInt(v);
  for (let i = 0; i < 8; i++) { out.unshift(Number(x & 255n)); x >>= 8n; }
  return out;
}

test('wasm size (raw and gzip -9)', () => {
  const raw = fs.readFileSync(wasmPath);
  const gz = zlib.gzipSync(raw, { level: 9 });
  console.log(`size: raw=${raw.length} bytes gzip9=${gz.length} bytes`);
  assert.ok(raw.length > 0);
});

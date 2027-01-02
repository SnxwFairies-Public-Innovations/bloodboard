# Spike: Blood core in a SQLite-backed Durable Object (local only)

**Question:** does a Blood core compile to `wasm32-unknown-unknown`, run inside a Cloudflare
SQLite Durable Object, and keep its own logic there?

**Verdict: yes, locally.** The Blood module builds, loads in a SQLite-backed DO under
Miniflare/workerd and under `wrangler dev --local`, and the write → read-back path works through
real SQL. It was **not** measured on Cloudflare's edge: no deploy was allowed, so the latency
numbers below are local and indicative only.

## What is here

| Path | What it is |
|---|---|
| `core/causal.blood`, `core/main.blood`, `core/package.blood` | The Blood core. Pure: no clock, no RNG, no imports, no globals. |
| `build.sh` | Rebuilds `worker/blood_causal.wasm` with the `blood` CLI. |
| `worker/blood_causal.wasm` | The committed build artifact (6,464 bytes). |
| `worker/BLOOD_VERSION.txt` | `blood --version` output used for the committed build. |
| `worker/blood.mjs` | Thin JS wrapper: byte copying, BigInt conversion, error-name lookup. No decisions. |
| `worker/index.mjs` | Worker router and the `CausalLog` Durable Object (`ctx.storage.sql`). |
| `worker/wrangler.jsonc` | Config for `wrangler dev --local`. Not deployed. |
| `test/causal.test.mjs` | 14 tests: wasm ABI, oracles, DO write/read-back, refusals, hash chain. |
| `bench/run.mjs`, `bench/results.json` | Size, cold-start and latency measurements. |

### What the Blood core decides

- **Run state transitions.** States: Queued 0, Running 1, Succeeded 2, Failed 3, Cancelled 4.
  Legal edges: Queued→Running|Cancelled; Running→Succeeded|Failed|Cancelled. Terminal states have
  no outgoing edge.
- **Stale head.** The caller passes `expected_head`; if the log has moved, the append is refused
  (`STALE_HEAD`).
- **Causal parent.** `parent_seq` must be 0 or an already committed seq (`PARENT_NOT_FOUND`
  otherwise).
- **ULID.** 26-char Crockford base32 from a 48-bit ms time and 80 random bits. The host supplies
  the time and the random bytes. Blood does the encoding.
- **Chain hash.** FNV-1a fold over the previous hash, seq, parent, transition, ULID and actor.
  This detects accidental edits or reordering. It is not cryptographic.

State itself lives in the DO's SQLite tables (`run`, `events`). The Blood module has no mutable
globals, so it cannot hold state.

### ABI (all exports take `u64`/`u32` scalars and `[u8]` as `(ptr, len)`)

```
b_causal_append_check(head_seq u64, expected_head u64, parent_seq u64, from u32, to u32) -> i64   // seq or negative error
b_causal_ulid(time_ms u64, rand_hi u64, rand_lo u64, mut out [u8]) -> i64                        // 26 or negative error
b_causal_event_hash(prev u64, seq u64, parent u64, from u32, to u32, ulid [u8], actor [u8]) -> u64
blood_alloc / blood_free / memory                                                                 // Blood runtime
```

The module imports nothing. The test asserts `WebAssembly.Module.imports(mod).length === 0`.

## Results

Measured on a sandbox VM (linux x64, Node 22.24.0, Miniflare 4.20260730.0, workerd 1.20260730.1).
Raw data: `bench/results.json`.

| Metric | Value |
|---|---|
| Wasm size, raw | **6,464 bytes** |
| Wasm size, gzip -9 | **2,609 bytes** |
| Cold: fresh Miniflare → first successful append (n=7, p50 / p95) | 91 ms / 147 ms |
| Warm: first append on a new run (creates DO object, n=400, p50 / p95) | 6.0 ms / 8.9 ms |
| Warm: second append on same run (n=400, p50 / p95) | 3.2 ms / 4.8 ms |
| Warm: refused append, no write (n=400, p50 / p95) | 2.6 ms / 3.9 ms |
| Warm: all append calls (n=1200, p50 / p95) | **3.3 ms / 7.5 ms** |
| Warm: read whole log via SELECT (n=100, p50 / p95) | 2.1 ms / 2.9 ms |
| Raw Blood calls in Node, one group of appendCheck + ulid + eventHash (n=50 batches, p50 / p95) | 2.6 µs / 9.8 µs |
| Node compile + instantiate of the 6.4 KB module (n=29, p50 / p95) | 0.02 ms / 0.04 ms |

How to read these:

- **Warm per-call latency is the number to compare with the 50 ms budget.** Every warm call,
  measured end to end through Miniflare dispatch, was under 35 ms at the maximum and 7.5 ms at
  p95. That is well inside budget locally, but it is not an edge number.
- **The cold figure is not an edge cold start.** It covers starting a new workerd process, booting
  an isolate, instantiating the wasm, and creating the DO object. On the edge, isolate and DO
  placement behave differently. The cold p95 (147 ms) is over 50 ms, and this spike cannot say
  what production would show.
- **Wasm cost is negligible.** Raw Blood calls take a few microseconds. Almost all of the
  per-call time is the DO, SQL and dispatch path.
- Timing is taken in the Node client. Timers inside workerd were not used, because they are
  coarsened there.

## Compiler and runtime limitations hit

Toolchain: `blood 0.0.30` (`#b47e811c`), installed with `install.sh --version 0.0.30` (the
installer checks SHA-256). Clang 18.1.3 and `/usr/bin/wasm-ld` were used.

- **Installer "latest" lookup is refused from this sandbox** (HTTP 403 through the proxy), so the
  version was pinned explicitly. The compiler was **not built from source**. It is the prebuilt
  release binary.
- **No `let mut`.** Bindings are `let` and are reassigned directly. (Blood rejects `let mut`.)
- **No `.to_u8()` / `.to_u64()` on a value already of that type**; the checker rejects it.
- **`mut` slice parameters must be passed `mut` at the call site** (`ulid_encode(..., mut out)`),
  or the checker refuses the call.
- **No `u128`.** The 130-bit ULID value is split into `hi:lo` u64 words and extracted with
  shifts. Shift counts must stay below the width (checked by default; `@overflow(wrap)` masks
  them).
- **Wrapping arithmetic needs `@overflow(wrap)`.** The FNV multiply relies on it. We did not test
  the default behaviour without it.
- **`u64` crosses to JS as a signed BigInt.** The wrapper normalises with `BigInt.asUintN(64, …)`.
  Negative error codes come back as negative `i64`.
- **Static `.wasm` import is required in Workers.** Workers will not compile wasm from runtime
  bytes, so `worker/blood.mjs` imports `./blood_causal.wasm` (wrangler `CompiledWasm` rule).
- **Miniflare's `latest` (v5) rejected our worker options** (its constructor wants a
  wrangler-shaped `workers[].config` object). We pinned `miniflare@4`, whose top-level options
  work. The tests use it directly.
- **Not tested:** Blood traps inside the DO (a trap should surface as a failed request; the
  module exports `__blood_last_trap_ptr`), large payloads, and memory growth under load.
- **Not tested:** the repo's `cloudflare/` Worker, and the root `bloodboard` Blood package, which
  this spike does not touch. Nothing under `cloudflare/` was changed.

## Run it

```sh
# needs blood 0.0.30 on PATH (or BLOOD=/path/to/blood) and wasm-ld
sh build.sh              # optional: rebuilds worker/blood_causal.wasm
npm install
npm test                 # 14 tests under Miniflare/workerd
npm run bench            # writes bench/results.json
npm run dev              # wrangler dev --local in worker/ (manual check)
```

## Not done on purpose

No deploy, no `wrangler deploy`, no changes to `cloudflare/src` or any existing endpoint, no
paid services, no secrets.

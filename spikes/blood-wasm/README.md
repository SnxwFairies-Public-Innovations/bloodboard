# Spike: Blood core in a SQLite-backed Durable Object (local only)

**Question:** does a Blood core compile to `wasm32-unknown-unknown`, run inside a Cloudflare
SQLite Durable Object, and keep its logic in Blood?

**Verdict: yes, locally.** The Blood module builds, loads in a SQLite-backed DO under
Miniflare/workerd and under `wrangler dev --local`, and the write → read-back path works through
real SQL. It was **not** measured on Cloudflare's edge: no deploy was allowed. The latency numbers
below are from local workerd on a sandbox VM and are indicative only.

## What is here

| Path | What it is |
|---|---|
| `core/causal.blood`, `core/main.blood`, `core/package.blood` | The Blood core. Pure: no clock, no RNG, no imports, no globals. |
| `build.sh` | Rebuilds `worker/blood_causal.wasm` with the `blood` CLI. |
| `worker/blood_causal.wasm` | Committed build artifact (6,464 bytes). |
| `worker/BLOOD_VERSION.txt` | `blood --version` output for the committed build. |
| `worker/blood.mjs` | Thin JS wrapper: byte copying, BigInt conversion, error-name lookup. No decisions. |
| `worker/index.mjs` | Worker router, input type/range guard, and the `CausalLog` Durable Object (`ctx.storage.sql`). |
| `worker/wrangler.jsonc` | Config for `wrangler dev --local`. Not deployed. |
| `test/causal.test.mjs` | 15 tests: wasm ABI, oracles, boundary inputs, DO write/read-back, refusals, hash chain. |
| `bench/run.mjs`, `bench/results.json` | Size, cold-start and latency measurements. |

### What the Blood core decides

- **Run state transitions.** States: Queued 0, Running 1, Succeeded 2, Failed 3, Cancelled 4.
  Legal edges: Queued→Running|Cancelled; Running→Succeeded|Failed|Cancelled. Terminal states have
  no outgoing edge.
- **Stale head.** The caller may pass `expected_head`. If the log has moved, the append is refused
  (`STALE_HEAD`).
- **Causal parent.** `parent_seq` must be 0 or an already committed seq (`PARENT_NOT_FOUND`
  otherwise).
- **ULID.** 26-char Crockford base32 from a 48-bit ms time and 80 random bits. The host supplies
  the time and the random bytes; Blood does the encoding.
- **Chain hash.** FNV-1a fold over the previous hash, seq, parent, transition, ULID and actor.
  This detects accidental edits or reordering. It is not cryptographic.

State lives in the DO's SQLite tables (`run`, `events`). The Blood module has no mutable globals.

The worker also does one thing Blood cannot: it rejects input the wasm ABI cannot represent
(`BAD_INPUT`, HTTP 400). Without this, `to_state: 4294967297` would wrap to 1 at the u32 boundary
and `1.9` would truncate to 1. Range and type checks happen in JS before the call; every
legality rule is in Blood.

### ABI

All scalars are `u64`/`u32`; `[u8]` crosses as `(ptr, len)`.

```
b_causal_append_check(head_seq u64, expected_head u64, parent_seq u64, from u32, to u32) -> i64   // seq or negative error
b_causal_ulid(time_ms u64, rand_hi u64, rand_lo u64, mut out [u8]) -> i64                        // 26 or negative error
b_causal_event_hash(prev u64, seq u64, parent u64, from u32, to u32, ulid [u8], actor [u8]) -> u64
blood_alloc / blood_free / memory                                                                 // Blood runtime
```

The test asserts `WebAssembly.Module.imports(mod).length === 0`: the module imports nothing.

## Results

Sandbox VM, linux x64, Node 22.24.0, Miniflare 4.20260730.0, workerd 1.20260730.1. Raw data:
`bench/results.json`. Run: `npm run bench`.

| Metric | Value |
|---|---|
| Wasm size, raw | **6,464 bytes** |
| Wasm size, gzip -9 | **2,609 bytes** |
| Warm, all append calls (n=1200): p50 / p95 / max | **3.1 ms / 7.1 ms / 41.9 ms** |
| Warm, first append on a new run (creates the DO object; n=400): p50 / p95 | 5.7 ms / 9.7 ms |
| Warm, second append on the same run (n=400): p50 / p95 | 3.0 ms / 4.7 ms |
| Warm, refused append, no write (n=400): p50 / p95 | 2.4 ms / 4.0 ms |
| Warm, read whole log via SELECT (n=100): p50 / p95 | 2.0 ms / 3.6 ms |
| Cold, runtime up (`mf.ready`, workerd spawn; n=7): p50 / p95 | 76 ms / 90 ms |
| Cold, first append after runtime is up (isolate start, wasm instantiate, DO create; n=7): p50 / p95 | 11 ms / 32 ms |
| Raw Blood calls in Node (appendCheck + ulid + eventHash per group; n=50 batches): p50 / p95 | 2.1 µs / 4.5 µs |
| Node compile + instantiate of the 6.4 KB module (n=29): p50 / p95 | 0.02 ms / 0.04 ms |

How to read these:

- **Compare warm per-call latency with the 50 ms budget.** Locally every warm call stayed under
  42 ms (max), with p95 at 7.1 ms. That is inside budget in this sandbox, but it is not an edge
  measurement.
- **Cold start is two numbers, and neither is an edge cold start.** Runtime bring-up is about
  76 ms p50 here (a local workerd process starting). Isolate start and first DO call add about
  11 ms p50 and 32 ms p95. Production placement and startup will differ, so this spike cannot say
  what the edge would show.
- **Wasm cost is negligible.** Raw Blood calls take a few microseconds. Nearly all per-call time is
  the DO, SQL and dispatch path.
- Timing is taken in the Node client around `dispatchFetch`. This does not use workerd timers.

## Compiler and runtime limitations

Toolchain: `blood 0.0.30` (`#b47e811c`), installed with `install.sh --version 0.0.30`, which checks
SHA-256. Clang 18.1.3 and `/usr/bin/wasm-ld` were used.

### Observed in this spike

- **Installer "latest" lookup refused from this sandbox** (HTTP 403 through the proxy), so the
  version was pinned. The compiler was **not built from source**; it is the prebuilt release binary.
- **`let mut` is rejected** (`old_syntax`): bindings are `let`, and they are reassigned directly.
- **`u128` is rejected** (`unbound_name`). The 130-bit ULID value is split into `hi:lo` u64 words
  and extracted with shifts.
- **The checker rejects `.to_u8()` / `.to_u64()` on a value already of that type.**
- **A `mut` slice parameter must be passed with `mut` at the call site**
  (`ulid_encode(..., mut out)`), or the checker refuses the call.
- **Wrapping multiplication needs `@overflow(wrap)`** for the FNV fold. We did not test the default
  behaviour without it.
- **`u64` crosses to JS as a signed BigInt.** The wrapper normalises with `BigInt.asUintN(64, …)`.
  Negative error codes come back as negative `i64`.
- **Blood passes scalars through the wasm ABI without range checks.** A `u32` argument given
  `4294967297` from JS arrives as `1` (observed via the `to_state` boundary test), so the worker
  guards types and ranges before the call.
- **Miniflare `latest` (v5) rejected our worker options.** We tried top-level options and a
  wrangler-shaped `workers[].config` with camelCase keys; both were refused, and we did not find the
  accepted shape. We pinned `miniflare@4`, whose top-level options work.
- **`wrangler dev --local` works** with `worker/wrangler.jsonc` (static `.wasm` import via the
  `CompiledWasm` rule). Checked manually with one append and one log read.
- **Root `blood check` fails the same way on `main` and on this branch:**
  `package.lock: verify exceeds its package.blood edge: the ref pin (expected refs/tags/v0.0.30 for toolchain 0.0.30)`.
  The lock pins `v0.0.28`. This is an existing problem, not caused by the spike. The root
  `Dockerfile` copies only root `*.blood` and `package.*`, so `spikes/` is not in its build input.

### Documented in the Blood or Cloudflare docs, not tested here

- Workers do not compile wasm from runtime bytes, so the module is loaded by static import. This is
  how `worker/index.mjs` loads it. We did not test the runtime-bytes case.
- Timers inside workerd may be coarsened. We avoided them and timed from the Node client.
- Blood traps inside the DO should surface as a failed request (the module exports
  `__blood_last_trap_ptr`). Not tested.
- Large payloads and memory growth under load. Not tested.
- Concurrency: we rely on the DO input gate. There is no `await` between the head read and the
  write in `CausalLog.fetch`. Not stress-tested.

## Run it

```sh
# needs blood 0.0.30 on PATH (or BLOOD=/path/to/blood) and wasm-ld
sh build.sh              # optional: rebuilds worker/blood_causal.wasm
npm install
npm test                 # 15 tests under Miniflare/workerd
npm run bench            # writes bench/results.json
npm run dev              # wrangler dev --local in worker/ (manual check)
```

## Not done on purpose

No deploy, no `wrangler deploy`, no changes to `cloudflare/src` or any existing endpoint, no paid
services, no secrets.

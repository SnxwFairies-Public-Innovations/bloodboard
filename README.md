<p align="center">
  <img src="assets/og-banner.png" alt="bloodboard — AI Agent & Deploy Ops Control Plane" width="100%" />
</p>

# bloodboard

**SnxwBoard in Blood + 100% Cloudflare Edge** — an open-source, zero-runtime-dependency, single-binary, self-hosted AI Agent & Deploy Ops Control Plane written in pure [Blood](https://blood-lang.org) (`blood 0.0.28`), plus a production 100%-Cloudflare Workers + D1 + GitHub/Google OAuth deployment powering [snxwboard.app](https://snxwboard.app) by **SnxwFairies Innovations**.

- **Embedded dark Ops Dashboard** served at `GET /` (zero CDN/font dependencies, works offline)
- **Production Cloudflare Edge (`cloudflare/`):** 52.67 KiB gzipped Worker bound to Cloudflare D1, 20 SnxwBoard MCP JSON-RPC 2.0 tools (`/mcp`), GitHub + Google OAuth, T3-Code workspace UX, zero demo mode
- **Bearer-authenticated REST API** with constant-time token comparison
- **Typed effects** (`Store`, `OpsClock`) for deterministic, dependency-free tests
- **Formally model-checked state machines** via Blood's built-in `verify` package (`test_deps` only)
- **Tiny native binary**: **683 KB** (`--release --opt 3 --lto full`), or **407 KB** (`--release --opt z --lto full`), using **~1.3 MB RSS** at runtime

---

## 1-Command Startup

Install [Blood](https://blood-lang.org), then build and run:

```bash
blood build --release --opt 3 --lto full -o bloodboard && \
  BLOODBOARD_API_TOKEN=change-me ./bloodboard
```

Open `http://127.0.0.1:8080`, paste your `BLOODBOARD_API_TOKEN` in the top bar, and you can create runs, approve/reject pending gates, and emit live ops events.

### Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `BLOODBOARD_HOST` | `0.0.0.0` | IPv4 bind address (Cloud Run ready) |
| `PORT` | *(falls back to `BLOODBOARD_PORT`)* | Primary TCP port (Cloud Run standard) |
| `BLOODBOARD_PORT` | `8080` | Fallback TCP port when `PORT` is unset |
| `BLOODBOARD_API_TOKEN` | `bloodboard-dev-token` | Bearer token required for all `/v1/*` routes |
| `BLOODBOARD_SEED_DEMO` | `1` | Set to `0` to start with an empty store |

### Cloud Run / Docker

```bash
docker build -t bloodboard .
docker run --rm -p 8080:8080 -e BLOODBOARD_API_TOKEN=change-me bloodboard
```

---

## REST API

All `/v1/*` endpoints require `Authorization: Bearer <BLOODBOARD_API_TOKEN>`. `/` and `/health` are public.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | Embedded dark Ops Dashboard UI |
| `GET` | `/health` | Public | Liveness probe with UTC RFC 3339 timestamp |
| `GET` | `/v1/summary` | Bearer | Factory KPI counts (runs, approvals, events) |
| `GET` | `/v1/runs` | Bearer | List agent & deploy runs |
| `POST` | `/v1/runs` | Bearer | Create a run (`project`, `agent`, `branch`, `status`, `summary`) |
| `GET` | `/v1/approvals` | Bearer | List approvals |
| `POST` | `/v1/approvals` | Bearer | Request an approval gate for an existing run (`run_id`, `title`, `requested_by`, `risk`) |
| `POST` | `/v1/approvals/:id/decide` | Bearer | Decide an approval (`approve` or `reject`, `actor`, optional `note`); returns `409 Conflict` on double-decision |
| `GET` | `/v1/ops/events` | Bearer | List live operational events |
| `POST` | `/v1/ops/events` | Bearer | Record an operational event (`source`, `kind`, `level`, `message`, optional `run_id`) |

### Example

```bash
curl -s http://127.0.0.1:8080/health

curl -s -H "Authorization: Bearer change-me" \
  http://127.0.0.1:8080/v1/summary

curl -s -X POST \
  -H "Authorization: Bearer change-me" \
  -H "Content-Type: application/json" \
  -d '{"project":"edge-api","agent":"deploy-bot","branch":"main","status":"running","summary":"canary"}' \
  http://127.0.0.1:8080/v1/runs

curl -s -X POST \
  -H "Authorization: Bearer change-me" \
  -H "Content-Type: application/json" \
  -d '{"decision":"approve","actor":"operator","note":"verified"}' \
  http://127.0.0.1:8080/v1/approvals/apr-1/decide
```

---

## Measured Numbers

All numbers below were measured directly on this build (`blood 0.0.28 #de7e0ab5`, `linux-x86_64`, 4 vCPU Intel Xeon @ 2.30 GHz):

### Binary Size & Memory

| Profile | Command | Exact Size | Notes |
| --- | --- | --- | --- |
| Release (speed) | `blood build --release --opt 3 --lto full -o bloodboard` | **698,784 bytes (683K)** | Stripped ELF x86-64, links only `libc.so.6` |
| Release (size) | `blood build --release --opt z --lto full -o bloodboard-min` | **416,160 bytes (407K)** | Stripped ELF x86-64, links only `libc.so.6` |
| Runtime RSS | `ps -o rss -p <pid>` | **1,376 KB (~1.3 MB)** | With seeded demo state and embedded UI |

### HTTP Benchmark

Single-threaded synchronous HTTP/1.1 accept loop, `Connection: close` (fresh TCP connection per request), 50 warmup requests, `n=2,000` measured requests per row against `127.0.0.1:18080`:

| Endpoint | Concurrency | Success | Throughput | Total | p50 | p95 | p99 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `GET /health` | 1 | 2000/2000 | **5,636.3 req/s** | 0.355s | 0.148 ms | 0.271 ms | 0.411 ms |
| `GET /v1/summary` (Bearer) | 1 | 2000/2000 | **5,499.4 req/s** | 0.364s | 0.154 ms | 0.266 ms | 0.344 ms |
| `GET /health` | 8 | 2000/2000 | **2,093.3 req/s** | 0.955s | 3.468 ms | 5.825 ms | 8.198 ms |
| `GET /v1/summary` (Bearer) | 8 | 2000/2000 | **2,111.6 req/s** | 0.947s | 3.476 ms | 5.933 ms | 8.592 ms |

---

## Architecture

| File | Responsibility |
| --- | --- |
| `domain.blood` | `Run`, `RunStatus`, `Approval`, `ApprovalStatus`, `OpsEvent`, `Summary`, pure state-machine transition functions |
| `effects.blood` | Typed `OpsClock` and `Store` services, `OpsClock.Live` / `OpsClock.Fixed`, thread-safe `Store.Memory`, demo seeding |
| `http.blood` | Zero-dep HTTP/1.1 parser, constant-time Bearer auth, `std.json` codecs, REST router |
| `ui.blood` | Embedded single-file dark Ops Dashboard HTML/CSS/JS served at `GET /` |
| `main.blood` | Native TCP server on `std.sys.Net` with env config |
| `domain_tests.blood` | Deterministic unit tests + `verify` exhaustive model checks & property tests |
| `http_tests.blood` | Deterministic HTTP parser, auth, CRUD, and double-decision `409` tests |

---

## Verification

```bash
blood check   # typecheck & ownership
blood lint    # 0 lint findings
blood test    # 11/11 passed (includes verify model checks & property tests)
```

Formal invariants proved by `verify`:
- **Approval state machine (`verify.spec.explore`)**: Exhaustively explores reachable states and proves at most one decision can succeed (`Pending -> Approved | Rejected` only; double-decision is always rejected with `AlreadyDecided`).
- **Run lifecycle state machine (`verify.spec.explore`)**: Exhaustively explores reachable states and proves no transition exits a terminal state (`Succeeded`, `Failed`, `Cancelled`) and `Queued` cannot skip `Running` to reach `WaitingApproval`, `Succeeded`, or `Failed`.
- **Property tests (`verify.property`)**: 200 randomized trials each confirming approval immutability and terminal run absorption.

---

## Attribution

Modeled on **[SnxwBoard](https://snxwboard.app)** by **SnxwFairies Innovations**.
Built in pure [Blood](https://blood-lang.org).

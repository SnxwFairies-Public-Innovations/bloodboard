// Spike worker: a causal run log in a SQLite-backed Durable Object. Local Miniflare only; not deployed.
import { makeBlood } from './blood.mjs';
import wasmModule from './blood_causal.wasm';

// Instantiated once per isolate. No imports are supplied: the module needs none.
const blood = makeBlood(new WebAssembly.Instance(wasmModule, {}).exports);

// Boundary checks only: types and ranges the wasm ABI cannot represent (a u32 argument silently
// wraps, a fraction truncates). Business rules (transitions, stale head, parents) stay in Blood.
const isU32 = (v) => Number.isSafeInteger(v) && v >= 0 && v <= 4294967295;
const isSeq = (v) => Number.isSafeInteger(v) && v >= 0;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body, (_, v) => (typeof v === 'bigint' ? v.toString() : v)), {
    status,
    headers: { 'content-type': 'application/json' },
  });

export class CausalLog {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS run (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      state INTEGER NOT NULL,
      head_seq INTEGER NOT NULL,
      head_hash TEXT NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS events (
      seq INTEGER PRIMARY KEY,
      parent_seq INTEGER NOT NULL,
      ulid TEXT NOT NULL,
      actor TEXT NOT NULL,
      from_state INTEGER NOT NULL,
      to_state INTEGER NOT NULL,
      hash TEXT NOT NULL)`);
  }

  head() {
    return this.sql.exec('SELECT state, head_seq, head_hash FROM run WHERE id = 1').toArray()[0]
      ?? { state: 0, head_seq: 0, head_hash: '0000000000000000' };
  }

  async fetch(req) {
    const url = new URL(req.url);

    if (req.method === 'POST' && url.pathname === '/append') {
      let body;
      try {
        body = await req.json();
      } catch {
        return json({ ok: false, error: 'BAD_INPUT' }, 400);
      }
      if (
        typeof body?.actor !== 'string' || body.actor.length < 1 || body.actor.length > 128 ||
        !isU32(body.to_state) ||
        (body.parent_seq !== undefined && !isSeq(body.parent_seq)) ||
        (body.expected_head !== undefined && !isSeq(body.expected_head))
      ) {
        return json({ ok: false, error: 'BAD_INPUT' }, 400);
      }
      // No await between the read of the head and the write below: the DO input gate cannot
      // interleave another append in the middle of this block.
      const cur = this.head();
      const from = cur.state;
      const parent = body.parent_seq ?? 0;
      const r = blood.appendCheck({
        head: cur.head_seq,
        expectedHead: body.expected_head ?? cur.head_seq,
        parent,
        from,
        to: body.to_state,
      });
      if (r.error) return json({ ok: false, error: r.error, head_seq: cur.head_seq, state: from }, 409);

      const seq = Number(r.seq);
      const id = blood.ulid(Date.now(), crypto.getRandomValues(new Uint8Array(10)));
      const hash = blood.eventHash({
        prev: BigInt('0x' + cur.head_hash),
        seq,
        parent,
        from,
        to: body.to_state,
        ulid: id,
        actor: body.actor,
      });
      this.sql.exec(
        'INSERT INTO events (seq, parent_seq, ulid, actor, from_state, to_state, hash) VALUES (?, ?, ?, ?, ?, ?, ?)',
        seq, parent, id, body.actor, from, body.to_state, hash,
      );
      this.sql.exec(
        `INSERT INTO run (id, state, head_seq, head_hash) VALUES (1, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET state = excluded.state, head_seq = excluded.head_seq, head_hash = excluded.head_hash`,
        body.to_state, seq, hash,
      );
      return json({ ok: true, seq, ulid: id, hash, state: body.to_state });
    }

    if (req.method === 'GET' && url.pathname === '/log') {
      return json({ events: this.sql.exec('SELECT * FROM events ORDER BY seq').toArray() });
    }
    if (req.method === 'GET' && url.pathname === '/state') {
      return json(this.head());
    }
    return json({ error: 'not_found' }, 404);
  }
}

export default {
  async fetch(req, env) {
    const m = new URL(req.url).pathname.match(/^\/runs\/([A-Za-z0-9_-]{1,64})\/(append|log|state)$/);
    if (!m) return json({ error: 'not_found' }, 404);
    const stub = env.CAUSAL_LOG.get(env.CAUSAL_LOG.idFromName(m[1]));
    return stub.fetch(new Request('https://do/' + m[2], req));
  },
};

// Thin JS shim over the Blood wasm exports. It holds no business logic: transition legality,
// stale-head and parent checks, ULID encoding and the chain hash all run inside Blood.
// Only byte copying, BigInt conversion and error-name lookup happen here.

export const ERR = {
  '-1': 'BAD_STATE',
  '-2': 'BAD_TRANSITION',
  '-3': 'PARENT_NOT_FOUND',
  '-4': 'SEQ_RANGE',
  '-5': 'TIME_RANGE',
  '-6': 'OUT_TOO_SHORT',
  '-7': 'STALE_HEAD',
};

const u64 = (v) => BigInt.asUintN(64, BigInt(v));
const enc = new TextEncoder();
const dec = new TextDecoder();

/** Wrap the exports of one Blood instance. */
export function makeBlood(ex) {
  const mem = () => new Uint8Array(ex.memory.buffer); // re-read after every alloc: memory may grow

  /** Copy bytes into Blood linear memory, run fn(ptr, len), always free. */
  function withBytes(bytes, fn) {
    const len = bytes.length;
    const ptr = ex.blood_alloc(len, 1);
    try {
      mem().set(bytes, ptr);
      return fn(ptr, len);
    } finally {
      ex.blood_free(ptr, len);
    }
  }

  return {
    exports: ex,

    /** { seq } for a legal append, or { error } with the Blood error name. */
    appendCheck({ head, expectedHead, parent, from, to }) {
      const rc = BigInt(ex.b_causal_append_check(u64(head), u64(expectedHead), u64(parent), from, to));
      if (rc < 0n) return { error: ERR[String(rc)] ?? `UNKNOWN_${rc}` };
      return { seq: rc };
    },

    /** 26-char ULID from a ms timestamp and 10 bytes of host-supplied randomness. */
    ulid(timeMs, rand10) {
      let hi = (BigInt(rand10[0]) << 8n) | BigInt(rand10[1]); // 16 random bits ride in hi
      let lo = 0n;
      for (let i = 2; i < 10; i++) lo = (lo << 8n) | BigInt(rand10[i]);
      const ptr = ex.blood_alloc(26, 1);
      try {
        const rc = BigInt(ex.b_causal_ulid(u64(timeMs), u64(hi), u64(lo), ptr, 26));
        if (rc !== 26n) throw new Error(`b_causal_ulid rc=${rc}`);
        return dec.decode(mem().slice(ptr, ptr + 26));
      } finally {
        ex.blood_free(ptr, 26);
      }
    },

    /** Chain hash of one event as 16 hex chars (a u64 does not fit a SQLite INTEGER round-trip here). */
    eventHash({ prev, seq, parent, from, to, ulid, actor }) {
      const u = enc.encode(ulid);
      const a = enc.encode(actor);
      return withBytes(u, (up, ul) =>
        withBytes(a, (ap, al) => {
          const h = BigInt(ex.b_causal_event_hash(u64(prev), u64(seq), u64(parent), from, to, up, ul, ap, al));
          return u64(h).toString(16).padStart(16, '0');
        }),
      );
    },
  };
}

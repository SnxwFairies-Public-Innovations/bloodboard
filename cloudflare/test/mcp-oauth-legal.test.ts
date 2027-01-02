import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

// Register a minimal ESM resolve hook so Node 22 --experimental-strip-types
// resolves extensionless relative imports inside ../src/* (matching Wrangler/Bundler resolution).
const resolveHookSource = `
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export async function resolve(specifier, context, nextResolve) {
  if (
    (specifier.startsWith('./') || specifier.startsWith('../')) &&
    !specifier.endsWith('.ts') &&
    !specifier.endsWith('.js') &&
    !specifier.endsWith('.mjs') &&
    context.parentURL &&
    context.parentURL.includes('/src/')
  ) {
    const candidate = new URL(specifier + '.ts', context.parentURL);
    if (existsSync(fileURLToPath(candidate))) {
      return nextResolve(candidate.href, context);
    }
  }
  return nextResolve(specifier, context);
}
`;
register(`data:text/javascript,${encodeURIComponent(resolveHookSource)}`);

const { default: worker } = await import('../src/index.ts');
const {
  computePkceChallenge,
  randomBase64Url,
  sha256Hex,
  signMcpAccessToken,
  nowSeconds,
} = await import('../src/auth.ts');
const { renderCookieConsentBundle } = await import('../src/legal.ts');

interface Row {
  [key: string]: unknown;
}

class MockD1Database {
  tables = {
    mcp_oauth_clients: [] as Row[],
    mcp_oauth_codes: [] as Row[],
    mcp_oauth_refresh_tokens: [] as Row[],
    mcp_oauth_consents: [] as Row[],
    workspaces: [] as Row[],
    messages: [] as Row[],
    cards: [] as Row[],
    notes: [] as Row[],
    ops_events: [] as Row[],
    standards: [] as Row[],
    projects: [] as Row[],
    bb_approvals: [] as Row[],
    sandbox_runs: [] as Row[],
    bb_api_keys: [] as Row[],
    identities: [] as Row[],
  };
  private msgSeq = 0;
  private opsSeq = 0;
  public identitiesHasWorkspaceColumn = true;

  private likeMatch(value: unknown, pattern: string): boolean {
    if (typeof value !== 'string') return false;
    const lowerVal = value.toLowerCase();
    const unescaped = pattern
      .toLowerCase()
      .replace(/^\s*%|%\s*$/g, '')
      .replace(/\\([%_\\])/g, '$1');
    return lowerVal.includes(unescaped);
  }

  prepare(sql: string) {
    const db = this;
    const norm = sql.replace(/\s+/g, ' ').trim();
    const makeStmt = (params: unknown[]) => ({
      sql: norm,
      params,
      bind(...nextParams: unknown[]) {
        return makeStmt(nextParams);
      },
      async first<T = Row>(): Promise<T | null> {
        const res = await db.execute(norm, params);
        return (res.results[0] as T | undefined) ?? null;
      },
      async all<T = Row>(): Promise<{ results: T[]; success: true; meta: { changes: number } }> {
        const res = await db.execute(norm, params);
        return { results: res.results as T[], success: true, meta: { changes: res.changes } };
      },
      async run(): Promise<{ results: Row[]; success: true; meta: { changes: number } }> {
        const res = await db.execute(norm, params);
        return { results: res.results, success: true, meta: { changes: res.changes } };
      },
    });
    return makeStmt([]);
  }

  async batch(statements: Array<{ run(): Promise<unknown> }>) {
    const out: unknown[] = [];
    for (const stmt of statements) {
      out.push(await stmt.run());
    }
    return out;
  }

  private async execute(sql: string, params: unknown[]): Promise<{ results: Row[]; changes: number }> {
    if (/^CREATE TABLE IF NOT EXISTS /i.test(sql) || /^CREATE INDEX IF NOT EXISTS /i.test(sql)) {
      return { results: [], changes: 0 };
    }

    // workspaces
    if (/^INSERT OR IGNORE INTO workspaces/i.test(sql)) {
      const [id, name, created_at] = params;
      if (!this.tables.workspaces.some((w) => w.id === id)) {
        this.tables.workspaces.push({ id, name, created_at });
        return { results: [], changes: 1 };
      }
      return { results: [], changes: 0 };
    }

    // mcp_oauth_clients
    if (/^INSERT INTO mcp_oauth_clients/i.test(sql)) {
      const [client_id, client_secret_hash, redirect_uris_json, created_at] = params;
      this.tables.mcp_oauth_clients.push({
        client_id,
        client_secret_hash,
        redirect_uris_json,
        created_at,
      });
      return { results: [], changes: 1 };
    }
    if (/FROM mcp_oauth_clients WHERE client_id = \?/i.test(sql)) {
      const row = this.tables.mcp_oauth_clients.find((c) => c.client_id === params[0]);
      return { results: row ? [{ ...row }] : [], changes: 0 };
    }

    // mcp_oauth_consents
    if (/^INSERT INTO mcp_oauth_consents/i.test(sql)) {
      const [csrf_hash, expires_at] = params;
      this.tables.mcp_oauth_consents.push({ csrf_hash, expires_at, consumed_at: null });
      return { results: [], changes: 1 };
    }
    if (/^UPDATE mcp_oauth_consents SET consumed_at = \? WHERE csrf_hash = \? AND consumed_at IS NULL AND expires_at > \?/i.test(sql)) {
      const [consumedAt, csrfHash, now] = params as [number, string, number];
      const row = this.tables.mcp_oauth_consents.find(
        (c) => c.csrf_hash === csrfHash && c.consumed_at === null && Number(c.expires_at) > now,
      );
      if (!row) return { results: [], changes: 0 };
      row.consumed_at = consumedAt;
      return { results: [], changes: 1 };
    }

    // mcp_oauth_codes
    if (/^INSERT INTO mcp_oauth_codes/i.test(sql)) {
      const [code_hash, client_id, redirect_uri, code_challenge, subject_identity_id, scope, expires_at] = params;
      this.tables.mcp_oauth_codes.push({
        code_hash,
        client_id,
        redirect_uri,
        code_challenge,
        subject_identity_id,
        scope,
        expires_at,
        consumed_at: null,
      });
      return { results: [], changes: 1 };
    }
    if (/FROM mcp_oauth_codes WHERE code_hash = \?/i.test(sql)) {
      const row = this.tables.mcp_oauth_codes.find((c) => c.code_hash === params[0]);
      return { results: row ? [{ ...row }] : [], changes: 0 };
    }
    if (/^UPDATE mcp_oauth_codes SET consumed_at = \? WHERE code_hash = \? AND consumed_at IS NULL AND expires_at > \?/i.test(sql)) {
      const [consumedAt, codeHash, now] = params as [number, string, number];
      const row = this.tables.mcp_oauth_codes.find(
        (c) => c.code_hash === codeHash && c.consumed_at === null && Number(c.expires_at) > now,
      );
      if (!row) return { results: [], changes: 0 };
      row.consumed_at = consumedAt;
      return { results: [], changes: 1 };
    }

    // mcp_oauth_refresh_tokens
    if (/^INSERT INTO mcp_oauth_refresh_tokens/i.test(sql)) {
      const [token_hash, family_id, client_id, subject_identity_id, scope, expires_at] = params;
      this.tables.mcp_oauth_refresh_tokens.push({
        token_hash,
        family_id,
        client_id,
        subject_identity_id,
        scope,
        expires_at,
        consumed_at: null,
        revoked_at: null,
      });
      return { results: [], changes: 1 };
    }
    if (/FROM mcp_oauth_refresh_tokens WHERE token_hash = \?/i.test(sql)) {
      const row = this.tables.mcp_oauth_refresh_tokens.find((r) => r.token_hash === params[0]);
      return { results: row ? [{ ...row }] : [], changes: 0 };
    }
    if (/^UPDATE mcp_oauth_refresh_tokens SET revoked_at = \? WHERE family_id = \? AND revoked_at IS NULL/i.test(sql)) {
      const [revokedAt, familyId] = params as [number, string];
      let changes = 0;
      for (const row of this.tables.mcp_oauth_refresh_tokens) {
        if (row.family_id === familyId && row.revoked_at === null) {
          row.revoked_at = revokedAt;
          changes += 1;
        }
      }
      return { results: [], changes };
    }
    if (/^UPDATE mcp_oauth_refresh_tokens SET consumed_at = \? WHERE token_hash = \? AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at > \?/i.test(sql)) {
      const [consumedAt, tokenHash, now] = params as [number, string, number];
      const row = this.tables.mcp_oauth_refresh_tokens.find(
        (r) =>
          r.token_hash === tokenHash &&
          r.consumed_at === null &&
          r.revoked_at === null &&
          Number(r.expires_at) > now,
      );
      if (!row) return { results: [], changes: 0 };
      row.consumed_at = consumedAt;
      return { results: [], changes: 1 };
    }

    // bb_api_keys
    if (/FROM bb_api_keys WHERE key_hash = \?/i.test(sql)) {
      const row = this.tables.bb_api_keys.find((k) => k.key_hash === params[0]);
      return { results: row ? [{ ...row }] : [], changes: 0 };
    }

    // identities
    if (/FROM identities WHERE token_hash = \?/i.test(sql)) {
      if (sql.includes('workspace_id') && !this.identitiesHasWorkspaceColumn) {
        throw new Error('no such column: workspace_id');
      }
      const row = this.tables.identities.find((i) => i.token_hash === params[0]);
      return { results: row ? [{ ...row }] : [], changes: 0 };
    }

    // messages
    if (/^INSERT INTO messages/i.test(sql)) {
      const [id, workspace_id, thread_id, card_id, from_handle, to_handle, command, body, created_at, updated_at] = params;
      this.msgSeq += 1;
      const row: Row = {
        seq: this.msgSeq,
        id,
        workspace_id,
        thread_id: thread_id ?? null,
        card_id: card_id ?? null,
        from_handle,
        to_handle,
        command: command ?? null,
        body,
        status: 'unread',
        created_at,
        updated_at,
      };
      this.tables.messages.push(row);
      return { results: [{ ...row }], changes: 1 };
    }
    if (/^SELECT COUNT\(\*\) AS n FROM messages/i.test(sql)) {
      const ws = params[0];
      let rows = this.tables.messages.filter((m) => m.workspace_id === ws && m.status === 'unread');
      if (sql.includes('to_handle = ?')) {
        rows = rows.filter((m) => m.to_handle === params[1]);
      }
      return { results: [{ n: rows.length }], changes: 0 };
    }
    if (/^SELECT to_handle, COUNT\(\*\) AS unread FROM messages/i.test(sql)) {
      const counts = new Map<string, number>();
      for (const m of this.tables.messages) {
        if (m.workspace_id === params[0] && m.status === 'unread') {
          const to = String(m.to_handle);
          counts.set(to, (counts.get(to) ?? 0) + 1);
        }
      }
      return {
        results: [...counts.entries()].map(([to_handle, unread]) => ({ to_handle, unread })),
        changes: 0,
      };
    }
    if (/^SELECT id FROM messages WHERE workspace_id = \? AND id = \?/i.test(sql)) {
      const row = this.tables.messages.find((m) => m.workspace_id === params[0] && m.id === params[1]);
      return { results: row ? [{ id: row.id }] : [], changes: 0 };
    }
    if (/^UPDATE messages SET status = 'done'/i.test(sql)) {
      const [now, ws] = params as [string, string];
      let changes = 0;
      if (sql.includes('id IN (')) {
        const ids = new Set(params.slice(2).map(String));
        for (const m of this.tables.messages) {
          if (m.workspace_id === ws && ids.has(String(m.id)) && m.status !== 'done') {
            m.status = 'done';
            m.updated_at = now;
            changes += 1;
          }
        }
      } else if (sql.includes('AND id = ?')) {
        const id = params[2];
        for (const m of this.tables.messages) {
          if (m.workspace_id === ws && m.id === id && m.status !== 'done') {
            m.status = 'done';
            m.updated_at = now;
            changes += 1;
          }
        }
      } else if (sql.includes('thread_id = ? AND to_handle = ?')) {
        const [threadId, toHandle] = [params[2], params[3]];
        for (const m of this.tables.messages) {
          if (m.workspace_id === ws && m.thread_id === threadId && m.to_handle === toHandle && m.status !== 'done') {
            m.status = 'done';
            m.updated_at = now;
            changes += 1;
          }
        }
      } else if (sql.includes('thread_id = ?')) {
        const threadId = params[2];
        for (const m of this.tables.messages) {
          if (m.workspace_id === ws && m.thread_id === threadId && m.status !== 'done') {
            m.status = 'done';
            m.updated_at = now;
            changes += 1;
          }
        }
      }
      return { results: [], changes };
    }
    if (/FROM messages WHERE/i.test(sql)) {
      if (sql.includes('from_handle <> ?')) {
        const [ws, threadId, afterSeq, fromHandle] = params as [string, string, number, string];
        const found = this.tables.messages
          .filter(
            (m) =>
              m.workspace_id === ws &&
              m.thread_id === threadId &&
              Number(m.seq) > afterSeq &&
              m.from_handle !== fromHandle,
          )
          .sort((a, b) => Number(a.seq) - Number(b.seq));
        return { results: found.slice(0, 1).map((r) => ({ ...r })), changes: 0 };
      }
      if (sql.includes('body LIKE ?')) {
        const ws = params[0];
        const like = String(params[1]);
        const limit = Number(params[params.length - 1]);
        const found = this.tables.messages
          .filter(
            (m) =>
              m.workspace_id === ws &&
              (this.likeMatch(m.body, like) ||
                this.likeMatch(m.from_handle, like) ||
                this.likeMatch(m.to_handle, like) ||
                this.likeMatch(m.thread_id, like)),
          )
          .sort((a, b) => Number(b.seq) - Number(a.seq))
          .slice(0, limit);
        return { results: found.map((r) => ({ ...r })), changes: 0 };
      }
      let idx = 0;
      const ws = params[idx++];
      let rows = this.tables.messages.filter((m) => m.workspace_id === ws);
      if (sql.includes('to_handle = ?')) {
        const v = params[idx++];
        rows = rows.filter((m) => m.to_handle === v);
      }
      if (sql.includes('from_handle = ?')) {
        const v = params[idx++];
        rows = rows.filter((m) => m.from_handle === v);
      }
      if (sql.includes('thread_id = ?')) {
        const v = params[idx++];
        rows = rows.filter((m) => m.thread_id === v);
      }
      if (sql.includes('card_id = ?')) {
        const v = params[idx++];
        rows = rows.filter((m) => m.card_id === v);
      }
      if (sql.includes("status = 'unread'")) {
        rows = rows.filter((m) => m.status === 'unread');
      }
      if (sql.includes('seq > ?')) {
        const v = Number(params[idx++]);
        rows = rows.filter((m) => Number(m.seq) > v);
      }
      const limit = Number(params[idx]);
      rows = sql.includes('ORDER BY seq ASC')
        ? rows.sort((a, b) => Number(a.seq) - Number(b.seq))
        : rows.sort((a, b) => Number(b.seq) - Number(a.seq));
      return { results: rows.slice(0, limit).map((r) => ({ ...r })), changes: 0 };
    }

    // cards
    if (/FROM cards/i.test(sql)) {
      const ws = params[0];
      if (sql.includes('title LIKE ?')) {
        const like = String(params[1]);
        const limit = Number(params[params.length - 1]);
        return {
          results: this.tables.cards
            .filter(
              (c) =>
                c.workspace_id === ws &&
                (this.likeMatch(c.title, like) ||
                  this.likeMatch(c.description, like) ||
                  this.likeMatch(c.labels, like)),
            )
            .slice(0, limit),
          changes: 0,
        };
      }
      return {
        results: this.tables.cards.filter(
          (c) => c.workspace_id === ws && ['running', 'review', 'blocked'].includes(String(c.status)),
        ),
        changes: 0,
      };
    }

    // notes
    if (/FROM notes/i.test(sql)) {
      const ws = params[0];
      let rows = this.tables.notes.filter((n) => n.workspace_id === ws);
      if (sql.includes('title LIKE ?')) {
        const like = String(params[1]);
        rows = rows.filter(
          (n) =>
            this.likeMatch(n.title, like) ||
            this.likeMatch(n.body, like) ||
            this.likeMatch(n.slug, like) ||
            this.likeMatch(n.category, like) ||
            this.likeMatch(n.tags, like),
        );
      }
      return { results: rows, changes: 0 };
    }

    // standards
    if (/FROM standards/i.test(sql)) {
      const ws = params[0];
      let rows = this.tables.standards.filter((s) => s.workspace_id === ws && s.status === 'active');
      if (sql.includes('title LIKE ?')) {
        const like = String(params[1]);
        rows = rows.filter((s) => this.likeMatch(s.title, like) || this.likeMatch(s.body, like));
      }
      return { results: rows, changes: 0 };
    }

    // ops_events
    if (/^INSERT INTO ops_events/i.test(sql)) {
      this.opsSeq += 1;
      const [workspace_id, id, type, source, payload, resolves, received_at] = params;
      const row = { seq: this.opsSeq, workspace_id, id, type, source, payload, resolves, received_at };
      this.tables.ops_events.push(row);
      return { results: [row], changes: 1 };
    }
    if (/FROM ops_events/i.test(sql)) {
      const ws = params[0];
      let rows = this.tables.ops_events.filter((e) => e.workspace_id === ws);
      if (sql.includes('type LIKE ?')) {
        const like = String(params[1]);
        rows = rows.filter(
          (e) =>
            this.likeMatch(e.type, like) ||
            this.likeMatch(e.payload, like) ||
            this.likeMatch(e.source, like),
        );
      }
      return { results: rows, changes: 0 };
    }

    // projects
    if (/FROM projects/i.test(sql)) {
      const ws = params[0];
      let rows = this.tables.projects.filter((p) => p.workspace_id === ws);
      if (sql.includes('name LIKE ?')) {
        const like = String(params[1]);
        rows = rows.filter(
          (p) =>
            this.likeMatch(p.name, like) ||
            this.likeMatch(p.slug, like) ||
            this.likeMatch(p.repo, like) ||
            this.likeMatch(p.description, like),
        );
      }
      return { results: rows, changes: 0 };
    }

    // sandbox_runs / bb_approvals
    if (/FROM sandbox_runs/i.test(sql)) {
      return {
        results: this.tables.sandbox_runs.filter((r) => r.workspace_id === params[0]),
        changes: 0,
      };
    }
    if (/FROM bb_approvals/i.test(sql)) {
      return {
        results: this.tables.bb_approvals.filter(
          (a) => a.workspace_id === params[0] && a.status === 'pending',
        ),
        changes: 0,
      };
    }

    throw new Error(`Unhandled SQL in MockD1Database: ${sql}`);
  }
}

function createEnv(db: MockD1Database, extra: Record<string, string> = {}) {
  return {
    DB: db as unknown,
    WORKSPACE_ID: 'workspace',
    SESSION_SECRET: 'test-session-secret-0123456789abcdef',
    BLOODBOARD_API_KEY: 'test-master-api-key',
    ALLOWED_EMAILS: 'owner@example.com',
    EXTRA_ALLOWED_EMAILS: 'extra-owner@example.com',
    PUBLIC_SIGNUP_ENABLED: 'true',
    ...extra,
  } as Parameters<typeof worker.fetch>[1];
}

function extractCookieValue(setCookieHeader: string | null, name: string): string | null {
  if (!setCookieHeader) return null;
  const match = new RegExp(`${name}=([^;]+)`).exec(setCookieHeader);
  return match ? `${name}=${match[1]}` : null;
}

function extractCsrfFromHtml(html: string): string {
  const match = /name="csrf"\s+value="([^"]+)"/.exec(html);
  assert.ok(match, 'CSRF hidden input should exist in consent/sign-in HTML');
  return match[1]!;
}

async function rpcCall(
  env: Parameters<typeof worker.fetch>[1],
  token: string,
  method: string,
  params?: Record<string, unknown>,
  origin = 'https://snxwboard.app',
) {
  const req = new Request(`${origin}/mcp`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, ...(params ? { params } : {}) }),
  });
  const res = await worker.fetch(req, env, {} as ExecutionContext);
  const body = (await res.json()) as Record<string, unknown>;
  return { res, body };
}

test('OAuth discovery metadata and 401 WWW-Authenticate on /mcp', async () => {
  const db = new MockD1Database();
  const env = createEnv(db);

  for (const path of ['/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/mcp']) {
    const res = await worker.fetch(new Request(`https://snxwboard.app${path}`), env, {} as ExecutionContext);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), '*');
    const data = (await res.json()) as Record<string, unknown>;
    assert.equal(data.resource, 'https://snxwboard.app/mcp');
    assert.deepEqual(data.authorization_servers, ['https://snxwboard.app']);
    assert.deepEqual(data.bearer_methods_supported, ['header']);
    assert.deepEqual(data.scopes_supported, ['mcp:read', 'mcp:write']);
  }

  const asRes = await worker.fetch(
    new Request('https://snxwboard.app/.well-known/oauth-authorization-server'),
    env,
    {} as ExecutionContext,
  );
  assert.equal(asRes.status, 200);
  const asMeta = (await asRes.json()) as Record<string, unknown>;
  assert.equal(asMeta.issuer, 'https://snxwboard.app');
  assert.equal(asMeta.authorization_endpoint, 'https://snxwboard.app/oauth/mcp/authorize');
  assert.equal(asMeta.token_endpoint, 'https://snxwboard.app/oauth/mcp/token');
  assert.equal(asMeta.registration_endpoint, 'https://snxwboard.app/oauth/mcp/register');
  assert.deepEqual(asMeta.code_challenge_methods_supported, ['S256']);

  const unauthRes = await worker.fetch(
    new Request('https://snxwboard.app/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(unauthRes.status, 401);
  assert.equal(
    unauthRes.headers.get('WWW-Authenticate'),
    'Bearer realm="bloodboard", resource_metadata="https://snxwboard.app/.well-known/oauth-protected-resource"',
  );
});

test('DCR redirect URI allowlist enforcement', async () => {
  const db = new MockD1Database();
  const env = createEnv(db, { MCP_OAUTH_EXTRA_REDIRECT_HOSTS: 'extra.example.com' });

  const register = (redirect_uris: string[]) =>
    worker.fetch(
      new Request('https://snxwboard.app/oauth/mcp/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ redirect_uris }),
      }),
      env,
      {} as ExecutionContext,
    );

  // Accepted official hosts + extra configured host
  const okRes = await register([
    'https://claude.ai/api/mcp/auth_callback',
    'https://chatgpt.com/connector_platform_oauth_redirect',
    'https://gemini.google.com/oauth/callback',
    'https://oauth-redirect.googleusercontent.com/r/bloodboard',
    'https://extra.example.com/callback',
  ]);
  assert.equal(okRes.status, 201);
  const okData = (await okRes.json()) as Record<string, unknown>;
  assert.ok(typeof okData.client_id === 'string');
  assert.equal(okData.client_secret, undefined);

  // Rejected cases
  const badCases = [
    ['http://claude.ai/callback'],
    ['https://claude.ai/*/callback'],
    ['https://evil.example.org/callback'],
    ['https://user:pass@claude.ai/callback'],
    ['https://claude.ai/callback#frag'],
  ];
  for (const uris of badCases) {
    const res = await register(uris);
    assert.equal(res.status, 400, `Expected 400 for ${JSON.stringify(uris)}`);
  }
});

test('Full OAuth 2.1 PKCE flow, replay protection, and refresh family revocation', async () => {
  const db = new MockD1Database();
  const env = createEnv(db);
  const redirectUri = 'https://claude.ai/api/mcp/auth_callback';

  // Register confidential client to verify client_secret_basic
  const regRes = await worker.fetch(
    new Request('https://snxwboard.app/oauth/mcp/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        redirect_uris: [redirectUri],
        token_endpoint_auth_method: 'client_secret_basic',
      }),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(regRes.status, 201);
  const client = (await regRes.json()) as { client_id: string; client_secret: string };
  assert.ok(client.client_secret);

  const verifier = randomBase64Url(32);
  const challenge = await computePkceChallenge(verifier);
  const authUrl = new URL('https://snxwboard.app/oauth/mcp/authorize');
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('client_id', client.client_id);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('code_challenge', challenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('state', 'state-123456');
  authUrl.searchParams.set('scope', 'mcp:read mcp:write');

  const getAuth = await worker.fetch(new Request(authUrl.toString()), env, {} as ExecutionContext);
  assert.equal(getAuth.status, 200);
  const csp = getAuth.headers.get('Content-Security-Policy') ?? '';
  const formActionDirective = csp
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('form-action '));
  assert.ok(formActionDirective, 'Expected form-action directive in Content-Security-Policy');
  const formActionSources = formActionDirective.split(/\s+/).slice(1);
  assert.ok(
    formActionSources.includes('https://claude.ai'),
    `Expected https://claude.ai in form-action, got: ${formActionDirective}`,
  );
  for (const unrelatedOrigin of ['https://chatgpt.com', 'https://oauth-redirect.googleusercontent.com', 'https://evil.example.org']) {
    assert.ok(
      !formActionSources.includes(unrelatedOrigin),
      `Did not expect unrelated origin ${unrelatedOrigin} in form-action: ${formActionDirective}`,
    );
  }
  const reqCookie = extractCookieValue(getAuth.headers.get('Set-Cookie'), 'bb_mcp_oauth_req');
  assert.ok(reqCookie);
  const html = await getAuth.text();
  assert.ok(html.includes('Or authorize with API key'));
  const csrf = extractCsrfFromHtml(html);

  // Approve using API key fallback + custom handle
  const postAuth = await worker.fetch(
    new Request('https://snxwboard.app/oauth/mcp/authorize', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: reqCookie!,
      },
      body: new URLSearchParams({
        csrf,
        decision: 'approve',
        api_token: 'test-master-api-key',
        handle: 'Claude-Duet',
      }).toString(),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(postAuth.status, 302);
  const loc = new URL(postAuth.headers.get('Location')!);
  assert.equal(loc.origin, 'https://claude.ai');
  assert.equal(loc.searchParams.get('state'), 'state-123456');
  const code = loc.searchParams.get('code')!;
  assert.ok(code);

  const basicHeader = `Basic ${btoa(`${client.client_id}:${client.client_secret}`)}`;

  // Wrong code_verifier must be rejected
  const wrongPkce = await worker.fetch(
    new Request('https://snxwboard.app/oauth/mcp/token', {
      method: 'POST',
      headers: {
        Authorization: basicHeader,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        code_verifier: randomBase64Url(32),
      }).toString(),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(wrongPkce.status, 400);

  // Correct code_verifier succeeds
  const tokRes = await worker.fetch(
    new Request('https://snxwboard.app/oauth/mcp/token', {
      method: 'POST',
      headers: {
        Authorization: basicHeader,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        code_verifier: verifier,
      }).toString(),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(tokRes.status, 200);
  const tok = (await tokRes.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    scope: string;
  };
  assert.ok(tok.access_token.startsWith('bb_mcp_'));
  assert.equal(tok.expires_in, 3600);
  assert.equal(tok.scope, 'mcp:read mcp:write');

  // Replaying same auth code fails
  const replayCode = await worker.fetch(
    new Request('https://snxwboard.app/oauth/mcp/token', {
      method: 'POST',
      headers: {
        Authorization: basicHeader,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        code_verifier: verifier,
      }).toString(),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(replayCode.status, 400);

  // Rotate refresh token
  const rotRes = await worker.fetch(
    new Request('https://snxwboard.app/oauth/mcp/token', {
      method: 'POST',
      headers: {
        Authorization: basicHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'refresh_token',
        refresh_token: tok.refresh_token,
      }),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(rotRes.status, 200);
  const rot = (await rotRes.json()) as { access_token: string; refresh_token: string };
  assert.notEqual(rot.refresh_token, tok.refresh_token);

  // Reuse old refresh token -> triggers family revocation
  const reuseRes = await worker.fetch(
    new Request('https://snxwboard.app/oauth/mcp/token', {
      method: 'POST',
      headers: {
        Authorization: basicHeader,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: tok.refresh_token,
      }).toString(),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(reuseRes.status, 400);

  // The rotated refresh token from the SAME family must now also be revoked!
  const afterRevoke = await worker.fetch(
    new Request('https://snxwboard.app/oauth/mcp/token', {
      method: 'POST',
      headers: {
        Authorization: basicHeader,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: rot.refresh_token,
      }).toString(),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(afterRevoke.status, 400);
});

test('MCP tools/list annotations, serverInfo, and mcp:read scope enforcement', async () => {
  const db = new MockD1Database();
  const env = createEnv(db);

  const init = await rpcCall(env, 'test-master-api-key', 'initialize');
  assert.equal(init.res.status, 200);
  const initResult = init.body.result as { serverInfo: { name: string; version: string } };
  assert.equal(initResult.serverInfo.name, 'bloodboard');
  assert.equal(initResult.serverInfo.version, '0.2.0');

  const list = await rpcCall(env, 'test-master-api-key', 'tools/list');
  assert.equal(list.res.status, 200);
  const tools = (list.body.result as { tools: Array<{ name: string; title?: string; annotations?: Record<string, unknown> }> }).tools;
  assert.ok(tools.length >= 25);
  for (const tool of tools) {
    assert.ok(typeof tool.title === 'string' && tool.title.trim().length > 0, `Tool ${tool.name} missing title`);
    assert.equal(typeof tool.annotations?.readOnlyHint, 'boolean', `Tool ${tool.name} missing readOnlyHint`);
    assert.equal(typeof tool.annotations?.destructiveHint, 'boolean', `Tool ${tool.name} missing destructiveHint`);
    assert.equal(typeof tool.annotations?.idempotentHint, 'boolean', `Tool ${tool.name} missing idempotentHint`);
    assert.equal(typeof tool.annotations?.openWorldHint, 'boolean', `Tool ${tool.name} missing openWorldHint`);
  }

  // Create read-only OAuth access token
  const readOnlyToken = await signMcpAccessToken(
    {
      v: 1,
      typ: 'mcp_access',
      sub: 'user:readonly',
      email: 'reader@example.com',
      name: 'Reader',
      handle: '@reader',
      workspaceId: 'workspace',
      isOwnerWorkspace: true,
      scope: 'mcp:read',
      clientId: 'bb_client_test',
      exp: nowSeconds() + 3600,
    },
    'test-session-secret-0123456789abcdef',
  );

  // Read-only tools succeed
  const okRead = await rpcCall(env, readOnlyToken, 'tools/call', { name: 'read_messages', arguments: {} });
  assert.equal(okRead.res.status, 200);
  assert.equal((okRead.body.result as { isError: boolean }).isError, false);

  const okRunning = await rpcCall(env, readOnlyToken, 'tools/call', { name: 'whats_running', arguments: {} });
  assert.equal(okRunning.res.status, 200);

  // Write/destructive tools rejected with -32003 / HTTP 403
  for (const deniedTool of ['post_message', 'delete_document', 'ask_supervisor']) {
    const denied = await rpcCall(env, readOnlyToken, 'tools/call', {
      name: deniedTool,
      arguments: { to_handle: '@supervisor', body: 'hi', message: 'hi', id: 'doc_1' },
    });
    assert.equal(denied.res.status, 403, `Expected 403 for ${deniedTool}`);
    const err = denied.body.error as { code: number; message: string };
    assert.equal(err.code, -32003);
    assert.match(err.message, /mcp:write/i);
  }
});

test('Agent bus tools, REST /v1/messages, search_workspace, and identities.token_hash auth', async () => {
  const db = new MockD1Database();
  const env = createEnv(db);

  // Seed legacy identity token (without workspace_id column to also test fallback!)
  const rawIdentityToken = 'snxw_test_codex_token';
  const tokenHash = await sha256Hex(rawIdentityToken);
  db.identitiesHasWorkspaceColumn = false;
  db.tables.identities.push({
    id: 'id_codex',
    handle: 'codex',
    email: 'codex@example.com',
    display_name: 'Codex Agent',
    role: 'agent',
  });
  db.tables.identities[0]!.token_hash = tokenHash;

  // Seed searchable rows across tables
  db.tables.cards.push({ id: 'card_1', workspace_id: 'workspace', title: 'Alpha Launch Checklist', description: 'Ready', status: 'running', priority: 'high', labels: '["alpha"]' });
  db.tables.notes.push({ id: 'note_1', workspace_id: 'workspace', slug: 'alpha-spec', title: 'Alpha Architecture', body: 'Details', category: 'spec', tags: '["alpha"]' });
  db.tables.standards.push({ id: 'std_1', workspace_id: 'workspace', title: 'Alpha Security Standard', body: 'Strict checks', status: 'active' });
  db.tables.projects.push({ id: 'proj_1', workspace_id: 'workspace', slug: 'alpha', name: 'Alpha Project', repo: 'snxw/alpha', description: 'Control plane' });
  db.tables.ops_events.push({ seq: 1, id: 'ev_1', workspace_id: 'workspace', type: 'merged', source: 'ci', payload: JSON.stringify({ title: 'Alpha PR merged' }), resolves: null, received_at: new Date().toISOString() });

  // Authenticate with identities.token_hash & post_message
  const postRes = await rpcCall(env, rawIdentityToken, 'tools/call', {
    name: 'post_message',
    arguments: { to_handle: '@supervisor', body: 'Alpha status update', thread_id: 'thr_alpha' },
  });
  assert.equal(postRes.res.status, 200);
  const posted = (postRes.body.result as { structuredContent: Record<string, unknown> }).structuredContent;
  assert.equal(posted.ok, true);
  assert.equal(posted.thread_id, 'thr_alpha');
  assert.equal(posted.from_handle, '@codex');
  assert.equal(posted.to_handle, '@supervisor');

  // read_messages
  const readRes = await rpcCall(env, 'test-master-api-key', 'tools/call', {
    name: 'read_messages',
    arguments: { to_handle: '@supervisor', unread_only: true },
  });
  const readData = (readRes.body.result as { structuredContent: { messages: Row[]; unread_count: number } }).structuredContent;
  assert.equal(readData.unread_count, 1);
  assert.equal(readData.messages.length, 1);

  // ask_supervisor queued fallback (wait_seconds: 0)
  const queuedRes = await rpcCall(env, rawIdentityToken, 'tools/call', {
    name: 'ask_supervisor',
    arguments: { message: 'Need approval for release', wait_seconds: 0 },
  });
  const queued = (queuedRes.body.result as { structuredContent: Record<string, unknown> }).structuredContent;
  assert.equal(queued.status, 'queued');
  assert.ok(String(queued.thread_id).startsWith('thr_'));

  // ask_supervisor immediate reply
  const replyThread = 'thr_immediate_reply';
  setTimeout(() => {
    db.tables.messages.push({
      seq: 999,
      id: 'msg_sup_reply',
      workspace_id: 'workspace',
      thread_id: replyThread,
      card_id: null,
      from_handle: '@supervisor',
      to_handle: '@codex',
      command: null,
      body: 'Approved!',
      status: 'unread',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }, 50);
  const repliedRes = await rpcCall(env, rawIdentityToken, 'tools/call', {
    name: 'ask_supervisor',
    arguments: { message: 'Can I ship?', thread_id: replyThread, wait_seconds: 3 },
  });
  const replied = (repliedRes.body.result as { structuredContent: { status: string; reply: { body: string } } }).structuredContent;
  assert.equal(replied.status, 'replied');
  assert.equal(replied.reply.body, 'Approved!');

  // ack_messages
  const ackRes = await rpcCall(env, 'test-master-api-key', 'tools/call', {
    name: 'ack_messages',
    arguments: { message_ids: [String(posted.id)] },
  });
  const ackData = (ackRes.body.result as { structuredContent: { ok: boolean; acknowledged_count: number } }).structuredContent;
  assert.equal(ackData.ok, true);
  assert.equal(ackData.acknowledged_count, 1);

  // search_workspace across all 6 tables
  const searchRes = await rpcCall(env, 'test-master-api-key', 'tools/call', {
    name: 'search_workspace',
    arguments: { query: 'Alpha' },
  });
  const searchData = (searchRes.body.result as { structuredContent: Record<string, unknown> }).structuredContent;
  assert.equal((searchData.cards as Row[]).length, 1);
  assert.equal((searchData.documents as Row[]).length, 1);
  assert.equal((searchData.standards as Row[]).length, 1);
  assert.equal((searchData.projects as Row[]).length, 1);
  assert.equal((searchData.ops_events as Row[]).length, 1);
  assert.equal((searchData.messages as Row[]).length, 1);

  // REST /v1/messages and /v1/messages/:id/ack
  const restPost = await worker.fetch(
    new Request('https://snxwboard.app/v1/messages', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${rawIdentityToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ to_handle: '@gemini', body: 'Hello from REST' }),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(restPost.status, 201);
  const restMsg = (await restPost.json()) as { ok: boolean; id: string };
  assert.equal(restMsg.ok, true);

  const restGet = await worker.fetch(
    new Request('https://snxwboard.app/v1/messages?to_handle=@gemini&unread_only=true', {
      headers: { Authorization: 'Bearer test-master-api-key' },
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(restGet.status, 200);
  const restList = (await restGet.json()) as { messages: Row[]; unread_count: number };
  assert.equal(restList.unread_count, 1);

  const restAck = await worker.fetch(
    new Request(`https://snxwboard.app/v1/messages/${restMsg.id}/ack`, {
      method: 'POST',
      headers: { Authorization: 'Bearer test-master-api-key' },
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(restAck.status, 200);
  const restAckJson = (await restAck.json()) as { ok: boolean; status: string };
  assert.equal(restAckJson.ok, true);
  assert.equal(restAckJson.status, 'done');
});

test('Legal pages return 200 with DPDP/trademark disclosures and first-party cookie banner', async () => {
  const db = new MockD1Database();
  const env = createEnv(db);

  const privacyRes = await worker.fetch(new Request('https://snxwboard.app/privacy'), env, {} as ExecutionContext);
  assert.equal(privacyRes.status, 200);
  assert.equal(privacyRes.headers.get('Cache-Control'), 'public, max-age=300');
  assert.equal(privacyRes.headers.get('Vary'), null);
  const privacyHtml = await privacyRes.text();
  assert.ok(privacyHtml.includes('id="analytics-cookies"'));
  assert.ok(privacyHtml.includes('SnxwFairies Innovations Private Limited'));
  assert.ok(privacyHtml.includes('DPDP Act, 2023'));
  assert.ok(privacyHtml.includes('Tanishq Khandelwal'));
  assert.ok(privacyHtml.includes('grievance@snxwfairies.com'));
  assert.ok(privacyHtml.includes('Cloudflare&reg;'));
  assert.ok(privacyHtml.includes('GitHub&reg;'));
  assert.ok(privacyHtml.includes('Google&trade;'));
  assert.ok(privacyHtml.includes('Vercel&reg;'));
  assert.ok(privacyHtml.includes('All third-party product names, logos, and trademarks are the property of their respective owners'));

  const termsRes = await worker.fetch(new Request('https://snxwboard.app/terms'), env, {} as ExecutionContext);
  assert.equal(termsRes.status, 200);
  assert.equal(termsRes.headers.get('Cache-Control'), 'public, max-age=300');
  const termsHtml = await termsRes.text();
  assert.ok(termsHtml.includes('MIT License'));

  const supportRes = await worker.fetch(new Request('https://snxwboard.app/support'), env, {} as ExecutionContext);
  assert.equal(supportRes.status, 200);
  const supportHtml = await supportRes.text();
  assert.ok(supportHtml.includes('support@snxwfairies.com'));
  const endpointMatch = /Hosted MCP Endpoint:\s*<code>([^<]+)<\/code>/.exec(supportHtml);
  assert.ok(endpointMatch?.[1], 'Expected hosted MCP endpoint inside <code> element');
  const endpointUrl = new URL(endpointMatch[1]);
  assert.equal(endpointUrl.origin, 'https://snxwboard.app');
  assert.equal(endpointUrl.pathname, '/mcp');
  const hrefMatches = Array.from(supportHtml.matchAll(/href="([^"]+)"/g), (m) => m[1]);
  const parsedLinks = hrefMatches.flatMap((raw) => {
    try {
      return [new URL(raw, 'https://snxwboard.app')];
    } catch {
      return [];
    }
  });
  assert.ok(
    parsedLinks.some(
      (url) =>
        url.origin === 'https://github.com' &&
        url.pathname === '/SnxwFairies-Public-Innovations/bloodboard/issues',
    ),
    'Expected exact GitHub issues link in support page',
  );

  // Zero third-party vendor names inside the Your Cookie Choices banner bundle!
  const bundle = renderCookieConsentBundle();
  const combinedBanner = `${bundle.css}\n${bundle.html}\n${bundle.script}`;
  assert.ok(bundle.html.includes('BloodBoard by SnxwFairies'));
  assert.ok(bundle.html.includes('Your Cookie Choices'));
  assert.ok(bundle.html.includes('/privacy#analytics-cookies'));
  assert.ok(bundle.html.includes('Accept All'));
  assert.ok(bundle.html.includes('Essential Only'));
  assert.ok(bundle.html.includes('Manage Cookies'));
  assert.ok(bundle.script.includes('bloodboard_cookie_consent_v1'));

  const forbiddenVendors = ['google', 'ga4', 'cloudflare', 'meta', 'facebook', 'github', 'vercel', 'openai', 'anthropic'];
  const lowerBanner = combinedBanner.toLowerCase();
  for (const vendor of forbiddenVendors) {
    assert.ok(!lowerBanner.includes(vendor), `Cookie banner must not mention third-party vendor: ${vendor}`);
  }

  // Main SPA page also includes the banner and footer links
  const appRes = await worker.fetch(new Request('https://snxwboard.app/'), env, {} as ExecutionContext);
  assert.equal(appRes.status, 200);
  const appHtml = await appRes.text();
  assert.ok(appHtml.includes('BloodBoard — by SnxwFairies'));
  assert.ok(appHtml.includes('Your Cookie Choices'));
  assert.ok(appHtml.includes('data-bb-open-cookies'));
  assert.ok(appHtml.includes('/privacy'));
  assert.ok(appHtml.includes('/terms'));
  assert.ok(appHtml.includes('/support'));
});

test('POST /oauth/mcp/authorize rejects bb_mcp_ access tokens submitted via api_token fallback', async () => {
  const db = new MockD1Database();
  const env = createEnv(db);
  const redirectUri = 'https://claude.ai/api/mcp/auth_callback';

  const regRes = await worker.fetch(
    new Request('https://snxwboard.app/oauth/mcp/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ redirect_uris: [redirectUri] }),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(regRes.status, 201);
  const client = (await regRes.json()) as { client_id: string };

  const verifier = randomBase64Url(32);
  const challenge = await computePkceChallenge(verifier);
  const authUrl = new URL('https://snxwboard.app/oauth/mcp/authorize');
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('client_id', client.client_id);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('code_challenge', challenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('state', 'state-mcp-token-reject');
  authUrl.searchParams.set('scope', 'mcp:read mcp:write');

  const getAuth = await worker.fetch(new Request(authUrl.toString()), env, {} as ExecutionContext);
  assert.equal(getAuth.status, 200);
  const reqCookie = extractCookieValue(getAuth.headers.get('Set-Cookie'), 'bb_mcp_oauth_req');
  assert.ok(reqCookie);
  const csrf = extractCsrfFromHtml(await getAuth.text());

  const readOnlyMcpToken = await signMcpAccessToken(
    {
      v: 1,
      typ: 'mcp_access',
      sub: 'user:readonly',
      email: 'reader@example.com',
      name: 'Reader',
      handle: '@reader',
      workspaceId: 'workspace',
      isOwnerWorkspace: true,
      scope: 'mcp:read',
      clientId: client.client_id,
      exp: nowSeconds() + 3600,
    },
    'test-session-secret-0123456789abcdef',
  );
  const fullScopeMcpToken = await signMcpAccessToken(
    {
      v: 1,
      typ: 'mcp_access',
      sub: 'user:writer',
      email: 'writer@example.com',
      name: 'Writer',
      handle: '@writer',
      workspaceId: 'workspace',
      isOwnerWorkspace: true,
      scope: 'mcp:read mcp:write',
      clientId: client.client_id,
      exp: nowSeconds() + 3600,
    },
    'test-session-secret-0123456789abcdef',
  );

  for (const token of [readOnlyMcpToken, fullScopeMcpToken]) {
    const postAuth = await worker.fetch(
      new Request('https://snxwboard.app/oauth/mcp/authorize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Cookie: reqCookie!,
        },
        body: new URLSearchParams({
          csrf,
          decision: 'approve',
          api_token: token,
        }).toString(),
      }),
      env,
      {} as ExecutionContext,
    );
    assert.equal(postAuth.status, 403);
    assert.equal(postAuth.headers.get('Location'), null);
    const body = await postAuth.text();
    assert.match(body, /MCP access tokens cannot be used/i);
    assert.equal(db.tables.mcp_oauth_codes.length, 0);
  }
});

test('Observer identity tokens are read-only on MCP and cannot approve mcp:write OAuth consent', async () => {
  const db = new MockD1Database();
  const env = createEnv(db);

  const rawObserverToken = 'snxw_test_observer_token';
  db.tables.identities.push({
    id: 'id_observer',
    handle: 'watcher',
    email: 'watcher@example.com',
    display_name: 'Observer Agent',
    role: 'observer',
    workspace_id: 'workspace',
    token_hash: await sha256Hex(rawObserverToken),
  });

  // Read-only MCP tools succeed
  const readRes = await rpcCall(env, rawObserverToken, 'tools/call', { name: 'read_messages', arguments: {} });
  assert.equal(readRes.res.status, 200);
  assert.equal((readRes.body.result as { isError: boolean }).isError, false);

  const runningRes = await rpcCall(env, rawObserverToken, 'tools/call', { name: 'whats_running', arguments: {} });
  assert.equal(runningRes.res.status, 200);
  assert.equal((runningRes.body.result as { isError: boolean }).isError, false);

  // Write MCP tool is rejected with HTTP 403 / JSON-RPC -32003
  const postRes = await rpcCall(env, rawObserverToken, 'tools/call', {
    name: 'post_message',
    arguments: { to_handle: '@supervisor', body: 'Should be blocked' },
  });
  assert.equal(postRes.res.status, 403);
  const err = postRes.body.error as { code: number; message: string };
  assert.equal(err.code, -32003);
  assert.match(err.message, /mcp:write/i);

  // Observer token cannot approve an OAuth request that asks for mcp:write
  const redirectUri = 'https://claude.ai/api/mcp/auth_callback';
  const regRes = await worker.fetch(
    new Request('https://snxwboard.app/oauth/mcp/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ redirect_uris: [redirectUri] }),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(regRes.status, 201);
  const client = (await regRes.json()) as { client_id: string };

  const verifier = randomBase64Url(32);
  const challenge = await computePkceChallenge(verifier);
  const authUrl = new URL('https://snxwboard.app/oauth/mcp/authorize');
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('client_id', client.client_id);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('code_challenge', challenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('state', 'state-observer-write');
  authUrl.searchParams.set('scope', 'mcp:read mcp:write');

  const getAuth = await worker.fetch(new Request(authUrl.toString()), env, {} as ExecutionContext);
  assert.equal(getAuth.status, 200);
  const reqCookie = extractCookieValue(getAuth.headers.get('Set-Cookie'), 'bb_mcp_oauth_req');
  assert.ok(reqCookie);
  const csrf = extractCsrfFromHtml(await getAuth.text());

  const deniedConsent = await worker.fetch(
    new Request('https://snxwboard.app/oauth/mcp/authorize', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: reqCookie!,
      },
      body: new URLSearchParams({
        csrf,
        decision: 'approve',
        api_token: rawObserverToken,
      }).toString(),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(deniedConsent.status, 403);
  assert.equal(deniedConsent.headers.get('Location'), null);
  const consentBody = await deniedConsent.text();
  assert.match(consentBody, /Insufficient permissions/i);
  assert.equal(db.tables.mcp_oauth_codes.length, 0);
});


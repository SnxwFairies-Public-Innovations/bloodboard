// OAuth 2.1 + PKCE (S256) + RFC 7591 Dynamic Client Registration for BloodBoard MCP.
// Supports official Claude, ChatGPT/Codex, and Gemini MCP connectors.

import type { D1Database } from '@cloudflare/workers-types';
import { trimTrailingChar } from './string-trim';
import {
  type AuthEnv,
  type AuthUser,
  MCP_ACCESS_TOKEN_PREFIX,
  authenticateRequest,
  authenticateSessionCookie,
  computePkceChallenge,
  getCookie,
  getOwnerWorkspaceId,
  getProvidersStatus,
  getSessionSecret,
  nowSeconds,
  randomBase64Url,
  sha256Hex,
  signMcpAccessToken,
  signToken,
  timingSafeStringEqual,
  verifyToken,
} from './auth';

export interface McpOAuthEnv extends AuthEnv {
  DB: D1Database;
}

const DEFAULT_REDIRECT_HOSTS = new Set<string>([
  'claude.ai',
  'claude.com',
  'chatgpt.com',
  'chat.openai.com',
  'platform.openai.com',
  'gemini.google.com',
  'oauth-redirect.googleusercontent.com',
  'oauth.googleusercontent.com',
  'vertexaisearch.cloud.google.com',
  'business.gemini.google',
]);

const SUPPORTED_SCOPES = ['mcp:read', 'mcp:write'] as const;
const SUPPORTED_SCOPE_SET = new Set<string>(SUPPORTED_SCOPES);
const SUPPORTED_AUTH_METHODS = new Set<string>(['none', 'client_secret_post', 'client_secret_basic']);

const OAUTH_REQ_COOKIE = 'bb_mcp_oauth_req';
const OAUTH_REQ_SIGNING_PREFIX = 'bb-mcp-oauth-req-v1:';
const OAUTH_REQ_TTL_SECONDS = 10 * 60; // 10 minutes
const AUTH_CODE_TTL_SECONDS = 5 * 60; // 5 minutes
const ACCESS_TOKEN_TTL_SECONDS = 3600; // 1 hour
const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days
const MAX_REDIRECT_URIS = 20;

const PKCE_CHALLENGE_RE = /^[A-Za-z0-9_-]{43,128}$/;
const PKCE_VERIFIER_RE = /^[A-Za-z0-9._~-]{43,128}$/;
const HANDLE_RE = /^@?([a-z0-9][a-z0-9._-]{0,31})$/i;

const OAUTH_TABLES_INIT = new WeakMap<D1Database, Promise<void>>();

interface PendingOAuthRequest {
  v: 1;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: 'S256';
  state: string;
  scope: string;
  csrf: string;
  exp: number;
}

interface StoredSubject {
  id: string;
  email: string;
  name: string;
  handle?: string;
  workspaceId: string;
  isOwnerWorkspace: boolean;
  role?: string;
}

interface OAuthClientRow {
  client_id: string;
  client_secret_hash: string | null;
  redirect_uris_json: string;
  created_at: string;
}

interface OAuthCodeRow {
  code_hash: string;
  client_id: string;
  redirect_uri: string;
  code_challenge: string;
  subject_identity_id: string;
  scope: string;
  expires_at: number;
  consumed_at: number | null;
}

interface OAuthRefreshRow {
  token_hash: string;
  family_id: string;
  client_id: string;
  subject_identity_id: string;
  scope: string;
  expires_at: number;
  consumed_at: number | null;
  revoked_at: number | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHandle(raw: string | null | undefined): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const match = HANDLE_RE.exec(trimmed);
  if (!match) return undefined;
  return `@${match[1]!.toLowerCase()}`;
}

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

function oauthJson(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Pragma': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(),
      ...extraHeaders,
    },
  });
}

function oauthError(
  error: string,
  description: string,
  status = 400,
  extraHeaders?: Record<string, string>,
): Response {
  return oauthJson({ error, error_description: description }, status, extraHeaders);
}

function normalizeAllowedFormActionOrigin(raw?: string): string | null {
  if (!raw || /[\s;]/.test(raw)) return null;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.origin === 'null' || parsed.username || parsed.password) {
    return null;
  }
  if (/[\s;]/.test(parsed.origin)) return null;
  return parsed.origin;
}

function htmlResponse(
  html: string,
  status = 200,
  setCookies?: string[],
  allowedFormActionOrigin?: string,
): Response {
  const safeFormActionOrigin = normalizeAllowedFormActionOrigin(allowedFormActionOrigin);
  const formAction = safeFormActionOrigin
    ? `form-action 'self' https://github.com https://accounts.google.com https://vercel.com ${safeFormActionOrigin}`
    : "form-action 'self' https://github.com https://accounts.google.com https://vercel.com";
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'Pragma': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Content-Type': 'text/html; charset=utf-8',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Content-Security-Policy':
      `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; ${formAction}`,
  });
  if (setCookies) {
    for (const cookie of setCookies) {
      headers.append('Set-Cookie', cookie);
    }
  }
  return new Response(html, { status, headers });
}

function buildPendingCookie(value: string): string {
  return `${OAUTH_REQ_COOKIE}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/oauth/mcp; Max-Age=${OAUTH_REQ_TTL_SECONDS}`;
}

function clearPendingCookie(): string {
  return `${OAUTH_REQ_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/oauth/mcp; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

function ensureOAuthTables(db: D1Database): Promise<void> {
  const existing = OAUTH_TABLES_INIT.get(db);
  if (existing) return existing;
  const promise = db
    .batch([
      db.prepare(
        `CREATE TABLE IF NOT EXISTS mcp_oauth_clients (
           client_id TEXT PRIMARY KEY,
           client_secret_hash TEXT,
           redirect_uris_json TEXT NOT NULL,
           created_at TEXT NOT NULL
         )`,
      ),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS mcp_oauth_codes (
           code_hash TEXT PRIMARY KEY,
           client_id TEXT NOT NULL,
           redirect_uri TEXT NOT NULL,
           code_challenge TEXT NOT NULL,
           subject_identity_id TEXT NOT NULL,
           scope TEXT NOT NULL,
           expires_at INTEGER NOT NULL,
           consumed_at INTEGER
         )`,
      ),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS mcp_oauth_refresh_tokens (
           token_hash TEXT PRIMARY KEY,
           family_id TEXT NOT NULL,
           client_id TEXT NOT NULL,
           subject_identity_id TEXT NOT NULL,
           scope TEXT NOT NULL,
           expires_at INTEGER NOT NULL,
           consumed_at INTEGER,
           revoked_at INTEGER
         )`,
      ),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS mcp_oauth_consents (
           csrf_hash TEXT PRIMARY KEY,
           expires_at INTEGER NOT NULL,
           consumed_at INTEGER
         )`,
      ),
    ])
    .then(() => undefined)
    .catch((err: unknown) => {
      OAUTH_TABLES_INIT.delete(db);
      throw err;
    });
  OAUTH_TABLES_INIT.set(db, promise);
  return promise;
}

function getAllowedRedirectHosts(env: AuthEnv): Set<string> {
  const allowed = new Set<string>(DEFAULT_REDIRECT_HOSTS);
  const extra = env.MCP_OAUTH_EXTRA_REDIRECT_HOSTS;
  if (extra) {
    for (const part of extra.split(',')) {
      const host = part.trim().toLowerCase();
      if (host.length > 0 && !host.includes('*') && !host.includes('/')) {
        allowed.add(host);
      }
    }
  }
  return allowed;
}

export function validateRedirectUri(raw: unknown, env: AuthEnv): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  if (trimmed.includes('*') || trimmed.includes('#')) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (parsed.hash) return null;

  const hostname = parsed.hostname.toLowerCase();
  if (!getAllowedRedirectHosts(env).has(hostname)) return null;

  return parsed.toString();
}

function normalizeScope(raw: string | null | undefined): string | null {
  if (raw === null || raw === undefined || raw.trim().length === 0) {
    return 'mcp:read mcp:write';
  }
  const tokens = raw
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 0);
  if (tokens.length === 0) return 'mcp:read mcp:write';
  const unique: string[] = [];
  for (const token of tokens) {
    if (!SUPPORTED_SCOPE_SET.has(token)) return null;
    if (!unique.includes(token)) unique.push(token);
  }
  return unique.join(' ');
}

function isValidPendingRequest(value: unknown): value is PendingOAuthRequest {
  if (!isRecord(value)) return false;
  if (value.v !== 1) return false;
  if (typeof value.clientId !== 'string' || value.clientId.length === 0) return false;
  if (typeof value.redirectUri !== 'string' || value.redirectUri.length === 0) return false;
  if (typeof value.codeChallenge !== 'string' || !PKCE_CHALLENGE_RE.test(value.codeChallenge)) return false;
  if (value.codeChallengeMethod !== 'S256') return false;
  if (typeof value.state !== 'string' || value.state.length === 0 || value.state.length > 1024) return false;
  if (typeof value.scope !== 'string' || value.scope.length === 0) return false;
  if (typeof value.csrf !== 'string' || value.csrf.length < 16) return false;
  if (typeof value.exp !== 'number' || !Number.isFinite(value.exp)) return false;
  return true;
}

function parseRedirectUrisJson(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

function encodeSubject(user: AuthUser, handle?: string): string {
  const subject: StoredSubject = {
    id: user.id,
    email: user.email,
    name: user.name,
    workspaceId: user.workspaceId,
    isOwnerWorkspace: user.isOwnerWorkspace,
  };
  const finalHandle = sanitizeHandle(handle) ?? sanitizeHandle(user.handle);
  if (finalHandle) subject.handle = finalHandle;
  if (user.role) subject.role = user.role;
  return JSON.stringify(subject);
}

function decodeSubject(raw: string, env: AuthEnv): StoredSubject | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (isRecord(parsed) && typeof parsed.id === 'string' && typeof parsed.workspaceId === 'string') {
      const subject: StoredSubject = {
        id: parsed.id,
        email: typeof parsed.email === 'string' ? parsed.email : 'agent@bloodboard.local',
        name: typeof parsed.name === 'string' && parsed.name.length > 0 ? parsed.name : parsed.id,
        workspaceId: parsed.workspaceId,
        isOwnerWorkspace: Boolean(parsed.isOwnerWorkspace),
      };
      const handle = sanitizeHandle(typeof parsed.handle === 'string' ? parsed.handle : undefined);
      if (handle) subject.handle = handle;
      if (typeof parsed.role === 'string' && parsed.role.length > 0) subject.role = parsed.role;
      return subject;
    }
  } catch {
    // Fallback for plain string subject identifiers
  }
  const id = raw.trim();
  if (!id) return null;
  const ownerWs = getOwnerWorkspaceId(env);
  return {
    id,
    email: 'agent@bloodboard.local',
    name: id,
    workspaceId: ownerWs,
    isOwnerWorkspace: true,
  };
}

function redirectWithParams(baseUri: string, params: Record<string, string>, clearCookie = false): Response {
  const target = new URL(baseUri);
  for (const [key, value] of Object.entries(params)) {
    target.searchParams.set(key, value);
  }
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    Location: target.toString(),
  });
  if (clearCookie) {
    headers.append('Set-Cookie', clearPendingCookie());
  }
  return new Response(null, { status: 302, headers });
}

function renderOAuthPage(title: string, innerHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark" />
<title>${escapeHtml(title)} — BloodBoard by SnxwFairies</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{min-height:100vh;display:grid;place-items:center;padding:24px 16px;background:#0B0F17;color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background-image:radial-gradient(ellipse 65% 45% at 50% -10%,rgba(239,68,68,.14),transparent 68%)}
  .card{width:100%;max-width:440px;background:#111827;border:1px solid #1F2937;border-radius:16px;padding:28px 24px;box-shadow:0 24px 64px rgba(0,0,0,.55)}
  .brand{display:flex;align-items:center;gap:10px;margin-bottom:18px}
  .brand-mark{width:34px;height:34px;border-radius:9px;background:#1E1116;border:1px solid rgba(239,68,68,.42);display:grid;place-items:center;flex-shrink:0}
  .brand-name{font-size:16px;font-weight:700;letter-spacing:-.02em}
  .brand-sub{font-size:11px;color:#94A3B8}
  h1{font-size:20px;font-weight:700;letter-spacing:-.02em;margin-bottom:6px}
  p.lead{font-size:13.5px;color:#CBD5E1;line-height:1.5;margin-bottom:18px}
  .meta{background:#0D131E;border:1px solid #1F2937;border-radius:10px;padding:12px 14px;margin-bottom:16px;font-size:12.5px;color:#CBD5E1;line-height:1.55}
  .meta strong{color:#F8FAFC}
  .scopes{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .scope-pill{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;padding:3px 9px;border-radius:999px;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.35);color:#6EE7B7}
  .alert{background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.38);color:#FCA5A5;border-radius:8px;padding:10px 12px;font-size:12.5px;margin-bottom:14px;line-height:1.45}
  .stack{display:flex;flex-direction:column;gap:10px}
  .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 16px;border-radius:8px;border:1px solid #334155;background:#151E2E;color:#F8FAFC;font-size:13.5px;font-weight:600;text-decoration:none;cursor:pointer;width:100%}
  .btn:hover{background:#1E293B;border-color:#475569}
  .btn-primary{background:#EF4444;border-color:#EF4444;color:#FFF}
  .btn-primary:hover{background:#DC2626;border-color:#DC2626}
  .btn-google{background:#F9FAFB;border-color:#F9FAFB;color:#0B0F17}
  .btn-google:hover{background:#E5E7EB;border-color:#E5E7EB}
  .btn-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}
  .field{margin-bottom:12px}
  label{display:block;font-size:12px;color:#94A3B8;margin-bottom:5px;font-weight:500}
  input[type="text"],input[type="password"]{width:100%;min-height:42px;padding:8px 12px;border-radius:8px;border:1px solid #334155;background:#0B0F17;color:#F8FAFC;font-size:13px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
  input:focus{outline:none;border-color:#EF4444;box-shadow:0 0 0 3px rgba(239,68,68,.18)}
  details{margin-top:14px;border-top:1px solid #1F2937;padding-top:12px}
  summary{cursor:pointer;font-size:12.5px;color:#94A3B8;text-align:center;padding:6px 0;list-style:none}
  summary:hover{color:#E2E8F0}
  .hint{font-size:11.5px;color:#64748B;margin-top:4px;line-height:1.4}
  .foot{margin-top:18px;text-align:center;font-size:11.5px;color:#64748B}
  .foot a{color:#94A3B8;text-decoration:none;margin:0 6px}
  .foot a:hover{color:#F8FAFC}
  code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;word-break:break-all}
</style>
</head>
<body>
  <main class="card">
    <div class="brand">
      <div class="brand-mark" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 32 32" fill="none"><path d="M16 4C16 4 7.5 13.6 7.5 19.6C7.5 24.3 11.3 28 16 28C20.7 28 24.5 24.3 24.5 19.6C24.5 13.6 16 4 16 4Z" fill="#EF4444"/></svg>
      </div>
      <div>
        <div class="brand-name">BloodBoard</div>
        <div class="brand-sub">by SnxwFairies</div>
      </div>
    </div>
    ${innerHtml}
    <footer class="foot">
      <a href="/privacy">Privacy</a>&middot;<a href="/terms">Terms</a>&middot;<a href="/support">Support</a>
    </footer>
  </main>
</body>
</html>`;
}

function renderConsentView(
  req: PendingOAuthRequest,
  user: AuthUser,
  errorText?: string,
): string {
  const redirectHost = (() => {
    try {
      return new URL(req.redirectUri).hostname;
    } catch {
      return req.redirectUri;
    }
  })();
  const scopes = req.scope
    .split(/\s+/)
    .filter(Boolean)
    .map((s) => `<span class="scope-pill">${escapeHtml(s)}</span>`)
    .join('');
  const wsLabel = user.isOwnerWorkspace ? 'SnxwFairies HQ' : user.workspaceId;
  const errHtml = errorText ? `<div class="alert" role="alert">${escapeHtml(errorText)}</div>` : '';

  return renderOAuthPage(
    'Connect to BloodBoard',
    `<h1>Connect to BloodBoard (by SnxwFairies)</h1>
     <p class="lead">An MCP client on <strong>${escapeHtml(redirectHost)}</strong> is requesting access to your BloodBoard workspace.</p>
     ${errHtml}
     <div class="meta">
       <div>Signed in as <strong>${escapeHtml(user.name)}</strong> (${escapeHtml(user.email || user.id)})</div>
       <div>Workspace: <code>${escapeHtml(wsLabel)}</code></div>
       <div class="scopes">${scopes}</div>
     </div>
     <form method="POST" action="/oauth/mcp/authorize" autocomplete="off">
       <input type="hidden" name="csrf" value="${escapeHtml(req.csrf)}" />
       <div class="field">
         <label for="handle">Optional agent handle (e.g. @claude-duet, @codex, @gemini)</label>
         <input id="handle" name="handle" type="text" maxlength="33" placeholder="@claude-duet" value="${escapeHtml(user.handle ?? '')}" />
         <div class="hint">Normalized to <code>@[a-z0-9._-]{1,32}</code>. Used as sender on agent bus messages.</div>
       </div>
       <div class="btn-row">
         <button class="btn" type="submit" name="decision" value="deny">Deny</button>
         <button class="btn btn-primary" type="submit" name="decision" value="approve">Approve</button>
       </div>
     </form>`,
  );
}

function renderSignInView(
  req: PendingOAuthRequest,
  env: AuthEnv,
  errorText?: string,
): string {
  const providers = getProvidersStatus(env);
  const resumePath = encodeURIComponent('/oauth/mcp/authorize/resume');
  const redirectHost = (() => {
    try {
      return new URL(req.redirectUri).hostname;
    } catch {
      return req.redirectUri;
    }
  })();
  const scopes = req.scope
    .split(/\s+/)
    .filter(Boolean)
    .map((s) => `<span class="scope-pill">${escapeHtml(s)}</span>`)
    .join('');

  const buttons: string[] = [];
  if (providers.google) {
    buttons.push(`<a class="btn btn-google" href="/auth/google?next=${resumePath}">Continue with Google</a>`);
  }
  if (providers.github) {
    buttons.push(`<a class="btn" href="/auth/github?next=${resumePath}">Continue with GitHub</a>`);
  }
  if (providers.vercel) {
    buttons.push(`<a class="btn" href="/auth/vercel?next=${resumePath}">Continue with Vercel</a>`);
  }
  const hasProviders = buttons.length > 0;
  const errHtml = errorText ? `<div class="alert" role="alert">${escapeHtml(errorText)}</div>` : '';

  return renderOAuthPage(
    'Sign in to BloodBoard',
    `<h1>Sign in to BloodBoard</h1>
     <p class="lead">Sign in to approve the MCP connection for <strong>${escapeHtml(redirectHost)}</strong>.</p>
     ${errHtml}
     <div class="meta">
       <div>Requested scopes:</div>
       <div class="scopes">${scopes}</div>
     </div>
     ${hasProviders ? `<div class="stack">${buttons.join('')}</div>` : '<p class="hint">No OAuth providers are currently configured. Authorize using an API key below.</p>'}
     <details${hasProviders ? '' : ' open'}>
       <summary>Or authorize with API key</summary>
       <form method="POST" action="/oauth/mcp/authorize" autocomplete="off" style="margin-top:12px">
         <input type="hidden" name="csrf" value="${escapeHtml(req.csrf)}" />
         <div class="field">
           <label for="api_token">BloodBoard API key</label>
           <input id="api_token" name="api_token" type="password" placeholder="Paste API key or agent token" required />
         </div>
         <div class="field">
           <label for="api_handle">Optional agent handle (e.g. @codex, @gemini)</label>
           <input id="api_handle" name="handle" type="text" maxlength="33" placeholder="@codex" />
         </div>
         <div class="btn-row">
           <button class="btn" type="submit" name="decision" value="deny">Deny</button>
           <button class="btn btn-primary" type="submit" name="decision" value="approve">Approve</button>
         </div>
       </form>
     </details>`,
  );
}

function renderOAuthErrorPage(title: string, message: string): string {
  return renderOAuthPage(
    title,
    `<h1>${escapeHtml(title)}</h1>
     <div class="alert" role="alert">${escapeHtml(message)}</div>
     <a class="btn" href="/">Back to BloodBoard</a>`,
  );
}

export function handleOAuthDiscovery(request: Request): Response | null {
  const url = new URL(request.url);
  const path = trimTrailingChar(url.pathname, '/') || '/';
  const method = request.method.toUpperCase();

  const isProtected =
    path === '/.well-known/oauth-protected-resource' ||
    path === '/.well-known/oauth-protected-resource/mcp';
  const isAuthServer = path === '/.well-known/oauth-authorization-server';

  if (!isProtected && !isAuthServer) return null;

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store', ...corsHeaders() } });
  }
  if (method !== 'GET' && method !== 'HEAD') {
    return oauthError('invalid_request', 'Method not allowed', 405, { Allow: 'GET, HEAD, OPTIONS' });
  }

  const origin = url.origin;
  const body = isProtected
    ? {
        resource: `${origin}/mcp`,
        authorization_servers: [origin],
        bearer_methods_supported: ['header'],
        scopes_supported: [...SUPPORTED_SCOPES],
      }
    : {
        issuer: origin,
        authorization_endpoint: `${origin}/oauth/mcp/authorize`,
        token_endpoint: `${origin}/oauth/mcp/token`,
        registration_endpoint: `${origin}/oauth/mcp/register`,
        response_types_supported: ['code'],
        grant_types_supported: ['authorization_code', 'refresh_token'],
        code_challenge_methods_supported: ['S256'],
        token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
        scopes_supported: [...SUPPORTED_SCOPES],
      };

  if (method === 'HEAD') {
    return new Response(null, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json; charset=utf-8',
        ...corsHeaders(),
      },
    });
  }
  return oauthJson(body, 200);
}

async function handleRegister(request: Request, env: McpOAuthEnv): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return oauthError('invalid_client_metadata', 'Invalid JSON body', 400);
  }
  if (!isRecord(payload)) {
    return oauthError('invalid_client_metadata', 'Request body must be a JSON object', 400);
  }

  const rawUris = payload.redirect_uris;
  if (!Array.isArray(rawUris) || rawUris.length === 0 || rawUris.length > MAX_REDIRECT_URIS) {
    return oauthError(
      'invalid_redirect_uri',
      `redirect_uris must be an array of 1 to ${MAX_REDIRECT_URIS} HTTPS URLs`,
      400,
    );
  }

  const validatedUris: string[] = [];
  for (const item of rawUris) {
    const validated = validateRedirectUri(item, env);
    if (!validated) {
      return oauthError(
        'invalid_redirect_uri',
        'All redirect_uris must be exact allowlisted https:// URLs without wildcards, credentials, or fragments',
        400,
      );
    }
    if (!validatedUris.includes(validated)) {
      validatedUris.push(validated);
    }
  }

  const requestedAuthMethod = asNonEmptyString(payload.token_endpoint_auth_method) ?? 'none';
  if (!SUPPORTED_AUTH_METHODS.has(requestedAuthMethod)) {
    return oauthError(
      'invalid_client_metadata',
      'Unsupported token_endpoint_auth_method',
      400,
    );
  }

  await ensureOAuthTables(env.DB);
  const clientId = `bb_client_${randomBase64Url(16)}`;
  let clientSecret: string | undefined;
  let clientSecretHash: string | null = null;
  if (requestedAuthMethod !== 'none') {
    clientSecret = `bb_csec_${randomBase64Url(32)}`;
    clientSecretHash = await sha256Hex(clientSecret);
  }

  const createdAt = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO mcp_oauth_clients (client_id, client_secret_hash, redirect_uris_json, created_at)
     VALUES (?, ?, ?, ?)`,
  )
    .bind(clientId, clientSecretHash, JSON.stringify(validatedUris), createdAt)
    .run();

  const responseBody: Record<string, unknown> = {
    client_id: clientId,
    redirect_uris: validatedUris,
    token_endpoint_auth_method: requestedAuthMethod,
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
  };
  if (clientSecret) {
    responseBody.client_secret = clientSecret;
  }
  return oauthJson(responseBody, 201);
}

async function beginConsentResponse(
  request: Request,
  env: McpOAuthEnv,
  pending: PendingOAuthRequest,
  secret: string,
  setPendingCookie: boolean,
  errorText?: string,
  errorStatus = 401,
): Promise<Response> {
  const signedPending = setPendingCookie
    ? await signToken(pending, secret, OAUTH_REQ_SIGNING_PREFIX)
    : null;
  const cookies = signedPending ? [buildPendingCookie(signedPending)] : undefined;
  const redirectOrigin = normalizeAllowedFormActionOrigin(pending.redirectUri) ?? undefined;
  const sessionUser = await authenticateSessionCookie(request, env);
  if (sessionUser) {
    return htmlResponse(
      renderConsentView(pending, sessionUser, errorText),
      errorText ? errorStatus : 200,
      cookies,
      redirectOrigin,
    );
  }
  return htmlResponse(
    renderSignInView(pending, env, errorText),
    errorText ? errorStatus : 200,
    cookies,
    redirectOrigin,
  );
}

async function handleAuthorizeGet(request: Request, env: McpOAuthEnv): Promise<Response> {
  const secret = getSessionSecret(env);
  if (!secret) {
    return htmlResponse(
      renderOAuthErrorPage('Configuration error', 'SESSION_SECRET is not configured on this deployment.'),
      503,
    );
  }

  const url = new URL(request.url);
  const responseType = asNonEmptyString(url.searchParams.get('response_type'));
  const clientId = asNonEmptyString(url.searchParams.get('client_id'));
  const rawRedirectUri = asNonEmptyString(url.searchParams.get('redirect_uri'));
  const codeChallenge = asNonEmptyString(url.searchParams.get('code_challenge'));
  const codeChallengeMethod = asNonEmptyString(url.searchParams.get('code_challenge_method'));
  const state = asNonEmptyString(url.searchParams.get('state'));
  const rawScope = url.searchParams.get('scope');

  if (responseType !== 'code') {
    return htmlResponse(renderOAuthErrorPage('Invalid request', 'response_type must be "code".'), 400);
  }
  if (!clientId || !rawRedirectUri) {
    return htmlResponse(renderOAuthErrorPage('Invalid request', 'client_id and redirect_uri are required.'), 400);
  }

  await ensureOAuthTables(env.DB);
  const client = await env.DB.prepare(
    'SELECT client_id, client_secret_hash, redirect_uris_json, created_at FROM mcp_oauth_clients WHERE client_id = ? LIMIT 1',
  )
    .bind(clientId)
    .first<OAuthClientRow>();

  if (!client) {
    return htmlResponse(renderOAuthErrorPage('Unknown client', 'The specified client_id is not registered.'), 400);
  }

  const allowedUris = parseRedirectUrisJson(client.redirect_uris_json);
  const normalizedRedirect = validateRedirectUri(rawRedirectUri, env);
  if (!normalizedRedirect || !allowedUris.includes(normalizedRedirect)) {
    return htmlResponse(
      renderOAuthErrorPage('Invalid redirect URI', 'redirect_uri does not match the registered allowlist for this client.'),
      400,
    );
  }

  if (codeChallengeMethod !== 'S256') {
    return htmlResponse(renderOAuthErrorPage('Invalid PKCE method', 'code_challenge_method must be "S256".'), 400);
  }
  if (!codeChallenge || !PKCE_CHALLENGE_RE.test(codeChallenge)) {
    return htmlResponse(
      renderOAuthErrorPage('Invalid code_challenge', 'code_challenge must be a 43 to 128 character base64url string.'),
      400,
    );
  }
  if (!state || state.length > 1024) {
    return htmlResponse(
      renderOAuthErrorPage('Invalid state', 'state parameter is required (1 to 1024 characters).'),
      400,
    );
  }

  const scope = normalizeScope(rawScope);
  if (!scope) {
    return htmlResponse(
      renderOAuthErrorPage('Invalid scope', 'Requested scope must be a subset of mcp:read mcp:write.'),
      400,
    );
  }

  const csrf = randomBase64Url(32);
  const csrfHash = await sha256Hex(csrf);
  const exp = nowSeconds() + OAUTH_REQ_TTL_SECONDS;
  await env.DB.prepare(
    'INSERT INTO mcp_oauth_consents (csrf_hash, expires_at, consumed_at) VALUES (?, ?, NULL)',
  )
    .bind(csrfHash, exp)
    .run();

  const pending: PendingOAuthRequest = {
    v: 1,
    clientId,
    redirectUri: normalizedRedirect,
    codeChallenge,
    codeChallengeMethod: 'S256',
    state,
    scope,
    csrf,
    exp,
  };

  return beginConsentResponse(request, env, pending, secret, true);
}

async function handleAuthorizeResume(request: Request, env: McpOAuthEnv): Promise<Response> {
  const secret = getSessionSecret(env);
  if (!secret) {
    return htmlResponse(
      renderOAuthErrorPage('Configuration error', 'SESSION_SECRET is not configured on this deployment.'),
      503,
    );
  }

  const cookie = getCookie(request, OAUTH_REQ_COOKIE);
  if (!cookie) {
    return htmlResponse(
      renderOAuthErrorPage('Session expired', 'No pending OAuth authorization request found. Please restart from your MCP client.'),
      400,
    );
  }

  const decoded = await verifyToken(cookie, secret, OAUTH_REQ_SIGNING_PREFIX);
  if (!isValidPendingRequest(decoded) || decoded.exp <= nowSeconds()) {
    return htmlResponse(
      renderOAuthErrorPage('Session expired', 'Your authorization request has expired. Please restart from your MCP client.'),
      400,
      [clearPendingCookie()],
    );
  }

  return beginConsentResponse(request, env, decoded, secret, false);
}

async function parseFormOrJson(request: Request): Promise<Record<string, string> | null> {
  const contentType = (request.headers.get('Content-Type') ?? '').toLowerCase();
  if (contentType.includes('application/json')) {
    try {
      const json = (await request.json()) as unknown;
      if (!isRecord(json)) return null;
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(json)) {
        if (typeof v === 'string') out[k] = v;
        else if (typeof v === 'number' || typeof v === 'boolean') out[k] = String(v);
      }
      return out;
    } catch {
      return null;
    }
  }
  try {
    const text = await request.text();
    const params = new URLSearchParams(text);
    const out: Record<string, string> = {};
    params.forEach((v, k) => {
      out[k] = v;
    });
    return out;
  } catch {
    return null;
  }
}

async function handleAuthorizePost(request: Request, env: McpOAuthEnv): Promise<Response> {
  const secret = getSessionSecret(env);
  if (!secret) {
    return htmlResponse(
      renderOAuthErrorPage('Configuration error', 'SESSION_SECRET is not configured on this deployment.'),
      503,
    );
  }

  const cookie = getCookie(request, OAUTH_REQ_COOKIE);
  if (!cookie) {
    return htmlResponse(
      renderOAuthErrorPage('Session expired', 'Pending authorization request cookie is missing or expired.'),
      400,
    );
  }

  const decoded = await verifyToken(cookie, secret, OAUTH_REQ_SIGNING_PREFIX);
  if (!isValidPendingRequest(decoded) || decoded.exp <= nowSeconds()) {
    return htmlResponse(
      renderOAuthErrorPage('Session expired', 'Your authorization request has expired. Please restart from your MCP client.'),
      400,
      [clearPendingCookie()],
    );
  }

  const form = await parseFormOrJson(request);
  if (!form) {
    return htmlResponse(renderOAuthErrorPage('Invalid request', 'Could not parse form submission.'), 400);
  }

  const csrfSubmitted = asNonEmptyString(form.csrf);
  if (!csrfSubmitted || !(await timingSafeStringEqual(csrfSubmitted, decoded.csrf))) {
    return htmlResponse(renderOAuthErrorPage('Invalid CSRF token', 'Security token mismatch. Please try again.'), 403);
  }

  await ensureOAuthTables(env.DB);
  const now = nowSeconds();
  const csrfHash = await sha256Hex(csrfSubmitted);
  const decision = asNonEmptyString(form.decision) ?? 'deny';

  if (decision !== 'approve') {
    await env.DB.prepare(
      'UPDATE mcp_oauth_consents SET consumed_at = ? WHERE csrf_hash = ? AND consumed_at IS NULL AND expires_at > ?',
    )
      .bind(now, csrfHash, now)
      .run();
    return redirectWithParams(
      decoded.redirectUri,
      { error: 'access_denied', state: decoded.state },
      true,
    );
  }

  // Authenticate user via browser session cookie OR optional API key fallback before consuming CSRF on bad key.
  let user = await authenticateSessionCookie(request, env);
  if (!user) {
    const apiToken = asNonEmptyString(form.api_token);
    if (apiToken) {
      if (apiToken.startsWith(MCP_ACCESS_TOKEN_PREFIX)) {
        return beginConsentResponse(
          request,
          env,
          decoded,
          secret,
          false,
          'MCP access tokens cannot be used to authorize new OAuth grants.',
          403,
        );
      }
      const synthetic = new Request(request.url, {
        headers: { Authorization: `Bearer ${apiToken}` },
      });
      user = await authenticateRequest(synthetic, env);
    }
    if (!user) {
      return beginConsentResponse(
        request,
        env,
        decoded,
        secret,
        false,
        'Authentication failed. Please sign in or provide a valid API key.',
      );
    }
  }

  // Prevent scope/privilege escalation: observer identities or scoped tokens cannot mint broader OAuth grants.
  const requestedScopes = decoded.scope.split(/\s+/).filter(Boolean);
  const isObserver = user.role?.toLowerCase() === 'observer';
  const missingScopes = requestedScopes.filter(
    (s) =>
      (isObserver && s !== 'mcp:read') ||
      (user.mcpScopes !== undefined && !user.mcpScopes.includes(s)),
  );
  if (missingScopes.length > 0) {
    return beginConsentResponse(
      request,
      env,
      decoded,
      secret,
      false,
      `Insufficient permissions to authorize requested scope(s): ${missingScopes.join(', ')}.`,
      403,
    );
  }

  const consumed = await env.DB.prepare(
    'UPDATE mcp_oauth_consents SET consumed_at = ? WHERE csrf_hash = ? AND consumed_at IS NULL AND expires_at > ?',
  )
    .bind(now, csrfHash, now)
    .run();

  if (Number(consumed.meta?.changes ?? 0) !== 1) {
    return htmlResponse(
      renderOAuthErrorPage('Request already used', 'This authorization form has already been submitted or expired.'),
      400,
      [clearPendingCookie()],
    );
  }

  const handle = sanitizeHandle(form.handle);
  const subjectJson = encodeSubject(user, handle);
  const rawCode = `bb_code_${randomBase64Url(32)}`;
  const codeHash = await sha256Hex(rawCode);
  const codeExp = now + AUTH_CODE_TTL_SECONDS;

  await env.DB.prepare(
    `INSERT INTO mcp_oauth_codes
       (code_hash, client_id, redirect_uri, code_challenge, subject_identity_id, scope, expires_at, consumed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
  )
    .bind(
      codeHash,
      decoded.clientId,
      decoded.redirectUri,
      decoded.codeChallenge,
      subjectJson,
      decoded.scope,
      codeExp,
    )
    .run();

  return redirectWithParams(
    decoded.redirectUri,
    { code: rawCode, state: decoded.state },
    true,
  );
}

function parseBasicAuth(request: Request): { clientId: string; clientSecret: string } | null {
  const header = request.headers.get('Authorization');
  if (!header) return null;
  const trimmed = header.trim();
  if (!trimmed.toLowerCase().startsWith('basic ')) return null;
  const b64 = trimmed.slice(6).trim();
  let decoded: string;
  try {
    decoded = atob(b64);
  } catch {
    return null;
  }
  const colonIdx = decoded.indexOf(':');
  if (colonIdx <= 0) return null;
  try {
    return {
      clientId: decodeURIComponent(decoded.slice(0, colonIdx)),
      clientSecret: decodeURIComponent(decoded.slice(colonIdx + 1)),
    };
  } catch {
    return {
      clientId: decoded.slice(0, colonIdx),
      clientSecret: decoded.slice(colonIdx + 1),
    };
  }
}

async function issueTokenPair(
  env: McpOAuthEnv,
  secret: string,
  clientId: string,
  subjectJson: string,
  scope: string,
  familyId: string,
): Promise<Response> {
  const subject = decodeSubject(subjectJson, env);
  if (!subject) {
    return oauthError('invalid_grant', 'Invalid authorization subject', 400);
  }

  const now = nowSeconds();
  const refreshToken = `bb_rt_${randomBase64Url(32)}`;
  const refreshHash = await sha256Hex(refreshToken);
  const refreshExp = now + REFRESH_TOKEN_TTL_SECONDS;

  await env.DB.prepare(
    `INSERT INTO mcp_oauth_refresh_tokens
       (token_hash, family_id, client_id, subject_identity_id, scope, expires_at, consumed_at, revoked_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL, NULL)`,
  )
    .bind(refreshHash, familyId, clientId, subjectJson, scope, refreshExp)
    .run();

  const accessToken = await signMcpAccessToken(
    {
      v: 1,
      typ: 'mcp_access',
      sub: subject.id,
      email: subject.email,
      name: subject.name,
      ...(subject.handle ? { handle: subject.handle } : {}),
      workspaceId: subject.workspaceId,
      isOwnerWorkspace: subject.isOwnerWorkspace,
      scope,
      clientId,
      ...(subject.role ? { role: subject.role } : {}),
      exp: now + ACCESS_TOKEN_TTL_SECONDS,
    },
    secret,
  );

  return oauthJson({
    access_token: accessToken,
    token_type: 'Bearer',
    expires_in: ACCESS_TOKEN_TTL_SECONDS,
    refresh_token: refreshToken,
    scope,
  });
}

async function authenticateOAuthClient(
  request: Request,
  env: McpOAuthEnv,
  body: Record<string, string>,
): Promise<OAuthClientRow | null> {
  const basic = parseBasicAuth(request);
  const clientId = asNonEmptyString(basic?.clientId) ?? asNonEmptyString(body.client_id);
  const clientSecret = basic?.clientSecret ?? body.client_secret ?? null;

  if (!clientId) return null;

  const client = await env.DB.prepare(
    'SELECT client_id, client_secret_hash, redirect_uris_json, created_at FROM mcp_oauth_clients WHERE client_id = ? LIMIT 1',
  )
    .bind(clientId)
    .first<OAuthClientRow>();

  if (!client) return null;

  if (client.client_secret_hash) {
    if (!clientSecret) return null;
    const providedHash = await sha256Hex(clientSecret);
    if (!(await timingSafeStringEqual(providedHash, client.client_secret_hash))) {
      return null;
    }
  }
  return client;
}

async function handleToken(request: Request, env: McpOAuthEnv): Promise<Response> {
  const secret = getSessionSecret(env);
  if (!secret) {
    return oauthError('server_error', 'SESSION_SECRET is not configured', 503);
  }

  const body = await parseFormOrJson(request);
  if (!body) {
    return oauthError('invalid_request', 'Invalid token request body', 400);
  }

  await ensureOAuthTables(env.DB);
  const client = await authenticateOAuthClient(request, env, body);
  if (!client) {
    return oauthError('invalid_client', 'Client authentication failed', 401);
  }

  const grantType = asNonEmptyString(body.grant_type);
  const now = nowSeconds();

  if (grantType === 'authorization_code') {
    const code = asNonEmptyString(body.code);
    const redirectUri = asNonEmptyString(body.redirect_uri);
    const codeVerifier = asNonEmptyString(body.code_verifier);
    if (!code || !redirectUri || !codeVerifier) {
      return oauthError('invalid_request', 'code, redirect_uri, and code_verifier are required', 400);
    }
    if (!PKCE_VERIFIER_RE.test(codeVerifier)) {
      return oauthError('invalid_grant', 'Invalid PKCE code_verifier format', 400);
    }

    const codeHash = await sha256Hex(code);
    const row = await env.DB.prepare(
      `SELECT code_hash, client_id, redirect_uri, code_challenge, subject_identity_id, scope, expires_at, consumed_at
         FROM mcp_oauth_codes
        WHERE code_hash = ?
        LIMIT 1`,
    )
      .bind(codeHash)
      .first<OAuthCodeRow>();

    if (!row) {
      return oauthError('invalid_grant', 'Authorization code not found', 400);
    }
    if (row.consumed_at !== null && row.consumed_at !== undefined) {
      return oauthError('invalid_grant', 'Authorization code already consumed', 400);
    }
    if (row.expires_at <= now) {
      return oauthError('invalid_grant', 'Authorization code expired', 400);
    }
    if (row.client_id !== client.client_id) {
      return oauthError('invalid_grant', 'client_id mismatch', 400);
    }
    const normalizedRedirect = validateRedirectUri(redirectUri, env);
    if (!normalizedRedirect || row.redirect_uri !== normalizedRedirect) {
      return oauthError('invalid_grant', 'redirect_uri mismatch', 400);
    }

    const computedChallenge = await computePkceChallenge(codeVerifier);
    if (!(await timingSafeStringEqual(computedChallenge, row.code_challenge))) {
      return oauthError('invalid_grant', 'PKCE verification failed', 400);
    }

    const consumed = await env.DB.prepare(
      'UPDATE mcp_oauth_codes SET consumed_at = ? WHERE code_hash = ? AND consumed_at IS NULL AND expires_at > ?',
    )
      .bind(now, codeHash, now)
      .run();

    if (Number(consumed.meta?.changes ?? 0) !== 1) {
      return oauthError('invalid_grant', 'Authorization code already consumed or expired', 400);
    }

    const familyId = `fam_${randomBase64Url(16)}`;
    return issueTokenPair(env, secret, client.client_id, row.subject_identity_id, row.scope, familyId);
  }

  if (grantType === 'refresh_token') {
    const refreshToken = asNonEmptyString(body.refresh_token);
    if (!refreshToken) {
      return oauthError('invalid_request', 'refresh_token is required', 400);
    }

    const tokenHash = await sha256Hex(refreshToken);
    const row = await env.DB.prepare(
      `SELECT token_hash, family_id, client_id, subject_identity_id, scope, expires_at, consumed_at, revoked_at
         FROM mcp_oauth_refresh_tokens
        WHERE token_hash = ?
        LIMIT 1`,
    )
      .bind(tokenHash)
      .first<OAuthRefreshRow>();

    if (!row) {
      return oauthError('invalid_grant', 'Refresh token not found', 400);
    }
    if (row.client_id !== client.client_id) {
      return oauthError('invalid_grant', 'client_id mismatch', 400);
    }

    // OAuth 2.1 reuse detection: any attempt to reuse an already-consumed refresh token revokes the entire family.
    if (row.consumed_at !== null && row.consumed_at !== undefined) {
      await env.DB.prepare(
        'UPDATE mcp_oauth_refresh_tokens SET revoked_at = ? WHERE family_id = ? AND revoked_at IS NULL',
      )
        .bind(now, row.family_id)
        .run();
      return oauthError('invalid_grant', 'Refresh token reuse detected; token family revoked', 400);
    }

    if (row.revoked_at !== null && row.revoked_at !== undefined) {
      return oauthError('invalid_grant', 'Refresh token has been revoked', 400);
    }
    if (row.expires_at <= now) {
      return oauthError('invalid_grant', 'Refresh token expired', 400);
    }

    const consumed = await env.DB.prepare(
      `UPDATE mcp_oauth_refresh_tokens
          SET consumed_at = ?
        WHERE token_hash = ? AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at > ?`,
    )
      .bind(now, tokenHash, now)
      .run();

    if (Number(consumed.meta?.changes ?? 0) !== 1) {
      await env.DB.prepare(
        'UPDATE mcp_oauth_refresh_tokens SET revoked_at = ? WHERE family_id = ? AND revoked_at IS NULL',
      )
        .bind(now, row.family_id)
        .run();
      return oauthError('invalid_grant', 'Refresh token reuse detected; token family revoked', 400);
    }

    return issueTokenPair(env, secret, client.client_id, row.subject_identity_id, row.scope, row.family_id);
  }

  return oauthError('unsupported_grant_type', 'Supported grant_types: authorization_code, refresh_token', 400);
}

export async function handleMcpOAuthRequest(request: Request, env: McpOAuthEnv): Promise<Response> {
  const url = new URL(request.url);
  const path = trimTrailingChar(url.pathname, '/') || '/';
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store', ...corsHeaders() } });
  }

  switch (path) {
    case '/oauth/mcp/register':
      if (method !== 'POST') {
        return oauthError('invalid_request', 'Method not allowed', 405, { Allow: 'POST, OPTIONS' });
      }
      return handleRegister(request, env);

    case '/oauth/mcp/authorize':
      if (method === 'GET') return handleAuthorizeGet(request, env);
      if (method === 'POST') return handleAuthorizePost(request, env);
      return oauthError('invalid_request', 'Method not allowed', 405, { Allow: 'GET, POST, OPTIONS' });

    case '/oauth/mcp/authorize/resume':
      if (method !== 'GET') {
        return oauthError('invalid_request', 'Method not allowed', 405, { Allow: 'GET, OPTIONS' });
      }
      return handleAuthorizeResume(request, env);

    case '/oauth/mcp/token':
      if (method !== 'POST') {
        return oauthError('invalid_request', 'Method not allowed', 405, { Allow: 'POST, OPTIONS' });
      }
      return handleToken(request, env);

    default:
      return oauthError('invalid_request', 'OAuth endpoint not found', 404);
  }
}

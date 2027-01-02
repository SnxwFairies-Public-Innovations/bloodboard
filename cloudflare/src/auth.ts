// Pure Cloudflare Workers authentication module (WebCrypto API only, zero npm deps).
// Supports GitHub, Google, and Vercel OAuth 2.0, plus Bearer API key auth (env secret + D1 bb_api_keys).
// Strictly fail-closed with zero demo mode or fallback secrets.

import type { D1Database } from '@cloudflare/workers-types';
import { trimTrailingChar } from './string-trim';

export type AuthProvider = 'github' | 'google' | 'vercel' | 'api_key';

type OAuthProvider = 'github' | 'google' | 'vercel';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  provider: AuthProvider;
  workspaceId: string;
  isOwnerWorkspace: boolean;
  handle?: string;
  mcpScopes?: string[];
  role?: string;
}

export interface AuthEnv {
  DB?: D1Database;
  WORKSPACE_ID?: string;
  PUBLIC_SIGNUP_ENABLED?: string;
  SESSION_SECRET?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  VERCEL_CLIENT_ID?: string;
  VERCEL_CLIENT_SECRET?: string;
  ALLOWED_EMAILS?: string;
  EXTRA_ALLOWED_EMAILS?: string;
  ALLOWED_GITHUB_LOGINS?: string;
  BLOODBOARD_API_KEY?: string;
  MCP_OAUTH_EXTRA_REDIRECT_HOSTS?: string;
}

export interface AuthProvidersStatus {
  github: boolean;
  google: boolean;
  vercel: boolean;
}

interface SessionPayload {
  v: 1;
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  login?: string;
  provider: OAuthProvider;
  workspaceId: string;
  isOwnerWorkspace: boolean;
  iat: number;
  exp: number;
}

interface OAuthStatePayload {
  v: 1;
  nonce: string;
  provider: OAuthProvider;
  codeVerifier?: string;
  next?: string;
  exp: number;
}

export interface McpAccessTokenPayload {
  v: 1;
  typ: 'mcp_access';
  sub: string;
  email: string;
  name: string;
  handle?: string;
  workspaceId: string;
  isOwnerWorkspace: boolean;
  scope: string;
  clientId: string;
  role?: string;
  exp: number;
}

interface IdentityRow {
  id: string;
  handle: string | null;
  email: string | null;
  display_name: string | null;
  role: string | null;
  workspace_id?: string | null;
}

interface VercelTokenResponse {
  access_token?: unknown;
  error?: unknown;
  error_description?: unknown;
}

interface VercelUserInner {
  id?: unknown;
  uid?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  username?: unknown;
  avatar?: unknown;
}

interface VercelUserResponse {
  user?: unknown;
  id?: unknown;
  uid?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  username?: unknown;
  avatar?: unknown;
}

interface ApiKeyRow {
  id: string;
  workspace_id: string | null;
  label: string | null;
  owner_email: string | null;
  owner_name: string | null;
  created_by: string | null;
  revoked_at: string | null;
  expires_at: string | null;
}

interface GitHubTokenResponse {
  access_token?: unknown;
  error?: unknown;
  error_description?: unknown;
}

interface GitHubUserResponse {
  id?: unknown;
  login?: unknown;
  name?: unknown;
  avatar_url?: unknown;
}

interface GitHubEmailEntry {
  email?: unknown;
  primary?: unknown;
  verified?: unknown;
}

interface GoogleTokenResponse {
  access_token?: unknown;
  error?: unknown;
  error_description?: unknown;
}

interface GoogleUserInfoResponse {
  sub?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  picture?: unknown;
}

const SESSION_COOKIE_NAME = 'bb_session';
const STATE_COOKIE_NAME = 'bb_oauth_state';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const STATE_TTL_SECONDS = 10 * 60; // 10 minutes
const SESSION_SIGNING_PREFIX = 'bb-session-v1:';
const STATE_SIGNING_PREFIX = 'bb-oauth-state-v1:';
export const MCP_ACCESS_TOKEN_PREFIX = 'bb_mcp_';
const MCP_ACCESS_SIGNING_PREFIX = 'bb-mcp-access-v1:';
const USER_AGENT = 'bloodboard-edge/1.0';
const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;
const SAFE_CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function sanitizeNextPath(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 256) return '/';
  if (!trimmed.startsWith('/')) return '/';
  if (trimmed.startsWith('//')) return '/';
  if (trimmed.includes('\\')) return '/';
  if (SAFE_CONTROL_CHAR_RE.test(trimmed)) return '/';
  return trimmed;
}

export function getSessionSecret(env: AuthEnv): string | null {
  return asNonEmptyString(env.SESSION_SECRET);
}

function parseAllowlist(raw: string | undefined): Set<string> {
  const result = new Set<string>();
  if (!raw) return result;
  for (const part of raw.split(',')) {
    const entry = part.trim().toLowerCase();
    if (entry.length > 0) result.add(entry);
  }
  return result;
}

function isEmailAllowed(email: string, env: AuthEnv): boolean {
  const normalized = email.trim().toLowerCase();
  if (normalized.length === 0) return false;
  return (
    parseAllowlist(env.ALLOWED_EMAILS).has(normalized) ||
    parseAllowlist(env.EXTRA_ALLOWED_EMAILS).has(normalized)
  );
}

function isGithubLoginAllowed(login: string, env: AuthEnv): boolean {
  const normalized = login.trim().toLowerCase();
  if (normalized.length === 0) return false;
  return parseAllowlist(env.ALLOWED_GITHUB_LOGINS).has(normalized);
}

export function getOwnerWorkspaceId(env: AuthEnv): string {
  return asNonEmptyString(env.WORKSPACE_ID) ?? 'workspace';
}

function isPublicSignupEnabled(env: AuthEnv): boolean {
  return asNonEmptyString(env.PUBLIC_SIGNUP_ENABLED)?.toLowerCase() === 'true';
}

async function deriveTenantWorkspaceId(seed: string): Promise<string> {
  const normalized = seed.trim().toLowerCase();
  const digest = await sha256Hex(normalized);
  return `ws_${digest.slice(0, 16)}`;
}

export function getProvidersStatus(env: AuthEnv): AuthProvidersStatus {
  const hasSessionSecret = getSessionSecret(env) !== null;
  return {
    github:
      hasSessionSecret &&
      asNonEmptyString(env.GITHUB_CLIENT_ID) !== null &&
      asNonEmptyString(env.GITHUB_CLIENT_SECRET) !== null,
    google:
      hasSessionSecret &&
      asNonEmptyString(env.GOOGLE_CLIENT_ID) !== null &&
      asNonEmptyString(env.GOOGLE_CLIENT_SECRET) !== null,
    vercel:
      hasSessionSecret &&
      asNonEmptyString(env.VERCEL_CLIENT_ID) !== null &&
      asNonEmptyString(env.VERCEL_CLIENT_SECRET) !== null,
  };
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!BASE64URL_RE.test(input)) return null;
  const remainder = input.length % 4;
  if (remainder === 1) return null;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - remainder) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export function randomBase64Url(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    toArrayBuffer(textEncoder.encode(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export async function signToken(payload: object, secret: string, prefix: string): Promise<string> {
  const encodedPayload = bytesToBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const sigBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    toArrayBuffer(textEncoder.encode(`${prefix}${encodedPayload}`)),
  );
  const encodedSig = bytesToBase64Url(new Uint8Array(sigBuffer));
  return `${encodedPayload}.${encodedSig}`;
}

export async function verifyToken(token: string, secret: string, prefix: string): Promise<unknown> {
  const dotIndex = token.indexOf('.');
  if (dotIndex <= 0 || dotIndex !== token.lastIndexOf('.')) return null;

  const encodedPayload = token.slice(0, dotIndex);
  const encodedSig = token.slice(dotIndex + 1);
  if (!BASE64URL_RE.test(encodedPayload)) return null;

  const sigBytes = base64UrlToBytes(encodedSig);
  if (!sigBytes) return null;

  const key = await importHmacKey(secret);
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    toArrayBuffer(sigBytes),
    toArrayBuffer(textEncoder.encode(`${prefix}${encodedPayload}`)),
  );
  if (!valid) return null;

  const payloadBytes = base64UrlToBytes(encodedPayload);
  if (!payloadBytes) return null;

  try {
    return JSON.parse(textDecoder.decode(payloadBytes)) as unknown;
  } catch {
    return null;
  }
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', toArrayBuffer(textEncoder.encode(input)));
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export async function computePkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', toArrayBuffer(textEncoder.encode(verifier)));
  return bytesToBase64Url(new Uint8Array(digest));
}

export async function timingSafeStringEqual(a: string, b: string): Promise<boolean> {
  const [digestA, digestB] = await Promise.all([
    crypto.subtle.digest('SHA-256', toArrayBuffer(textEncoder.encode(a))),
    crypto.subtle.digest('SHA-256', toArrayBuffer(textEncoder.encode(b))),
  ]);
  const bytesA = new Uint8Array(digestA);
  const bytesB = new Uint8Array(digestB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i += 1) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

export function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get('Cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const cookieName = part.slice(0, eqIndex).trim();
    if (cookieName === name) {
      return part.slice(eqIndex + 1).trim();
    }
  }
  return null;
}

function extractBearerToken(request: Request): { present: boolean; token: string | null } {
  const header = request.headers.get('Authorization');
  if (!header) return { present: false, token: null };
  const trimmed = header.trim();
  if (!trimmed.toLowerCase().startsWith('bearer ')) {
    if (trimmed.toLowerCase() === 'bearer') {
      return { present: true, token: null };
    }
    return { present: false, token: null };
  }
  const token = trimmed.slice(7).trim();
  return { present: true, token: token.length > 0 ? token : null };
}

function buildStateCookie(value: string): string {
  return `${STATE_COOKIE_NAME}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=${STATE_TTL_SECONDS}`;
}

function clearStateCookie(): string {
  return `${STATE_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

function buildSessionCookie(value: string): string {
  return `${SESSION_COOKIE_NAME}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}`;
}

function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

export function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function baseHeaders(extra?: Record<string, string>): Headers {
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      headers.set(k, v);
    }
  }
  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders?: Record<string, string>,
  setCookies?: string[],
): Response {
  const headers = baseHeaders({
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  if (setCookies) {
    for (const cookie of setCookies) {
      headers.append('Set-Cookie', cookie);
    }
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function wantsHtml(request: Request): boolean {
  const accept = request.headers.get('Accept') ?? '';
  return accept.includes('text/html');
}

const AUTH_ERROR_MESSAGES: Record<string, { title: string; detail: string }> = {
  oauth_not_configured: {
    title: 'OAuth not configured',
    detail: 'This sign-in provider is not configured on this deployment.',
  },
  access_denied: {
    title: 'Sign-in cancelled',
    detail: 'The OAuth provider did not authorize this sign-in request.',
  },
  invalid_state: {
    title: 'Invalid sign-in session',
    detail: 'The OAuth state check failed or expired. Please try signing in again.',
  },
  missing_code: {
    title: 'Missing authorization code',
    detail: 'The OAuth callback did not include an authorization code.',
  },
  token_exchange_failed: {
    title: 'Token exchange failed',
    detail: 'Could not complete authentication with the OAuth provider.',
  },
  profile_fetch_failed: {
    title: 'Profile lookup failed',
    detail: 'Could not fetch your verified profile from the OAuth provider.',
  },
  email_not_verified: {
    title: 'Unverified email',
    detail: 'Your account must have a verified email address to access Bloodboard.',
  },
  unauthorized: {
    title: 'Access denied',
    detail: 'Your account is not on the Bloodboard allowlist.',
  },
};

function authErrorResponse(
  request: Request,
  code: string,
  status: number,
  clearState = false,
): Response {
  const setCookies = clearState ? [clearStateCookie()] : undefined;
  if (!wantsHtml(request)) {
    return jsonResponse({ error: code }, status, undefined, setCookies);
  }
  const msg = AUTH_ERROR_MESSAGES[code] ?? {
    title: 'Authentication failed',
    detail: 'Unable to complete sign-in. Please try again.',
  };
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>bloodboard — ${msg.title}</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0B0F17;color:#E6EDF3;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
  .card{width:min(420px,calc(100% - 32px));padding:28px;border:1px solid #222B3A;border-radius:14px;background:#111724}
  h1{margin:0 0 8px;font-size:18px;font-weight:600;color:#F8FAFC}
  p{margin:0 0 20px;font-size:14px;line-height:1.5;color:#94A3B8}
  a{display:inline-flex;align-items:center;padding:9px 14px;border-radius:8px;background:#DC2626;color:#FFF;text-decoration:none;font-size:14px;font-weight:500}
  a:hover{background:#B91C1C}
</style>
</head>
<body>
  <main class="card">
    <h1>${msg.title}</h1>
    <p>${msg.detail}</p>
    <a href="/">Back to sign in</a>
  </main>
</body>
</html>`;
  const headers = baseHeaders({ 'Content-Type': 'text/html; charset=utf-8' });
  if (setCookies) {
    for (const cookie of setCookies) {
      headers.append('Set-Cookie', cookie);
    }
  }
  return new Response(html, { status, headers });
}

function redirectResponse(location: string, setCookies: string[]): Response {
  const headers = baseHeaders({ Location: location });
  for (const cookie of setCookies) {
    headers.append('Set-Cookie', cookie);
  }
  return new Response(null, { status: 302, headers });
}

function isOAuthProvider(value: unknown): value is OAuthProvider {
  return value === 'github' || value === 'google' || value === 'vercel';
}

function isValidSessionPayload(value: unknown): value is SessionPayload {
  if (!isRecord(value)) return false;
  if (value.v !== 1) return false;
  if (!isOAuthProvider(value.provider)) return false;
  if (typeof value.id !== 'string' || value.id.length === 0) return false;
  if (typeof value.email !== 'string') return false;
  if (typeof value.name !== 'string' || value.name.length === 0) return false;
  if (value.avatarUrl !== undefined && typeof value.avatarUrl !== 'string') return false;
  if (value.login !== undefined && typeof value.login !== 'string') return false;
  if (typeof value.workspaceId !== 'string' || value.workspaceId.trim().length === 0) return false;
  if (typeof value.isOwnerWorkspace !== 'boolean') return false;
  if (typeof value.iat !== 'number' || !Number.isFinite(value.iat)) return false;
  if (typeof value.exp !== 'number' || !Number.isFinite(value.exp)) return false;
  return true;
}

function isValidStatePayload(value: unknown): value is OAuthStatePayload {
  if (!isRecord(value)) return false;
  if (value.v !== 1) return false;
  if (!isOAuthProvider(value.provider)) return false;
  if (typeof value.nonce !== 'string' || value.nonce.length < 16) return false;
  if (value.codeVerifier !== undefined && typeof value.codeVerifier !== 'string') return false;
  if (value.next !== undefined && typeof value.next !== 'string') return false;
  if (typeof value.exp !== 'number' || !Number.isFinite(value.exp)) return false;
  return true;
}

function isSessionStillAuthorized(payload: SessionPayload, env: AuthEnv): boolean {
  const workspaceId = asNonEmptyString(payload.workspaceId);
  if (!workspaceId) return false;

  const ownerWorkspaceId = getOwnerWorkspaceId(env);
  if (payload.isOwnerWorkspace) {
    if (workspaceId !== ownerWorkspaceId) return false;
    if (payload.provider === 'google' || payload.provider === 'vercel') {
      return isEmailAllowed(payload.email, env);
    }
    if (payload.email.length > 0 && isEmailAllowed(payload.email, env)) {
      return true;
    }
    if (payload.login && isGithubLoginAllowed(payload.login, env)) {
      return true;
    }
    return false;
  }

  // Non-owner tenant workspace: strictly isolated and requires public signup to remain enabled.
  if (!isPublicSignupEnabled(env)) return false;
  if (!workspaceId.startsWith('ws_') || workspaceId.length < 7) return false;
  if (workspaceId === ownerWorkspaceId) return false;
  return true;
}

async function createSessionCookie(
  user: {
    id: string;
    email: string;
    name: string;
    avatarUrl?: string;
    login?: string;
    provider: OAuthProvider;
    workspaceId: string;
    isOwnerWorkspace: boolean;
  },
  secret: string,
): Promise<string> {
  const iat = nowSeconds();
  const payload: SessionPayload = {
    v: 1,
    id: user.id,
    email: user.email,
    name: user.name,
    provider: user.provider,
    workspaceId: user.workspaceId,
    isOwnerWorkspace: user.isOwnerWorkspace,
    iat,
    exp: iat + SESSION_TTL_SECONDS,
  };
  if (user.avatarUrl) payload.avatarUrl = user.avatarUrl;
  if (user.login) payload.login = user.login;
  const token = await signToken(payload, secret, SESSION_SIGNING_PREFIX);
  return buildSessionCookie(token);
}

async function verifyOAuthState(
  request: Request,
  url: URL,
  provider: OAuthProvider,
  secret: string,
): Promise<OAuthStatePayload | null> {
  const stateParam = asNonEmptyString(url.searchParams.get('state'));
  const stateCookie = getCookie(request, STATE_COOKIE_NAME);
  if (!stateParam || !stateCookie) return null;

  const decoded = await verifyToken(stateCookie, secret, STATE_SIGNING_PREFIX);
  if (!isValidStatePayload(decoded)) return null;
  if (decoded.provider !== provider) return null;
  if (decoded.exp <= nowSeconds()) return null;

  const valid = await timingSafeStringEqual(stateParam, decoded.nonce);
  return valid ? decoded : null;
}

async function handleGithubStart(request: Request, env: AuthEnv): Promise<Response> {
  const secret = getSessionSecret(env);
  const clientId = asNonEmptyString(env.GITHUB_CLIENT_ID);
  const clientSecret = asNonEmptyString(env.GITHUB_CLIENT_SECRET);
  if (!secret || !clientId || !clientSecret) {
    return authErrorResponse(request, 'oauth_not_configured', 503);
  }

  const nextPath = sanitizeNextPath(new URL(request.url).searchParams.get('next'));
  const nonce = randomBase64Url(32);
  const statePayload: OAuthStatePayload = {
    v: 1,
    nonce,
    provider: 'github',
    ...(nextPath !== '/' ? { next: nextPath } : {}),
    exp: nowSeconds() + STATE_TTL_SECONDS,
  };
  const signedStateCookie = await signToken(statePayload, secret, STATE_SIGNING_PREFIX);

  const origin = new URL(request.url).origin;
  const redirectUri = `${origin}/auth/github/callback`;
  const authorizeUrl = new URL('https://github.com/login/oauth/authorize');
  authorizeUrl.searchParams.set('client_id', clientId);
  authorizeUrl.searchParams.set('redirect_uri', redirectUri);
  authorizeUrl.searchParams.set('scope', 'read:user user:email');
  authorizeUrl.searchParams.set('state', nonce);

  return redirectResponse(authorizeUrl.toString(), [buildStateCookie(signedStateCookie)]);
}

async function handleGithubCallback(request: Request, env: AuthEnv): Promise<Response> {
  const secret = getSessionSecret(env);
  const clientId = asNonEmptyString(env.GITHUB_CLIENT_ID);
  const clientSecret = asNonEmptyString(env.GITHUB_CLIENT_SECRET);
  if (!secret || !clientId || !clientSecret) {
    return authErrorResponse(request, 'oauth_not_configured', 503, true);
  }

  const url = new URL(request.url);
  if (url.searchParams.has('error')) {
    return authErrorResponse(request, 'access_denied', 400, true);
  }

  const statePayload = await verifyOAuthState(request, url, 'github', secret);
  if (!statePayload) {
    return authErrorResponse(request, 'invalid_state', 400, true);
  }

  const code = asNonEmptyString(url.searchParams.get('code'));
  if (!code) {
    return authErrorResponse(request, 'missing_code', 400, true);
  }

  const redirectUri = `${url.origin}/auth/github/callback`;
  let accessToken: string | null = null;
  try {
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'User-Agent': USER_AGENT,
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
    });
    if (!tokenRes.ok) {
      return authErrorResponse(request, 'token_exchange_failed', 502, true);
    }
    const tokenJson = (await tokenRes.json()) as GitHubTokenResponse;
    accessToken = asNonEmptyString(tokenJson.access_token);
  } catch {
    return authErrorResponse(request, 'token_exchange_failed', 502, true);
  }

  if (!accessToken) {
    return authErrorResponse(request, 'token_exchange_failed', 502, true);
  }

  const githubHeaders = {
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': USER_AGENT,
    'X-GitHub-Api-Version': '2022-11-28',
  };

  let profile: GitHubUserResponse;
  let emailsData: unknown;
  try {
    const [profileRes, emailsRes] = await Promise.all([
      fetch('https://api.github.com/user', { headers: githubHeaders }),
      fetch('https://api.github.com/user/emails', { headers: githubHeaders }),
    ]);
    if (!profileRes.ok || !emailsRes.ok) {
      return authErrorResponse(request, 'profile_fetch_failed', 502, true);
    }
    profile = (await profileRes.json()) as GitHubUserResponse;
    emailsData = await emailsRes.json();
  } catch {
    return authErrorResponse(request, 'profile_fetch_failed', 502, true);
  }

  const rawId = profile.id;
  const id =
    typeof rawId === 'number' && Number.isFinite(rawId)
      ? `github:${rawId}`
      : asNonEmptyString(rawId)
        ? `github:${String(rawId).trim()}`
        : null;
  const login = asNonEmptyString(profile.login);
  if (!id || !login) {
    return authErrorResponse(request, 'profile_fetch_failed', 502, true);
  }

  let primaryVerifiedEmail: string | null = null;
  if (Array.isArray(emailsData)) {
    for (const entry of emailsData) {
      if (!isRecord(entry)) continue;
      const item = entry as GitHubEmailEntry;
      if (item.primary === true && item.verified === true) {
        const candidate = asNonEmptyString(item.email);
        if (candidate) {
          primaryVerifiedEmail = candidate.toLowerCase();
          break;
        }
      }
    }
  }

  const loginAllowed = isGithubLoginAllowed(login, env);
  const emailAllowed =
    primaryVerifiedEmail !== null && isEmailAllowed(primaryVerifiedEmail, env);
  const isOwnerWorkspace = loginAllowed || emailAllowed;

  if (!isOwnerWorkspace && !isPublicSignupEnabled(env)) {
    if (primaryVerifiedEmail === null && parseAllowlist(env.ALLOWED_EMAILS).size > 0) {
      return authErrorResponse(request, 'email_not_verified', 403, true);
    }
    return authErrorResponse(request, 'unauthorized', 403, true);
  }

  const workspaceId = isOwnerWorkspace
    ? getOwnerWorkspaceId(env)
    : await deriveTenantWorkspaceId(primaryVerifiedEmail ?? id);
  if (!workspaceId) {
    return authErrorResponse(request, 'unauthorized', 403, true);
  }

  const displayName = asNonEmptyString(profile.name) ?? login;
  const avatarUrl = asNonEmptyString(profile.avatar_url) ?? undefined;
  const email = primaryVerifiedEmail ?? '';

  const sessionCookie = await createSessionCookie(
    {
      id,
      email,
      name: displayName,
      avatarUrl,
      login: login.toLowerCase(),
      provider: 'github',
      workspaceId,
      isOwnerWorkspace,
    },
    secret,
  );

  return redirectResponse(sanitizeNextPath(statePayload.next), [sessionCookie, clearStateCookie()]);
}

async function handleGoogleStart(request: Request, env: AuthEnv): Promise<Response> {
  const secret = getSessionSecret(env);
  const clientId = asNonEmptyString(env.GOOGLE_CLIENT_ID);
  const clientSecret = asNonEmptyString(env.GOOGLE_CLIENT_SECRET);
  if (!secret || !clientId || !clientSecret) {
    return authErrorResponse(request, 'oauth_not_configured', 503);
  }

  const nextPath = sanitizeNextPath(new URL(request.url).searchParams.get('next'));
  const nonce = randomBase64Url(32);
  const statePayload: OAuthStatePayload = {
    v: 1,
    nonce,
    provider: 'google',
    ...(nextPath !== '/' ? { next: nextPath } : {}),
    exp: nowSeconds() + STATE_TTL_SECONDS,
  };
  const signedStateCookie = await signToken(statePayload, secret, STATE_SIGNING_PREFIX);

  const origin = new URL(request.url).origin;
  const redirectUri = `${origin}/auth/google/callback`;
  const authorizeUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authorizeUrl.searchParams.set('client_id', clientId);
  authorizeUrl.searchParams.set('redirect_uri', redirectUri);
  authorizeUrl.searchParams.set('response_type', 'code');
  authorizeUrl.searchParams.set('scope', 'openid email profile');
  authorizeUrl.searchParams.set('state', nonce);
  authorizeUrl.searchParams.set('prompt', 'select_account');

  return redirectResponse(authorizeUrl.toString(), [buildStateCookie(signedStateCookie)]);
}

async function handleGoogleCallback(request: Request, env: AuthEnv): Promise<Response> {
  const secret = getSessionSecret(env);
  const clientId = asNonEmptyString(env.GOOGLE_CLIENT_ID);
  const clientSecret = asNonEmptyString(env.GOOGLE_CLIENT_SECRET);
  if (!secret || !clientId || !clientSecret) {
    return authErrorResponse(request, 'oauth_not_configured', 503, true);
  }

  const url = new URL(request.url);
  if (url.searchParams.has('error')) {
    return authErrorResponse(request, 'access_denied', 400, true);
  }

  const statePayload = await verifyOAuthState(request, url, 'google', secret);
  if (!statePayload) {
    return authErrorResponse(request, 'invalid_state', 400, true);
  }

  const code = asNonEmptyString(url.searchParams.get('code'));
  if (!code) {
    return authErrorResponse(request, 'missing_code', 400, true);
  }

  const redirectUri = `${url.origin}/auth/google/callback`;
  let accessToken: string | null = null;
  try {
    const form = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    });
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });
    if (!tokenRes.ok) {
      return authErrorResponse(request, 'token_exchange_failed', 502, true);
    }
    const tokenJson = (await tokenRes.json()) as GoogleTokenResponse;
    accessToken = asNonEmptyString(tokenJson.access_token);
  } catch {
    return authErrorResponse(request, 'token_exchange_failed', 502, true);
  }

  if (!accessToken) {
    return authErrorResponse(request, 'token_exchange_failed', 502, true);
  }

  let userInfo: GoogleUserInfoResponse;
  try {
    const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });
    if (!infoRes.ok) {
      return authErrorResponse(request, 'profile_fetch_failed', 502, true);
    }
    userInfo = (await infoRes.json()) as GoogleUserInfoResponse;
  } catch {
    return authErrorResponse(request, 'profile_fetch_failed', 502, true);
  }

  const sub = asNonEmptyString(userInfo.sub);
  const email = asNonEmptyString(userInfo.email)?.toLowerCase() ?? null;
  if (!sub || !email) {
    return authErrorResponse(request, 'profile_fetch_failed', 502, true);
  }

  if (userInfo.email_verified !== true) {
    return authErrorResponse(request, 'email_not_verified', 403, true);
  }

  const isOwnerWorkspace = isEmailAllowed(email, env);
  if (!isOwnerWorkspace && !isPublicSignupEnabled(env)) {
    return authErrorResponse(request, 'unauthorized', 403, true);
  }

  const workspaceId = isOwnerWorkspace
    ? getOwnerWorkspaceId(env)
    : await deriveTenantWorkspaceId(email);
  if (!workspaceId) {
    return authErrorResponse(request, 'unauthorized', 403, true);
  }

  const displayName = asNonEmptyString(userInfo.name) ?? email;
  const avatarUrl = asNonEmptyString(userInfo.picture) ?? undefined;

  const sessionCookie = await createSessionCookie(
    {
      id: `google:${sub}`,
      email,
      name: displayName,
      avatarUrl,
      provider: 'google',
      workspaceId,
      isOwnerWorkspace,
    },
    secret,
  );

  return redirectResponse(sanitizeNextPath(statePayload.next), [sessionCookie, clearStateCookie()]);
}

function normalizeVercelAvatar(value: unknown): string | undefined {
  const raw = asNonEmptyString(value);
  if (!raw) return undefined;
  if (raw.startsWith('https://') || raw.startsWith('http://')) {
    return raw;
  }
  return `https://vercel.com/api/www/avatar/${encodeURIComponent(raw)}`;
}

async function handleVercelStart(request: Request, env: AuthEnv): Promise<Response> {
  const secret = getSessionSecret(env);
  const clientId = asNonEmptyString(env.VERCEL_CLIENT_ID);
  const clientSecret = asNonEmptyString(env.VERCEL_CLIENT_SECRET);
  if (!secret || !clientId || !clientSecret) {
    return authErrorResponse(request, 'oauth_not_configured', 503);
  }

  const nextPath = sanitizeNextPath(new URL(request.url).searchParams.get('next'));
  const nonce = randomBase64Url(32);
  const codeVerifier = randomBase64Url(32);
  const codeChallenge = await computePkceChallenge(codeVerifier);
  const statePayload: OAuthStatePayload = {
    v: 1,
    nonce,
    provider: 'vercel',
    codeVerifier,
    ...(nextPath !== '/' ? { next: nextPath } : {}),
    exp: nowSeconds() + STATE_TTL_SECONDS,
  };
  const signedStateCookie = await signToken(statePayload, secret, STATE_SIGNING_PREFIX);

  const origin = new URL(request.url).origin;
  const redirectUri = `${origin}/auth/vercel/callback`;
  const authorizeUrl = new URL('https://vercel.com/oauth/authorize');
  authorizeUrl.searchParams.set('client_id', clientId);
  authorizeUrl.searchParams.set('redirect_uri', redirectUri);
  authorizeUrl.searchParams.set('response_type', 'code');
  authorizeUrl.searchParams.set('scope', 'openid email profile');
  authorizeUrl.searchParams.set('state', nonce);
  authorizeUrl.searchParams.set('code_challenge', codeChallenge);
  authorizeUrl.searchParams.set('code_challenge_method', 'S256');

  return redirectResponse(authorizeUrl.toString(), [buildStateCookie(signedStateCookie)]);
}

async function handleVercelCallback(request: Request, env: AuthEnv): Promise<Response> {
  const secret = getSessionSecret(env);
  const clientId = asNonEmptyString(env.VERCEL_CLIENT_ID);
  const clientSecret = asNonEmptyString(env.VERCEL_CLIENT_SECRET);
  if (!secret || !clientId || !clientSecret) {
    return authErrorResponse(request, 'oauth_not_configured', 503, true);
  }

  const url = new URL(request.url);
  if (url.searchParams.has('error')) {
    return authErrorResponse(request, 'access_denied', 400, true);
  }

  const statePayload = await verifyOAuthState(request, url, 'vercel', secret);
  if (!statePayload) {
    return authErrorResponse(request, 'invalid_state', 400, true);
  }

  const code = asNonEmptyString(url.searchParams.get('code'));
  if (!code) {
    return authErrorResponse(request, 'missing_code', 400, true);
  }

  const redirectUri = `${url.origin}/auth/vercel/callback`;
  let accessToken: string | null = null;
  try {
    const form = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    });
    if (statePayload.codeVerifier) {
      form.set('code_verifier', statePayload.codeVerifier);
    }
    const tokenRes = await fetch('https://api.vercel.com/v2/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': USER_AGENT,
      },
      body: form.toString(),
    });
    if (!tokenRes.ok) {
      return authErrorResponse(request, 'token_exchange_failed', 502, true);
    }
    const tokenJson = (await tokenRes.json()) as VercelTokenResponse;
    accessToken = asNonEmptyString(tokenJson.access_token);
  } catch {
    return authErrorResponse(request, 'token_exchange_failed', 502, true);
  }

  if (!accessToken) {
    return authErrorResponse(request, 'token_exchange_failed', 502, true);
  }

  let profile: VercelUserInner;
  try {
    const infoRes = await fetch('https://api.vercel.com/v2/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
        'User-Agent': USER_AGENT,
      },
    });
    if (!infoRes.ok) {
      return authErrorResponse(request, 'profile_fetch_failed', 502, true);
    }
    const body = (await infoRes.json()) as VercelUserResponse;
    profile = isRecord(body.user) ? (body.user as VercelUserInner) : body;
  } catch {
    return authErrorResponse(request, 'profile_fetch_failed', 502, true);
  }

  const rawId = asNonEmptyString(profile.id) ?? asNonEmptyString(profile.uid);
  const email = asNonEmptyString(profile.email)?.toLowerCase() ?? null;
  if (!rawId || !email) {
    return authErrorResponse(request, 'profile_fetch_failed', 502, true);
  }

  if (profile.email_verified !== true) {
    return authErrorResponse(request, 'email_not_verified', 403, true);
  }

  const isOwnerWorkspace = isEmailAllowed(email, env);
  if (!isOwnerWorkspace && !isPublicSignupEnabled(env)) {
    return authErrorResponse(request, 'unauthorized', 403, true);
  }

  const workspaceId = isOwnerWorkspace
    ? getOwnerWorkspaceId(env)
    : await deriveTenantWorkspaceId(email);
  if (!workspaceId) {
    return authErrorResponse(request, 'unauthorized', 403, true);
  }

  const displayName =
    asNonEmptyString(profile.name) ?? asNonEmptyString(profile.username) ?? email;
  const avatarUrl = normalizeVercelAvatar(profile.avatar);

  const sessionCookie = await createSessionCookie(
    {
      id: `vercel:${rawId}`,
      email,
      name: displayName,
      avatarUrl,
      provider: 'vercel',
      workspaceId,
      isOwnerWorkspace,
    },
    secret,
  );

  return redirectResponse(sanitizeNextPath(statePayload.next), [sessionCookie, clearStateCookie()]);
}

async function lookupPersonalApiKey(
  token: string,
  db: D1Database,
  env: AuthEnv,
): Promise<AuthUser | null> {
  try {
    const keyHash = await sha256Hex(token);
    const row = await db
      .prepare(
        'SELECT id, workspace_id, label, owner_email, owner_name, created_by, revoked_at, expires_at FROM bb_api_keys WHERE key_hash = ? LIMIT 1',
      )
      .bind(keyHash)
      .first<ApiKeyRow>();

    if (!row) return null;
    if (row.revoked_at !== null && row.revoked_at !== undefined && String(row.revoked_at).length > 0) {
      return null;
    }
    if (row.expires_at) {
      const expiresMs = Date.parse(row.expires_at);
      if (Number.isFinite(expiresMs) && expiresMs <= Date.now()) {
        return null;
      }
    }

    // Strictly resolve tenant workspace from bb_api_keys row — NEVER default to 'workspace'.
    const workspaceId = asNonEmptyString(row.workspace_id);
    if (!workspaceId) {
      return null;
    }

    const ownerWorkspaceId = getOwnerWorkspaceId(env);
    const isOwnerWorkspace = workspaceId === ownerWorkspaceId;
    const email =
      asNonEmptyString(row.owner_email) ??
      asNonEmptyString(row.created_by) ??
      'api-key@bloodboard.local';
    const name =
      asNonEmptyString(row.label) ??
      asNonEmptyString(row.owner_name) ??
      'Personal API Key';
    return {
      id: `api_key:${row.id}`,
      email,
      name,
      provider: 'api_key',
      workspaceId,
      isOwnerWorkspace,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // Gracefully handle missing bb_api_keys table before first creation; never fail open.
    if (!msg.toLowerCase().includes('no such table')) {
      console.error('bb_api_keys lookup failed');
    }
    return null;
  }
}

function normalizeOptHandle(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().replace(/^@+/, '').toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{0,31}$/.test(trimmed)) return undefined;
  return `@${trimmed}`;
}

export async function signMcpAccessToken(
  payload: McpAccessTokenPayload,
  secret: string,
): Promise<string> {
  const signed = await signToken(payload, secret, MCP_ACCESS_SIGNING_PREFIX);
  return `${MCP_ACCESS_TOKEN_PREFIX}${signed}`;
}

function isValidMcpAccessPayload(value: unknown): value is McpAccessTokenPayload {
  if (!isRecord(value)) return false;
  if (value.v !== 1 || value.typ !== 'mcp_access') return false;
  if (typeof value.sub !== 'string' || value.sub.length === 0) return false;
  if (typeof value.email !== 'string') return false;
  if (typeof value.name !== 'string' || value.name.length === 0) return false;
  if (value.handle !== undefined && typeof value.handle !== 'string') return false;
  if (typeof value.workspaceId !== 'string' || value.workspaceId.trim().length === 0) return false;
  if (typeof value.isOwnerWorkspace !== 'boolean') return false;
  if (typeof value.scope !== 'string') return false;
  if (typeof value.clientId !== 'string' || value.clientId.length === 0) return false;
  if (value.role !== undefined && typeof value.role !== 'string') return false;
  if (typeof value.exp !== 'number' || !Number.isFinite(value.exp)) return false;
  return true;
}

export async function verifyMcpAccessToken(
  token: string,
  env: AuthEnv,
): Promise<AuthUser | null> {
  if (!token.startsWith(MCP_ACCESS_TOKEN_PREFIX)) return null;
  const secret = getSessionSecret(env);
  if (!secret) return null;
  const raw = token.slice(MCP_ACCESS_TOKEN_PREFIX.length);
  const decoded = await verifyToken(raw, secret, MCP_ACCESS_SIGNING_PREFIX);
  if (!isValidMcpAccessPayload(decoded)) return null;
  if (decoded.exp <= nowSeconds()) return null;

  const workspaceId = asNonEmptyString(decoded.workspaceId);
  if (!workspaceId) return null;

  const scopes = decoded.scope
    .split(/\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const user: AuthUser = {
    id: decoded.sub,
    email: decoded.email,
    name: decoded.name,
    provider: 'api_key',
    workspaceId,
    isOwnerWorkspace: decoded.isOwnerWorkspace,
    mcpScopes: scopes,
  };
  const handle = normalizeOptHandle(decoded.handle);
  if (handle) user.handle = handle;
  const role = asNonEmptyString(decoded.role);
  if (role) user.role = role;
  return user;
}

async function lookupIdentityByTokenHash(
  token: string,
  db: D1Database,
  env: AuthEnv,
): Promise<AuthUser | null> {
  try {
    const tokenHash = await sha256Hex(token);
    let row: IdentityRow | null = null;
    try {
      row = await db
        .prepare(
          'SELECT id, handle, email, display_name, role, workspace_id FROM identities WHERE token_hash = ? LIMIT 1',
        )
        .bind(tokenHash)
        .first<IdentityRow>();
    } catch (innerErr) {
      const innerMsg = innerErr instanceof Error ? innerErr.message : String(innerErr);
      if (innerMsg.toLowerCase().includes('no such column') && innerMsg.toLowerCase().includes('workspace_id')) {
        row = await db
          .prepare(
            'SELECT id, handle, email, display_name, role FROM identities WHERE token_hash = ? LIMIT 1',
          )
          .bind(tokenHash)
          .first<IdentityRow>();
      } else {
        throw innerErr;
      }
    }

    if (!row) return null;
    const ownerWorkspaceId = getOwnerWorkspaceId(env);
    const workspaceId = asNonEmptyString(row.workspace_id) ?? ownerWorkspaceId;
    const isOwnerWorkspace = workspaceId === ownerWorkspaceId;
    const handle = normalizeOptHandle(row.handle);
    const email = asNonEmptyString(row.email) ?? (handle ? `${handle.slice(1)}@bloodboard.local` : 'agent@bloodboard.local');
    const name = asNonEmptyString(row.display_name) ?? handle ?? 'Agent Identity';
    const user: AuthUser = {
      id: `identity:${row.id}`,
      email,
      name,
      provider: 'api_key',
      workspaceId,
      isOwnerWorkspace,
    };
    if (handle) user.handle = handle;
    const role = asNonEmptyString(row.role);
    if (role) {
      user.role = role;
      if (role.toLowerCase() === 'observer') {
        user.mcpScopes = ['mcp:read'];
      }
    }
    return user;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.toLowerCase().includes('no such table')) {
      console.error('identities lookup failed');
    }
    return null;
  }
}

export async function authenticateSessionCookie(
  request: Request,
  env: AuthEnv,
): Promise<AuthUser | null> {
  const secret = getSessionSecret(env);
  if (!secret) {
    return null;
  }

  const sessionToken = getCookie(request, SESSION_COOKIE_NAME);
  if (!sessionToken) {
    return null;
  }

  const decoded = await verifyToken(sessionToken, secret, SESSION_SIGNING_PREFIX);
  if (!isValidSessionPayload(decoded)) {
    return null;
  }

  if (decoded.exp <= nowSeconds()) {
    return null;
  }

  if (!isSessionStillAuthorized(decoded, env)) {
    return null;
  }

  const workspaceId = asNonEmptyString(decoded.workspaceId);
  if (!workspaceId) {
    return null;
  }

  const user: AuthUser = {
    id: decoded.id,
    email: decoded.email,
    name: decoded.name,
    provider: decoded.provider,
    workspaceId,
    isOwnerWorkspace: decoded.isOwnerWorkspace,
  };
  if (decoded.avatarUrl) {
    user.avatarUrl = decoded.avatarUrl;
  }
  return user;
}

async function handleMe(request: Request, env: AuthEnv): Promise<Response> {
  const providers = getProvidersStatus(env);
  const user = await authenticateRequest(request, env);
  if (!user) {
    return jsonResponse({ authenticated: false, providers }, 401);
  }
  return jsonResponse({ authenticated: true, user, providers }, 200);
}

function handleLogout(): Response {
  return jsonResponse(
    { ok: true, authenticated: false },
    200,
    undefined,
    [clearSessionCookie(), clearStateCookie()],
  );
}

export async function authenticateRequest(
  request: Request,
  env: AuthEnv,
): Promise<AuthUser | null> {
  // 1. Bearer auth for headless MCP/agent clients:
  //    a) OAuth 2.1 MCP access token (bb_mcp_<payload>.<sig>)
  //    b) env BLOODBOARD_API_KEY (constant-time)
  //    c) SHA-256 hashed personal keys in D1 bb_api_keys
  //    d) SHA-256 hashed agent tokens in D1 identities.token_hash
  const bearer = extractBearerToken(request);
  if (bearer.present) {
    if (!bearer.token) {
      return null;
    }
    if (bearer.token.startsWith(MCP_ACCESS_TOKEN_PREFIX)) {
      return verifyMcpAccessToken(bearer.token, env);
    }
    const expectedKey = asNonEmptyString(env.BLOODBOARD_API_KEY);
    if (expectedKey) {
      const matches = await timingSafeStringEqual(bearer.token, expectedKey);
      if (matches) {
        const ownerWorkspaceId = getOwnerWorkspaceId(env);
        return {
          id: 'api_key',
          email: 'api-key@bloodboard.local',
          name: 'API Key Client',
          provider: 'api_key',
          workspaceId: ownerWorkspaceId,
          isOwnerWorkspace: true,
        };
      }
    }
    if (env.DB) {
      const apiKeyUser = await lookupPersonalApiKey(bearer.token, env.DB, env);
      if (apiKeyUser) return apiKeyUser;
      return lookupIdentityByTokenHash(bearer.token, env.DB, env);
    }
    return null;
  }

  // 2. Signed HttpOnly session cookie (HMAC-SHA256, 7-day expiry).
  return authenticateSessionCookie(request, env);
}

export async function handleAuthRequest(request: Request, env: AuthEnv): Promise<Response> {
  const url = new URL(request.url);
  const path = trimTrailingChar(url.pathname, '/') || '/';
  const method = request.method.toUpperCase();

  switch (path) {
    case '/auth/github':
      if (method !== 'GET') {
        return jsonResponse({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
      }
      return handleGithubStart(request, env);

    case '/auth/github/callback':
      if (method !== 'GET') {
        return jsonResponse({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
      }
      return handleGithubCallback(request, env);

    case '/auth/google':
      if (method !== 'GET') {
        return jsonResponse({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
      }
      return handleGoogleStart(request, env);

    case '/auth/google/callback':
      if (method !== 'GET') {
        return jsonResponse({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
      }
      return handleGoogleCallback(request, env);

    case '/auth/vercel':
      if (method !== 'GET') {
        return jsonResponse({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
      }
      return handleVercelStart(request, env);

    case '/auth/vercel/callback':
      if (method !== 'GET') {
        return jsonResponse({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
      }
      return handleVercelCallback(request, env);

    case '/auth/me':
      if (method !== 'GET') {
        return jsonResponse({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
      }
      return handleMe(request, env);

    case '/auth/logout':
      if (method !== 'POST') {
        return jsonResponse({ error: 'method_not_allowed' }, 405, { Allow: 'POST' });
      }
      return handleLogout();

    default:
      return jsonResponse({ error: 'not_found' }, 404);
  }
}

import { authenticateRequest, getProvidersStatus, handleAuthRequest } from './auth';
import { type Env, handleApiRequest, handleMcpRequest } from './d1-mcp';
import { handleLegalRequest } from './legal';
import { handleMcpOAuthRequest, handleOAuthDiscovery } from './mcp_oauth';
import { renderAppHtml } from './ui';
import { trimTrailingChar } from './string-trim';

const BASE_SECURITY_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

const HTML_SECURITY_HEADERS: Record<string, string> = {
  ...BASE_SECURITY_HEADERS,
  'Content-Type': 'text/html; charset=utf-8',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self' https://github.com https://accounts.google.com https://vercel.com",
};

const AUTH_RATE_WINDOW_MS = 60_000;
const AUTH_RATE_MAX = 30;
const authRateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkAuthRateLimit(request: Request): Response | null {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const now = Date.now();
  if (authRateBuckets.size > 2048) {
    for (const [k, v] of authRateBuckets) {
      if (v.resetAt <= now) authRateBuckets.delete(k);
    }
  }
  const bucket = authRateBuckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    authRateBuckets.set(ip, { count: 1, resetAt: now + AUTH_RATE_WINDOW_MS });
    return null;
  }
  bucket.count += 1;
  if (bucket.count > AUTH_RATE_MAX) {
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return new Response(
      JSON.stringify({ error: 'rate_limited', message: 'Too many authentication requests. Please retry shortly.' }),
      {
        status: 429,
        headers: {
          ...BASE_SECURITY_HEADERS,
          'Content-Type': 'application/json; charset=utf-8',
          'Retry-After': String(retryAfter),
        },
      },
    );
  }
  return null;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...BASE_SECURITY_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function unauthorizedJson(realm: string, resourceMetadataUrl?: string): Response {
  const challenge = resourceMetadataUrl
    ? `Bearer realm="${realm}", resource_metadata="${resourceMetadataUrl}"`
    : `Bearer realm="${realm}"`;
  return new Response(
    JSON.stringify({
      error: 'unauthorized',
      message: 'Authentication required. Sign in via GitHub/Google/Vercel OAuth or pass Authorization: Bearer <API_KEY>.',
    }),
    {
      status: 401,
      headers: {
        ...BASE_SECURITY_HEADERS,
        'Content-Type': 'application/json; charset=utf-8',
        'WWW-Authenticate': challenge,
      },
    },
  );
}

function isSpaRoute(pathname: string): boolean {
  if (pathname === '/' || pathname === '/index.html') {
    return true;
  }
  const lastSegment = pathname.slice(pathname.lastIndexOf('/') + 1);
  return !lastSegment.includes('.');
}

const worker: ExportedHandler<Env> = {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      const url = new URL(request.url);
      const { pathname } = url;
      const method = request.method.toUpperCase();

      if (pathname === '/health' && (method === 'GET' || method === 'HEAD')) {
        const body = {
          ok: true,
          service: 'bloodboard',
          runtime: 'cloudflare-workers-d1',
          demo_mode: false,
        };
        if (method === 'HEAD') {
          return new Response(null, {
            status: 200,
            headers: {
              ...BASE_SECURITY_HEADERS,
              'Content-Type': 'application/json; charset=utf-8',
            },
          });
        }
        return jsonResponse(body, 200);
      }

      if (pathname === '/favicon.ico' && (method === 'GET' || method === 'HEAD')) {
        const svg =
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0B0F17"/><path d="M32 10C32 10 14 29 14 41a18 18 0 0 0 36 0C50 29 32 10 32 10z" fill="#EF4444"/><path d="M25 36l5 5-5 5M33 46h8" stroke="#0B0F17" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
        return new Response(method === 'HEAD' ? null : svg, {
          status: 200,
          headers: {
            'Content-Type': 'image/svg+xml',
            'Cache-Control': 'public, max-age=86400',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      const discovery = handleOAuthDiscovery(request);
      if (discovery) {
        return discovery;
      }

      if (pathname === '/oauth/mcp' || pathname.startsWith('/oauth/mcp/')) {
        const normalizedOAuthPath = trimTrailingChar(pathname, '/');
        if (
          normalizedOAuthPath === '/oauth/mcp/register' ||
          normalizedOAuthPath === '/oauth/mcp/authorize' ||
          normalizedOAuthPath === '/oauth/mcp/token'
        ) {
          const limited = checkAuthRateLimit(request);
          if (limited) return limited;
        }
        return await handleMcpOAuthRequest(request, env);
      }

      if (pathname === '/auth' || pathname.startsWith('/auth/')) {
        if (pathname !== '/auth/me') {
          const limited = checkAuthRateLimit(request);
          if (limited) return limited;
        }
        return await handleAuthRequest(request, env);
      }

      if (pathname === '/mcp' || pathname === '/mcp/') {
        const user = await authenticateRequest(request, env);
        if (!user) {
          return unauthorizedJson(
            'bloodboard',
            `${url.origin}/.well-known/oauth-protected-resource`,
          );
        }
        return await handleMcpRequest(request, env, user);
      }

      if (pathname === '/v1' || pathname.startsWith('/v1/')) {
        const user = await authenticateRequest(request, env);
        if (!user) {
          return unauthorizedJson('bloodboard-api');
        }
        return await handleApiRequest(request, env, user);
      }

      const legal = handleLegalRequest(request);
      if (legal) {
        return legal;
      }

      if ((method === 'GET' || method === 'HEAD') && isSpaRoute(pathname)) {
        const user = await authenticateRequest(request, env);
        const providers = getProvidersStatus(env);
        const html = renderAppHtml({ providers, user });
        return new Response(method === 'HEAD' ? null : html, {
          status: 200,
          headers: HTML_SECURITY_HEADERS,
        });
      }

      return jsonResponse({ error: 'not_found', path: pathname }, 404);
    } catch (err) {
      console.error('bloodboard-edge unhandled error:', err instanceof Error ? err.message : String(err));
      return jsonResponse({ error: 'internal_error', message: 'Internal server error' }, 500);
    }
  },
};

export default worker;

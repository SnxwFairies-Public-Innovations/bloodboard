import { authenticateRequest, getProvidersStatus, handleAuthRequest } from './auth';
import { type Env, handleApiRequest, handleMcpRequest } from './d1-mcp';
import { renderAppHtml } from './ui';

const BASE_SECURITY_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

const HTML_SECURITY_HEADERS: Record<string, string> = {
  ...BASE_SECURITY_HEADERS,
  'Content-Type': 'text/html; charset=utf-8',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...BASE_SECURITY_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function unauthorizedJson(realm: string): Response {
  return new Response(
    JSON.stringify({
      error: 'unauthorized',
      message: 'Authentication required. Sign in via GitHub/Google OAuth or pass Authorization: Bearer <BLOODBOARD_API_KEY>.',
    }),
    {
      status: 401,
      headers: {
        ...BASE_SECURITY_HEADERS,
        'Content-Type': 'application/json; charset=utf-8',
        'WWW-Authenticate': `Bearer realm="${realm}"`,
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
        return new Response(null, { status: 204, headers: BASE_SECURITY_HEADERS });
      }

      if (pathname === '/auth' || pathname.startsWith('/auth/')) {
        return await handleAuthRequest(request, env);
      }

      if (pathname === '/mcp' || pathname === '/mcp/') {
        const user = await authenticateRequest(request, env);
        if (!user) {
          return unauthorizedJson('bloodboard-mcp');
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

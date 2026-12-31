import { corsHeaders, isAllowedOrigin } from './cors.ts';

export default {
  fetch(request: Request, env: Env): Response {
    const origin = request.headers.get('Origin');
    const allowed = isAllowedOrigin(origin, env.ALLOWED_ORIGINS);

    // A browser on another site must not be able to use this API.
    if (origin !== null && !allowed) {
      return new Response('Forbidden', { status: 403 });
    }

    const headers = allowed ? corsHeaders(origin) : {};

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    const { pathname } = new URL(request.url);
    if (request.method === 'GET' && pathname === '/health') {
      return Response.json({ status: 'ok' }, { headers });
    }

    return Response.json({ error: 'not_found' }, { status: 404, headers });
  },
} satisfies ExportedHandler<Env>;

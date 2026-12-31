/** True when the request's Origin header is exactly one of the configured origins. */
export function isAllowedOrigin(origin: string | null, allowList: string): origin is string {
  if (origin === null) return false;
  return allowList
    .split(',')
    .map((entry) => entry.trim())
    .includes(origin);
}

export function corsHeaders(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

/**
 * Who counts as one client for the rate limit. A home connection owns a whole IPv6 block (/64)
 * and can change addresses freely, so only the first four groups identify it.
 */
export function clientKey(ip: string): string {
  if (!ip.includes(':')) return ip;
  // "::" stands for as many zero groups as are missing to make eight.
  const [head = '', tail] = ip.split('::');
  const groups = head === '' ? [] : head.split(':');
  if (tail !== undefined) {
    const missing = 8 - groups.length - (tail === '' ? 0 : tail.split(':').length);
    groups.push(...Array<string>(missing).fill('0'));
  }
  return groups.slice(0, 4).join(':');
}

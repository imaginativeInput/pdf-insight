import { describe, expect, it } from 'vitest';
import { clientKey } from './clientKey.ts';

describe('clientKey', () => {
  it('keeps an IPv4 address', () => {
    expect(clientKey('203.0.113.7')).toBe('203.0.113.7');
  });

  it('gives all addresses of one IPv6 network the same key', () => {
    expect(clientKey('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe('2001:db8:1:2');
    expect(clientKey('2001:db8:1:2::9')).toBe('2001:db8:1:2');
  });

  it('fills in the zeros of a shortened address', () => {
    expect(clientKey('2001:db8::1')).toBe('2001:db8:0:0');
    expect(clientKey('::1')).toBe('0:0:0:0');
  });
});

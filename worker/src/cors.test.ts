import { describe, expect, it } from 'vitest';
import { isAllowedOrigin } from './cors.ts';

const ALLOW_LIST = 'https://imaginativeinput.github.io, http://localhost:5173';

describe('isAllowedOrigin', () => {
  it('accepts configured origins', () => {
    expect(isAllowedOrigin('https://imaginativeinput.github.io', ALLOW_LIST)).toBe(true);
    expect(isAllowedOrigin('http://localhost:5173', ALLOW_LIST)).toBe(true);
  });

  it('rejects a missing or foreign origin', () => {
    expect(isAllowedOrigin(null, ALLOW_LIST)).toBe(false);
    expect(isAllowedOrigin('https://example.com', ALLOW_LIST)).toBe(false);
  });

  it('rejects an origin that only starts like an allowed one', () => {
    expect(isAllowedOrigin('https://imaginativeinput.github.io.evil.test', ALLOW_LIST)).toBe(false);
  });
});

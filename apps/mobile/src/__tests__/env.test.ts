import { assertSecureApiUrl } from '../config/env';

describe('assertSecureApiUrl', () => {
  it('allows http only in development', () => {
    expect(assertSecureApiUrl('http://localhost:4000', true)).toBe('http://localhost:4000');
    expect(() => assertSecureApiUrl('http://api.example.com', false)).toThrow(/https/);
    expect(() => assertSecureApiUrl(undefined, false)).toThrow();
    expect(assertSecureApiUrl('https://api.example.com/', false)).toBe('https://api.example.com');
  });
});

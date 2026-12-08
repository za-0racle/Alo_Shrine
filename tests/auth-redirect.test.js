import { describe, it, expect } from 'vitest';
import { recoveryRedirect } from '../src/js/auth-redirect.js';
describe('password recovery redirect', () => {
  it('uses the canonical production domain for production and preview hosts', () => {
    for (const url of ['https://aloshrine.ink', 'https://www.aloshrine.ink', 'https://example.vercel.app']) {
      expect(recoveryRedirect(new URL(url))).toBe('https://aloshrine.ink/admin.html');
    }
  });
  it('supports local development without changing its port', () => {
    expect(recoveryRedirect(new URL('http://localhost:5173'))).toBe('http://localhost:5173/admin.html');
    expect(recoveryRedirect(new URL('http://127.0.0.1:5173'))).toBe('http://127.0.0.1:5173/admin.html');
  });
});

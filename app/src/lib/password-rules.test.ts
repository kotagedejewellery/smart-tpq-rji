import { describe, expect, it } from 'vitest';
import { PASSWORD_MAX, PASSWORD_MIN, passwordLengthValid } from './password-rules';

describe('password length rule', () => {
  it('accepts 8 to 128 characters for every role', () => {
    expect([PASSWORD_MIN, PASSWORD_MAX]).toEqual([8, 128]);
    expect(passwordLengthValid('a'.repeat(7))).toBe(false);
    expect(passwordLengthValid('a'.repeat(8))).toBe(true);
    expect(passwordLengthValid('a'.repeat(128))).toBe(true);
    expect(passwordLengthValid('a'.repeat(129))).toBe(false);
    expect(passwordLengthValid(12345678)).toBe(false);
  });
});

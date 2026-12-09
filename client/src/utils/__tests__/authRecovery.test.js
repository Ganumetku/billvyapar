import { describe, it, expect } from 'vitest';
import { parseAuthRedirectError } from '../authRecovery';

describe('parseAuthRedirectError', () => {
  it('returns null when no error parameters exist', () => {
    expect(parseAuthRedirectError('', '')).toBeNull();
    expect(parseAuthRedirectError('#access_token=abc&type=recovery', '')).toBeNull();
  });

  it('parses expired OTP link errors from hash fragment', () => {
    const res = parseAuthRedirectError(
      '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired',
      ''
    );
    expect(res).toEqual({
      code: 'otp_expired',
      message: 'This password reset link is invalid or has expired. Please request a fresh reset link.'
    });
  });

  it('parses generic auth errors from query string', () => {
    const res = parseAuthRedirectError(
      '',
      '?error=server_error&error_description=Temporary+failure'
    );
    expect(res).toEqual({
      code: 'server_error',
      message: 'Temporary failure'
    });
  });
});

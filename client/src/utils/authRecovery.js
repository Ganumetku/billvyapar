/**
 * Parses Supabase Auth errors returned in the URL hash or query string
 * (e.g. #error=access_denied&error_code=otp_expired&error_description=...).
 */
export function parseAuthRedirectError(hash = '', search = '') {
  const cleanHash = (hash || '').replace(/^#/, '');
  const cleanSearch = (search || '').replace(/^\?/, '');

  const hashParams = new URLSearchParams(cleanHash);
  const queryParams = new URLSearchParams(cleanSearch);

  const errorCode = hashParams.get('error_code') || queryParams.get('error_code') || '';
  const error = hashParams.get('error') || queryParams.get('error') || '';
  const description = hashParams.get('error_description') || queryParams.get('error_description') || '';

  if (!error && !errorCode && !description) {
    return null;
  }

  if (errorCode === 'otp_expired' || description.toLowerCase().includes('expired')) {
    return {
      code: errorCode || 'otp_expired',
      message: 'This password reset link is invalid or has expired. Please request a fresh reset link.'
    };
  }

  return {
    code: errorCode || error || 'auth_error',
    message: description || 'Authentication link could not be verified. Please try again.'
  };
}

/**
 * Shared Tenant ID utility to guarantee consistent tenant storage keys 
 * across all pages, components, and API interceptors.
 */
export function getTenantId() {
  try {
    const activeSession = localStorage.getItem('gst_app_active_session');
    if (activeSession) {
      const parsed = JSON.parse(activeSession);
      if (parsed.email) {
        const cleanEmail = parsed.email.toLowerCase().trim();
        return 'user_' + btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16);
      }
      if (parsed.uid) {
        const cleanUid = parsed.uid.replace(/^user_/, '');
        return 'user_' + cleanUid;
      }
    }
    const demoToken = localStorage.getItem('demo_token');
    if (demoToken) {
      const clean = demoToken.replace(/^token_/, '').replace(/^user_/, '');
      return 'user_' + clean;
    }
  } catch (e) {}
  return 'default_tenant';
}

import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../services/supabase';
import { freeProEndDateFrom } from '../utils/plan';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(!isSupabaseConfigured());
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash.includes('type=recovery');
  });

  // Helper to normalize Supabase Auth User object
  const formatUser = (user) => {
    if (!user) return null;
    const metadata = user.user_metadata || {};
    return {
      uid: user.id,
      id: user.id,
      email: user.email,
      emailVerified: Boolean(user.email_confirmed_at),
      displayName: metadata.business_name || metadata.full_name || user.email?.split('@')[0] || 'Business Owner',
      businessName: metadata.business_name || 'My Business',
      phone: metadata.phone || '',
      createdAt: user.created_at,
      app_metadata: user.app_metadata || {},
      user_metadata: user.user_metadata || {},
      role: user.app_metadata?.role || user.user_metadata?.role || 'user'
    };
  };

  useEffect(() => {
    // Security Cleanup: Purge legacy insecure plaintext password databases from visitor localStorage
    try {
      localStorage.removeItem('gst_app_users_db');
      localStorage.removeItem('demo_token');
      localStorage.removeItem('gst_app_active_session');
    } catch (e) {}

    if (isSupabaseConfigured() && supabase) {
      setIsDemo(false);
      
      // 1. Get initial authenticated session
      supabase.auth.getSession().then(({ data: { session }, error }) => {
        if (!error && session?.user) {
          setCurrentUser(formatUser(session.user));
        } else {
          setCurrentUser(null);
        }
        setLoading(false);
      }).catch((err) => {
        console.warn('Supabase auth session initialization:', err);
        setCurrentUser(null);
        setLoading(false);
      });

      // 2. Listen to real-time auth state changes (login, logout, token refresh, password recovery)
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          setPasswordRecoveryMode(true);
        } else if (event === 'SIGNED_OUT') {
          setPasswordRecoveryMode(false);
        }

        if (session?.user) {
          setCurrentUser(formatUser(session.user));
        } else {
          setCurrentUser(null);
        }
        setLoading(false);
      });

      return () => {
        subscription?.unsubscribe();
      };
    } else {
      // Offline / Demo notice without hardcoded credentials
      setIsDemo(true);
      setCurrentUser(null);
      setLoading(false);
    }
  }, []);

  const formatAuthError = (err) => {
    if (!err) {
      return new Error('Authentication failed. Please try again.');
    }
    const msg = String(err.message || '');
    if (
      err.name === 'AuthRetryableFetchError' ||
      msg === 'Failed to fetch' ||
      msg.toLowerCase().includes('networkerror') ||
      err.status === 0
    ) {
      return new Error(
        'Unable to reach server (network/DNS blocked or offline). Please check your internet connection, disable any VPN/ad-blocker, and try again.'
      );
    }
    return err;
  };

  /**
   * Supabase Auth: Register new user with server-side bcrypt password hashing
   */
  async function signup(email, password, businessName, phone = '') {
    if (!isSupabaseConfigured() || !supabase) {
      throw new Error(
        'Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment to register accounts.'
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanBusinessName = (businessName || '').trim() || 'My Business';
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: password,
      options: {
        data: {
          business_name: cleanBusinessName,
          phone: phone || ''
        }
      }
    });

    if (error) {
      throw formatAuthError(error);
    }

    if (data.user) {
      const formatted = formatUser(data.user);
      if (data.session) {
        // Ensure initial business profile & 1-year free Pro subscription are upserted
        try {
          await supabase.from('business_profiles').upsert({
            user_id: data.user.id,
            trade_name: cleanBusinessName,
            email: cleanEmail,
            phone: phone || ''
          }, { onConflict: 'user_id' });
        } catch (e) {
          console.warn('Initial profile sync note:', e);
        }

        try {
          await supabase.from('subscriptions').upsert({
            user_id: data.user.id,
            plan: 'FREE_TRIAL',
            status: 'ACTIVE',
            is_pro: false,
            trial_start_date: new Date().toISOString(),
            trial_end_date: freeProEndDateFrom()
          }, { onConflict: 'user_id' });
        } catch (e) {
          console.warn('Initial subscription sync note:', e);
        }
        setCurrentUser(formatted);
      }
      return formatted;
    }

    return null;
  }

  /**
   * Supabase Auth: Authenticate user via verified JWT tokens
   */
  async function login(email, password) {
    if (!isSupabaseConfigured() || !supabase) {
      throw new Error(
        'Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment to sign in.'
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: password
    });

    if (error) {
      throw formatAuthError(error);
    }

    if (data.user) {
      const formatted = formatUser(data.user);
      setCurrentUser(formatted);
      return formatted;
    }

    return null;
  }

  /**
   * Supabase Auth: Securely sign out and terminate session
   */
  async function logout() {
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.warn('SignOut error:', err);
      }
    }
    setCurrentUser(null);
  }

  /**
   * Supabase Auth: Send secure password reset email
   */
  async function resetPassword(email) {
    if (!isSupabaseConfigured() || !supabase) {
      throw new Error(
        'Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.'
      );
    }

    const cleanEmail = (email || '').toLowerCase().trim();
    const { data, error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/reset-password`
    });

    if (error) {
      throw formatAuthError(error);
    }

    return data;
  }

  /**
   * Supabase Auth: Complete password reset / update password for authenticated recovery session
   */
  async function updatePassword(newPassword) {
    if (!isSupabaseConfigured() || !supabase) {
      throw new Error(
        'Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.'
      );
    }

    const { data, error } = await supabase.auth.updateUser({
      password: newPassword
    });

    if (error) {
      throw formatAuthError(error);
    }

    setPasswordRecoveryMode(false);
    if (data?.user) {
      setCurrentUser(formatUser(data.user));
    }
    return data;
  }

  const clearPasswordRecovery = () => setPasswordRecoveryMode(false);

  const value = {
    currentUser,
    isDemo,
    passwordRecoveryMode,
    clearPasswordRecovery,
    signup,
    login,
    logout,
    resetPassword,
    updatePassword
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

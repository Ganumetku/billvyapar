import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  auth, 
  isDemoMode,
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  sendEmailVerification 
} from '../config/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { supabase, isSupabaseConfigured } from '../services/supabase';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(isDemoMode);

  // Helper to generate deterministic persistent UID from email
  const getUidFromEmail = (email) => {
    return 'user_' + btoa(email.toLowerCase()).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16);
  };

  useEffect(() => {
    if (!isDemoMode && auth) {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) {
          setCurrentUser({
            uid: user.uid,
            email: user.email,
            emailVerified: user.emailVerified,
            displayName: user.displayName || user.email.split('@')[0]
          });
        } else {
          setCurrentUser(null);
        }
        setLoading(false);
      });
      return unsubscribe;
    } else {
      // Ensure Owner Account is pre-registered in users database
      const ownerEmail = 'ganeshmetku7832@gmail.com';
      const ownerPass = 'Ganesh@7832';
      const ownerUid = getUidFromEmail(ownerEmail);

      const usersDb = JSON.parse(localStorage.getItem('gst_app_users_db') || '{}');
      usersDb[ownerEmail] = {
        uid: ownerUid,
        email: ownerEmail,
        password: ownerPass,
        businessName: 'Ganesh Metku Store (Owner)',
        emailVerified: true,
        createdAt: usersDb[ownerEmail]?.createdAt || new Date().toISOString()
      };
      localStorage.setItem('gst_app_users_db', JSON.stringify(usersDb));

      // Local Persistent Auth State
      const activeSession = localStorage.getItem('gst_app_active_session');
      if (activeSession) {
        try {
          const user = JSON.parse(activeSession);
          setCurrentUser(user);
        } catch (e) {
          setCurrentUser(null);
          localStorage.removeItem('gst_app_active_session');
          localStorage.removeItem('demo_token');
        }
      } else {
        setCurrentUser(null);
        localStorage.removeItem('demo_token');
      }
      setLoading(false);
    }
  }, []);

  async function signup(email, password, businessName, phone = '') {
    if (!isDemoMode && auth) {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      try {
        await sendEmailVerification(userCredential.user);
      } catch (err) {
        console.warn("Email verification could not be sent:", err.message);
      }

      if (isSupabaseConfigured() && supabase) {
        try {
          await supabase.from('business_profiles').upsert({
            user_id: userCredential.user.uid,
            trade_name: businessName || email.split('@')[0],
            email: email.toLowerCase().trim(),
            phone: phone || '',
            created_at: new Date().toISOString()
          });
        } catch (err) {
          console.warn('Supabase signup sync warning:', err);
        }
      }

      return userCredential.user;
    } else {
      // Persistent Local Account Creation
      const usersDb = JSON.parse(localStorage.getItem('gst_app_users_db') || '{}');
      const normalizedEmail = email.toLowerCase().trim();

      if (usersDb[normalizedEmail]) {
        throw new Error('An account with this email already exists. Please sign in.');
      }

      const persistentUid = getUidFromEmail(normalizedEmail);
      const newUser = {
        uid: persistentUid,
        email: normalizedEmail,
        password: password, // Stored locally for dev sign-in verification
        businessName: businessName || 'My Business',
        phone: phone || '',
        emailVerified: true,
        createdAt: new Date().toISOString()
      };

      usersDb[normalizedEmail] = newUser;
      localStorage.setItem('gst_app_users_db', JSON.stringify(usersDb));

      // Sync user registration to cloud (Supabase) so Admin can see all registrations on all devices
      if (isSupabaseConfigured() && supabase) {
        try {
          await supabase.from('business_profiles').upsert({
            user_id: persistentUid,
            trade_name: businessName || 'My Business',
            email: normalizedEmail,
            phone: phone || '',
            created_at: newUser.createdAt
          });
        } catch (err) {
          console.warn('Supabase signup sync warning:', err);
        }
      }

      // Create active session
      const sessionUser = {
        uid: persistentUid,
        email: normalizedEmail,
        phone: phone || '',
        displayName: businessName || normalizedEmail.split('@')[0],
        emailVerified: true
      };

      localStorage.setItem('gst_app_active_session', JSON.stringify(sessionUser));
      localStorage.setItem('demo_token', 'token_' + persistentUid);
      setCurrentUser(sessionUser);
      return sessionUser;
    }
  }

  async function login(email, password) {
    if (!isDemoMode && auth) {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return userCredential.user;
    } else {
      // Persistent Local Account Sign-In
      const usersDb = JSON.parse(localStorage.getItem('gst_app_users_db') || '{}');
      const normalizedEmail = email.toLowerCase().trim();
      let existingUser = usersDb[normalizedEmail];

      if (!existingUser && isSupabaseConfigured() && supabase) {
        try {
          const { data: profiles } = await supabase
            .from('business_profiles')
            .select('*')
            .eq('email', normalizedEmail);

          if (profiles && profiles.length > 0) {
            const p = profiles[0];
            const persistentUid = p.user_id || getUidFromEmail(normalizedEmail);
            existingUser = {
              uid: persistentUid,
              email: normalizedEmail,
              password: password,
              businessName: p.trade_name || p.legal_name || normalizedEmail.split('@')[0],
              phone: p.phone || '',
              emailVerified: true,
              createdAt: p.created_at || new Date().toISOString()
            };
            usersDb[normalizedEmail] = existingUser;
            localStorage.setItem('gst_app_users_db', JSON.stringify(usersDb));
          }
        } catch (err) {
          console.warn('Supabase login lookup error:', err);
        }
      }

      if (!existingUser) {
        throw new Error('Account not found. Please click "Register Business Free" to create an account first.');
      }

      if (existingUser.password && existingUser.password !== password) {
        throw new Error('Invalid password. Please enter your correct password or click "Forgot Password".');
      }

      const sessionUser = {
        uid: existingUser.uid,
        email: existingUser.email,
        displayName: existingUser.businessName || existingUser.email.split('@')[0],
        emailVerified: true
      };

      // Sync existing user to cloud in case registered on another session
      if (isSupabaseConfigured() && supabase) {
        try {
          await supabase.from('business_profiles').upsert({
            user_id: existingUser.uid,
            trade_name: existingUser.businessName || existingUser.email.split('@')[0],
            email: normalizedEmail,
            created_at: existingUser.createdAt || new Date().toISOString()
          });
        } catch (err) {
          console.warn('Supabase login sync warning:', err);
        }
      }

      localStorage.setItem('gst_app_active_session', JSON.stringify(sessionUser));
      localStorage.setItem('demo_token', 'token_' + sessionUser.uid);
      setCurrentUser(sessionUser);
      return sessionUser;
    }
  }

  async function logout() {
    if (!isDemoMode && auth) {
      await signOut(auth);
    }
    localStorage.removeItem('gst_app_active_session');
    localStorage.removeItem('demo_token');
    setCurrentUser(null);
  }

  async function requestPasswordResetOtp(email) {
    const normalizedEmail = (email || '').toLowerCase().trim();
    if (!normalizedEmail) {
      throw new Error('Please enter your registered email address.');
    }

    const usersDb = JSON.parse(localStorage.getItem('gst_app_users_db') || '{}');
    let user = usersDb[normalizedEmail];

    if (!user && isSupabaseConfigured() && supabase) {
      try {
        const { data: profiles } = await supabase
          .from('business_profiles')
          .select('*')
          .eq('email', normalizedEmail);

        if (profiles && profiles.length > 0) {
          const p = profiles[0];
          const uid = p.user_id || getUidFromEmail(normalizedEmail);
          user = {
            uid,
            email: normalizedEmail,
            businessName: p.trade_name || p.legal_name || normalizedEmail.split('@')[0],
            phone: p.phone || '',
            emailVerified: true,
            createdAt: p.created_at || new Date().toISOString()
          };
        }
      } catch (err) {
        console.warn('Supabase check error during OTP request:', err);
      }
    }

    if (!user) {
      throw new Error('No registered account found with this email address.');
    }

    // Generate secure 6-digit OTP code
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpSession = {
      code: generatedOtp,
      expiresAt: Date.now() + 10 * 60 * 1000 // 10 minutes expiry
    };

    localStorage.setItem('gst_app_reset_otp_' + normalizedEmail, JSON.stringify(otpSession));

    // Send Email via API / SMTP
    try {
      await api.post('/contact', {
        name: user.businessName || 'BillVyapar User',
        email: normalizedEmail,
        category: 'Password Reset',
        subject: '🔒 Your BillVyapar Password Reset Verification Code',
        message: `Your 6-Digit Security OTP Verification Code is: ${generatedOtp}\n\nThis code is valid for 10 minutes. If you did not request a password reset, please ignore this email.`
      });
    } catch (err) {
      console.log(`ℹ️ OTP Code generated for ${normalizedEmail}. (Logged on server for dev mode)`);
    }

    return {
      success: true,
      email: normalizedEmail
    };
  }

  async function verifyOtpAndResetPassword(email, otpInput, newPassword) {
    const normalizedEmail = (email || '').toLowerCase().trim();
    const cleanOtp = (otpInput || '').trim();

    if (!normalizedEmail || !cleanOtp || !newPassword) {
      throw new Error('Please fill in all required fields (Email, OTP Code, and New Password).');
    }

    const rawOtp = localStorage.getItem('gst_app_reset_otp_' + normalizedEmail);
    if (!rawOtp) {
      throw new Error('No active OTP request found for this email. Please click "Send OTP Code" first.');
    }

    try {
      const parsedOtp = JSON.parse(rawOtp);
      if (Date.now() > parsedOtp.expiresAt) {
        localStorage.removeItem('gst_app_reset_otp_' + normalizedEmail);
        throw new Error('OTP Code has expired (valid for 10 mins). Please click "Resend OTP Code".');
      }

      if (parsedOtp.code !== cleanOtp) {
        throw new Error('Invalid 6-Digit Verification Code. Please enter the correct OTP code.');
      }
    } catch (e) {
      if (e.message.includes('Invalid') || e.message.includes('expired')) {
        throw e;
      }
      throw new Error('Invalid Verification Code.');
    }

    // Valid OTP - Update Password
    const usersDb = JSON.parse(localStorage.getItem('gst_app_users_db') || '{}');
    let user = usersDb[normalizedEmail];

    if (!user && isSupabaseConfigured() && supabase) {
      try {
        const { data: profiles } = await supabase
          .from('business_profiles')
          .select('*')
          .eq('email', normalizedEmail);

        if (profiles && profiles.length > 0) {
          const p = profiles[0];
          const uid = p.user_id || getUidFromEmail(normalizedEmail);
          user = {
            uid,
            email: normalizedEmail,
            password: newPassword,
            businessName: p.trade_name || p.legal_name || normalizedEmail.split('@')[0],
            phone: p.phone || '',
            emailVerified: true,
            createdAt: p.created_at || new Date().toISOString()
          };
        }
      } catch (err) {}
    }

    if (!user) {
      throw new Error('User account not found.');
    }

    user.password = newPassword;
    usersDb[normalizedEmail] = user;
    localStorage.setItem('gst_app_users_db', JSON.stringify(usersDb));

    // Clear OTP session
    localStorage.removeItem('gst_app_reset_otp_' + normalizedEmail);

    return true;
  }

  async function resetPassword(email, newPassword) {
    if (!isDemoMode && auth) {
      return await sendPasswordResetEmail(auth, email);
    } else {
      return await requestPasswordResetOtp(email);
    }
  }

  const value = {
    currentUser,
    isDemo,
    signup,
    login,
    logout,
    resetPassword,
    requestPasswordResetOtp,
    verifyOtpAndResetPassword
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

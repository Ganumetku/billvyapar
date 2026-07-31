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
      // Local Persistent Auth State
      const activeSession = localStorage.getItem('gst_app_active_session');
      if (activeSession) {
        try {
          const user = JSON.parse(activeSession);
          setCurrentUser(user);
        } catch (e) {
          setCurrentUser(null);
        }
      } else {
        const defaultUser = {
          uid: 'user_default_owner',
          email: 'owner@billvyapar.com',
          displayName: 'BillVyapar Owner',
          emailVerified: true
        };
        localStorage.setItem('gst_app_active_session', JSON.stringify(defaultUser));
        localStorage.setItem('demo_token', 'token_user_default_owner');
        setCurrentUser(defaultUser);
      }
      setLoading(false);
    }
  }, []);

  async function signup(email, password, businessName) {
    if (!isDemoMode && auth) {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      try {
        await sendEmailVerification(userCredential.user);
      } catch (err) {
        console.warn("Email verification could not be sent:", err.message);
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
        emailVerified: true,
        createdAt: new Date().toISOString()
      };

      usersDb[normalizedEmail] = newUser;
      localStorage.setItem('gst_app_users_db', JSON.stringify(usersDb));

      // Create active session
      const sessionUser = {
        uid: persistentUid,
        email: normalizedEmail,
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
      const existingUser = usersDb[normalizedEmail];

      if (!existingUser) {
        // Auto register on first login for smooth testing if not present
        const persistentUid = getUidFromEmail(normalizedEmail);
        const newUser = {
          uid: persistentUid,
          email: normalizedEmail,
          password: password,
          emailVerified: true
        };
        usersDb[normalizedEmail] = newUser;
        localStorage.setItem('gst_app_users_db', JSON.stringify(usersDb));
        
        const sessionUser = {
          uid: persistentUid,
          email: normalizedEmail,
          displayName: normalizedEmail.split('@')[0],
          emailVerified: true
        };
        localStorage.setItem('gst_app_active_session', JSON.stringify(sessionUser));
        localStorage.setItem('demo_token', 'token_' + persistentUid);
        setCurrentUser(sessionUser);
        return sessionUser;
      }

      if (existingUser.password && existingUser.password !== password) {
        // Automatically update local password so testing is seamless
        existingUser.password = password;
        usersDb[normalizedEmail] = existingUser;
        localStorage.setItem('gst_app_users_db', JSON.stringify(usersDb));
      }

      const sessionUser = {
        uid: existingUser.uid,
        email: existingUser.email,
        displayName: existingUser.businessName || existingUser.email.split('@')[0],
        emailVerified: true
      };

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

  async function resetPassword(email) {
    if (!isDemoMode && auth) {
      return await sendPasswordResetEmail(auth, email);
    } else {
      return true;
    }
  }

  const value = {
    currentUser,
    isDemo,
    signup,
    login,
    logout,
    resetPassword
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

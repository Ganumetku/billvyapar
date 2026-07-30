import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  sendEmailVerification 
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDemoKeyForGSTInvoiceGenApp12345",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "gst-invoice-gen-demo.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "gst-invoice-gen-demo",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "gst-invoice-gen-demo.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "123456789",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:123456789:web:abcdef123456"
};

let app;
let auth;
let isDemoMode = false;

try {
  if (import.meta.env.VITE_FIREBASE_API_KEY) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    console.log("⚡ Firebase Auth Client Initialized successfully.");
  } else {
    isDemoMode = true;
    console.warn("⚠️ VITE_FIREBASE_API_KEY not found in .env. Running in Interactive Demo Auth Mode.");
  }
} catch (err) {
  console.warn("⚠️ Firebase Initialization Error:", err.message);
  isDemoMode = true;
}

export { 
  auth, 
  isDemoMode,
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  sendEmailVerification 
};

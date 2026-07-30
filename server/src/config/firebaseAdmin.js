const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

let initialized = false;

try {
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH 
    ? path.resolve(process.cwd(), process.env.FIREBASE_SERVICE_ACCOUNT_PATH)
    : path.resolve(__dirname, '../../firebase-service-account.json');

  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = require(serviceAccountPath);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    initialized = true;
    console.log('✅ Firebase Admin SDK initialized with Service Account Credentials.');
  } else if (process.env.FIREBASE_PROJECT_ID) {
    admin.initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID
    });
    initialized = true;
    console.log('✅ Firebase Admin SDK initialized with Default Project Credentials.');
  } else {
    console.warn('⚠️ No Firebase Service Account found. Running in Development Verification Mode.');
  }
} catch (error) {
  console.warn('⚠️ Firebase Admin Initialization Warning:', error.message);
}

module.exports = {
  admin,
  isInitialized: () => initialized
};

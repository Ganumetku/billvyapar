const jwt = require('jsonwebtoken');
const { admin, isInitialized } = require('../config/firebaseAdmin');

/**
 * Middleware to verify Authenticated JWT and inject strictly bound Tenant ID (uid).
 * Rejects all unverified, spoofed, or plaintext token strings.
 */
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Missing or invalid Authorization header'
      });
    }

    const token = authHeader.split('Bearer ')[1].trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Token is empty'
      });
    }

    // Explicitly reject legacy insecure dev token strings (SEC-03 Fix)
    if (token.startsWith('token_') || token.startsWith('dev-')) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Insecure token strings are strictly prohibited'
      });
    }

    // 1. Supabase JWT Verification
    const supabaseSecret = process.env.SUPABASE_JWT_SECRET;
    if (supabaseSecret) {
      try {
        const decoded = jwt.verify(token, supabaseSecret);
        req.user = decoded;
        req.tenantId = decoded.sub || decoded.uid;
        return next();
      } catch (err) {
        // Fallthrough if token was not signed by Supabase
      }
    }

    // 2. Firebase Admin Verification (if configured)
    if (isInitialized()) {
      const decodedToken = await admin.auth().verifyIdToken(token);
      req.user = decodedToken;
      req.tenantId = decodedToken.uid;
      return next();
    }

    // If no provider can cryptographically verify the JWT: Reject
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: Cryptographic token verification failed'
    });
  } catch (error) {
    console.error('Auth Middleware Verification Error:', error.message);
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: Invalid authentication token'
    });
  }
};

module.exports = { verifyToken };

const { admin, isInitialized } = require('../config/firebaseAdmin');

/**
 * Middleware to verify Firebase ID Token and inject Tenant ID (uid) for multi-tenancy.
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

    const token = authHeader.split('Bearer ')[1];

    if (isInitialized()) {
      const decodedToken = await admin.auth().verifyIdToken(token);
      req.user = decodedToken;
      // Multi-Tenant enforcement: Tenant ID is strictly bound to the authenticated User UID
      req.tenantId = decodedToken.uid;
      return next();
    } else {
      // Dynamic Local Authentication Mode
      let tenantId = 'dev-tenant-123';
      if (token && token.startsWith('token_')) {
        tenantId = token.replace('token_', '');
      }

      req.user = {
        uid: tenantId,
        email: 'user@business.in',
        email_verified: true
      };
      req.tenantId = tenantId;
      return next();
    }
  } catch (error) {
    console.error('Auth Middleware Error:', error.message);
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: Invalid authentication token'
    });
  }
};

module.exports = { verifyToken };

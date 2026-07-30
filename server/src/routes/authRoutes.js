const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { isInitialized } = require('../config/firebaseAdmin');

// Public Health Check
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'GST Invoice Generator API',
    firebaseAdminReady: isInitialized(),
    timestamp: new Date().toISOString()
  });
});

// Protected Current User & Multi-Tenant Info Endpoint
router.get('/me', verifyToken, (req, res) => {
  res.json({
    success: true,
    data: {
      uid: req.user.uid,
      tenantId: req.tenantId,
      email: req.user.email,
      emailVerified: req.user.email_verified || false
    }
  });
});

module.exports = router;

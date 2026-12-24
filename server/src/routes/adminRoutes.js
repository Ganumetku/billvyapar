const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { isInitialized, admin } = require('../config/firebaseAdmin');
const { readDb, writeDb } = require('../utils/db');

// List of allowed admin emails or default master owner
const ALLOWED_ADMINS = [
  'ganeshmetku7832@gmail.com',
  'user@business.in' // dev mode fallback
];

// Helper to check admin permission
const requireAdmin = (req, res, next) => {
  const email = (req.user?.email || '').toLowerCase().trim();
  // In development mode or for specified owner emails, grant full access
  const isDev = process.env.NODE_ENV !== 'production';
  if (isDev || ALLOWED_ADMINS.includes(email) || email.endsWith('@admin.com')) {
    return next();
  }
  return res.status(403).json({ success: false, error: 'Access denied: Super Admin only' });
};

// GET /api/admin/users - List all tenant users with subscription & billing metrics
router.get('/users', verifyToken, requireAdmin, async (req, res) => {
  try {
    const db = readDb();
    const profiles = db.profiles || {};
    const subscriptions = db.subscriptions || {};
    const invoices = db.invoices || {};

    const usersMap = {};

    // 1. Gather all profile users
    Object.keys(profiles).forEach(tenantId => {
      const prof = profiles[tenantId] || {};
      usersMap[tenantId] = {
        userId: tenantId,
        id: tenantId,
        email: prof.email || `${tenantId}@business.in`,
        businessName: prof.businessName || 'Business Owner',
        phone: prof.phone || '',
        gstin: prof.gstin || '',
        city: prof.city || '',
        createdAt: prof.updatedAt || new Date().toISOString()
      };
    });

    // 2. Gather from subscriptions
    Object.keys(subscriptions).forEach(tenantId => {
      if (!usersMap[tenantId]) {
        usersMap[tenantId] = {
          userId: tenantId,
          id: tenantId,
          email: `${tenantId}@business.in`,
          businessName: 'Business Owner',
          phone: '',
          createdAt: subscriptions[tenantId].trialStartDate || new Date().toISOString()
        };
      }
    });

    // 3. Attach Subscription & Invoice Metrics to each user
    const usersList = Object.keys(usersMap).map(tenantId => {
      const user = usersMap[tenantId];
      const sub = subscriptions[tenantId] || {
        plan: 'FREE_TRIAL',
        status: 'ACTIVE',
        isPro: false,
        trialStartDate: new Date().toISOString(),
        trialEndDate: new Date(Date.now() + 365 * 86400000).toISOString()
      };

      const now = Date.now();
      const trialEnd = new Date(sub.trialEndDate || Date.now()).getTime();
      const daysRemaining = Math.max(0, Math.ceil((trialEnd - now) / (1000 * 60 * 60 * 24)));
      const isTrialExpired = !sub.isPro && daysRemaining <= 0;

      const userInvoices = invoices[tenantId] || [];
      const totalInvoices = userInvoices.length;
      const totalRevenue = userInvoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);

      return {
        ...user,
        isPro: Boolean(sub.isPro),
        plan: sub.plan || (sub.isPro ? 'PRO_MONTHLY' : 'FREE_TRIAL'),
        trialStartDate: sub.trialStartDate,
        trialEndDate: sub.trialEndDate,
        daysRemaining,
        isTrialExpired,
        totalInvoices,
        totalRevenue
      };
    });

    // Sort by latest activity / creation
    usersList.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    return res.json({
      success: true,
      data: usersList
    });
  } catch (error) {
    console.error('Error in /api/admin/users:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch admin users' });
  }
});

// GET /api/admin/claims - List all payment claims (UTR submissions)
router.get('/claims', verifyToken, requireAdmin, async (req, res) => {
  try {
    const db = readDb();
    const claims = db.paymentClaims || [];
    return res.json({
      success: true,
      data: claims
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Failed to fetch payment claims' });
  }
});

// POST /api/admin/claims/approve - Approve UTR and activate PRO
router.post('/claims/approve', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { claimId, userId } = req.body;
    const db = readDb();
    if (!db.paymentClaims) db.paymentClaims = [];

    const claim = db.paymentClaims.find(c => c.id === claimId || c.userId === userId);
    if (claim) {
      claim.status = 'APPROVED';
      claim.approvedAt = new Date().toISOString();
    }

    // Activate Pro for Tenant
    if (!db.subscriptions) db.subscriptions = {};
    db.subscriptions[userId] = {
      plan: 'PRO_MONTHLY',
      status: 'ACTIVE',
      isPro: true,
      activatedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
      approvedByAdmin: true
    };

    writeDb(db);

    return res.json({
      success: true,
      message: `Pro plan activated for ${userId}`
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Failed to approve claim' });
  }
});

// POST /api/admin/claims/reject - Reject UTR claim
router.post('/claims/reject', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { claimId } = req.body;
    const db = readDb();
    if (!db.paymentClaims) db.paymentClaims = [];

    const claim = db.paymentClaims.find(c => c.id === claimId);
    if (claim) {
      claim.status = 'REJECTED';
      claim.rejectedAt = new Date().toISOString();
      writeDb(db);
    }

    return res.json({
      success: true,
      message: 'Claim rejected'
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Failed to reject claim' });
  }
});

// PUT /api/admin/users/update-pro - Manually toggle Pro plan
router.put('/users/update-pro', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { userId, isPro } = req.body;
    const db = readDb();
    if (!db.subscriptions) db.subscriptions = {};

    const existing = db.subscriptions[userId] || {};
    db.subscriptions[userId] = {
      ...existing,
      isPro: Boolean(isPro),
      plan: isPro ? 'PRO_MONTHLY' : 'FREE_TRIAL',
      status: 'ACTIVE',
      updatedAt: new Date().toISOString()
    };

    writeDb(db);

    return res.json({
      success: true,
      message: `User pro status updated to ${isPro}`
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Failed to update user pro status' });
  }
});

// PUT /api/admin/users/extend-trial - Extend trial by N days
router.put('/users/extend-trial', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { userId, days = 15 } = req.body;
    const db = readDb();
    if (!db.subscriptions) db.subscriptions = {};

    const existing = db.subscriptions[userId] || {};
    const currentEnd = new Date(existing.trialEndDate || Date.now()).getTime();
    const baseTime = Math.max(Date.now(), currentEnd);
    const newEndDate = new Date(baseTime + days * 86400000).toISOString();

    db.subscriptions[userId] = {
      ...existing,
      trialEndDate: newEndDate,
      isPro: false,
      status: 'ACTIVE',
      extendedAt: new Date().toISOString()
    };

    writeDb(db);

    return res.json({
      success: true,
      message: `Trial extended by ${days} days until ${newEndDate}`
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Failed to extend trial' });
  }
});

// GET /api/admin/support-tickets - Retrieve all user inquiries
router.get('/support-tickets', verifyToken, requireAdmin, async (req, res) => {
  try {
    const db = readDb();
    const tickets = db.contactMessages || [];
    return res.json({
      success: true,
      data: tickets
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Failed to fetch tickets' });
  }
});

module.exports = router;

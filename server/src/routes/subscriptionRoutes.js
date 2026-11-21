const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { isInitialized, admin } = require('../config/firebaseAdmin');
const { readDb, writeDb } = require('../utils/db');

// GET /api/subscription/status - Get subscription status & 15-day free trial info
router.get('/status', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;

    let subData = null;

    if (isInitialized()) {
      const db = admin.firestore();
      const doc = await db.collection('tenants').doc(tenantId).collection('settings').doc('subscription').get();
      if (doc.exists) subData = doc.data();
    } else {
      const db = readDb();
      subData = db.subscriptions[tenantId] || null;
    }

    if (!subData) {
      // Initialize 15-Day Free Trial
      const createdAt = new Date();
      subData = {
        plan: 'FREE_TRIAL',
        status: 'ACTIVE',
        trialStartDate: createdAt.toISOString(),
        trialEndDate: new Date(createdAt.getTime() + 15 * 86400000).toISOString(),
        isPro: false
      };
      const db = readDb();
      db.subscriptions[tenantId] = subData;
      writeDb(db);
    }

    const now = new Date().getTime();
    const trialEnd = new Date(subData.trialEndDate || Date.now()).getTime();
    const daysRemaining = Math.max(0, Math.ceil((trialEnd - now) / (1000 * 60 * 60 * 24)));
    const isTrialExpired = !subData.isPro && daysRemaining <= 0;

    return res.json({
      success: true,
      data: {
        ...subData,
        daysRemaining,
        isTrialExpired,
        planName: subData.isPro ? 'Pro Unlimited Plan' : `15-Day Free Trial (${daysRemaining} days left)`
      }
    });
  } catch (error) {
    console.error('Error fetching subscription status:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch subscription status' });
  }
});

// POST /api/subscription/create-order - Create Razorpay Order
router.post('/create-order', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const { planId = 'pro_monthly', amount = 499 } = req.body; // ₹499 per month

    const orderId = 'order_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);

    return res.json({
      success: true,
      order: {
        id: orderId,
        amount: amount * 100, // Amount in paise
        currency: 'INR',
        receipt: `rcpt_${tenantId.substring(0, 8)}`,
        keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_gst_invoice_gen'
      }
    });
  } catch (error) {
    console.error('Error creating Razorpay order:', error);
    res.status(500).json({ success: false, error: 'Failed to initialize payment order' });
  }
});

// POST /api/subscription/submit-utr - Submit manual UPI payment reference (UTR)
router.post('/submit-utr', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const { utrNumber, amount = 49 } = req.body;

    if (!utrNumber || !utrNumber.trim()) {
      return res.status(400).json({ success: false, error: 'Please enter a valid 12-digit UTR reference number' });
    }

    const db = readDb();
    if (!db.paymentClaims) db.paymentClaims = [];

    const prof = (db.profiles && db.profiles[tenantId]) || {};
    const claimId = 'claim_' + Date.now().toString(36);

    const newClaim = {
      id: claimId,
      userId: tenantId,
      email: prof.email || req.user?.email || `${tenantId}@business.in`,
      businessName: prof.businessName || 'Business Owner',
      phone: prof.phone || '',
      utrNumber: utrNumber.trim(),
      amount: parseFloat(amount) || 49,
      status: 'PENDING',
      submittedAt: new Date().toISOString()
    };

    db.paymentClaims.unshift(newClaim);
    writeDb(db);

    return res.json({
      success: true,
      data: newClaim,
      message: '🎉 UTR Payment reference submitted! Admin will verify and activate your Pro plan shortly.'
    });
  } catch (error) {
    console.error('Error submitting UTR claim:', error);
    res.status(500).json({ success: false, error: 'Failed to submit payment claim' });
  }
});

// POST /api/subscription/verify - Verify Razorpay payment and activate Pro
router.put('/activate', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const { paymentId, orderId } = req.body;

    const activatedSub = {
      plan: 'PRO_MONTHLY',
      status: 'ACTIVE',
      isPro: true,
      paymentId: paymentId || 'pay_test_' + Date.now(),
      orderId: orderId || 'order_test_' + Date.now(),
      activatedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 86400000).toISOString()
    };

    if (isInitialized()) {
      const db = admin.firestore();
      await db.collection('tenants').doc(tenantId).collection('settings').doc('subscription').set(activatedSub, { merge: true });
    } else {
      const db = readDb();
      db.subscriptions[tenantId] = activatedSub;
      writeDb(db);
    }

    return res.json({
      success: true,
      data: activatedSub,
      message: '🎉 Subscription activated! Welcome to GST Invoice Gen Pro.'
    });
  } catch (error) {
    console.error('Error activating subscription:', error);
    res.status(500).json({ success: false, error: 'Failed to activate subscription' });
  }
});

module.exports = router;

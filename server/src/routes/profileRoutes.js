const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { isInitialized, admin } = require('../config/firebaseAdmin');
const { readDb, writeDb } = require('../utils/db');

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

// GET /api/profile - Retrieve authenticated tenant's profile
router.get('/', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;

    if (isInitialized()) {
      const db = admin.firestore();
      const docRef = db.collection('tenants').doc(tenantId).collection('profile').doc('business');
      const doc = await docRef.get();

      if (!doc.exists) {
        return res.json({
          success: true,
          data: null,
          message: 'Business profile not set up yet'
        });
      }

      return res.json({
        success: true,
        data: doc.data()
      });
    } else {
      // Persistent File Store
      const db = readDb();
      const profile = db.profiles[tenantId] || null;
      return res.json({
        success: true,
        data: profile,
        devMode: true
      });
    }
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch business profile' });
  }
});

// PUT /api/profile - Save or update tenant business profile
router.put('/', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const {
      businessName,
      legalName,
      gstin,
      stateCode,
      stateName,
      phone,
      email,
      addressLine1,
      addressLine2,
      city,
      pincode,
      bankName,
      accountName,
      accountNumber,
      ifscCode,
      branchName,
      logoUrl,
      defaultTerms
    } = req.body;

    // Backend Validation
    if (!businessName || !businessName.trim()) {
      return res.status(400).json({ success: false, error: 'Business Name is required' });
    }

    if (gstin && gstin.trim() && !GSTIN_REGEX.test(gstin.trim().toUpperCase())) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid GSTIN format. Example format: 27AAAAA0000A1Z5' 
      });
    }

    if (phone && phone.trim() && !PHONE_REGEX.test(phone.trim())) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid 10-digit Indian Mobile Phone number' 
      });
    }

    const profileData = {
      tenantId,
      businessName: businessName.trim(),
      legalName: legalName ? legalName.trim() : businessName.trim(),
      gstin: gstin ? gstin.trim().toUpperCase() : '',
      stateCode: stateCode || '',
      stateName: stateName || '',
      phone: phone ? phone.trim() : '',
      email: email ? email.trim().toLowerCase() : '',
      addressLine1: addressLine1 ? addressLine1.trim() : '',
      addressLine2: addressLine2 ? addressLine2.trim() : '',
      city: city ? city.trim() : '',
      pincode: pincode ? pincode.trim() : '',
      bankName: bankName ? bankName.trim() : '',
      accountName: accountName ? accountName.trim() : '',
      accountNumber: accountNumber ? accountNumber.trim() : '',
      ifscCode: ifscCode ? ifscCode.trim().toUpperCase() : '',
      branchName: branchName ? branchName.trim() : '',
      logoUrl: logoUrl || '',
      defaultTerms: defaultTerms || '1. Goods once sold will not be taken back.\n2. Payment due within 15 days of invoice date.',
      isProfileComplete: true,
      updatedAt: new Date().toISOString()
    };

    if (isInitialized()) {
      const db = admin.firestore();
      await db.collection('tenants').doc(tenantId).collection('profile').doc('business').set(profileData, { merge: true });
    } else {
      const db = readDb();
      db.profiles[tenantId] = profileData;
      writeDb(db);
    }

    return res.json({
      success: true,
      data: profileData,
      message: 'Business Profile updated successfully!'
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ success: false, error: 'Failed to update business profile' });
  }
});

module.exports = router;

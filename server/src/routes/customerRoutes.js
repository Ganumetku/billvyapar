const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { isInitialized, admin } = require('../config/firebaseAdmin');
const { readDb, writeDb } = require('../utils/db');

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

// Helper to generate unique ID
const generateId = () => 'cust_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);

// GET /api/customers - List all customers for tenant
router.get('/', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;

    if (isInitialized()) {
      const db = admin.firestore();
      const snapshot = await db.collection('tenants').doc(tenantId).collection('customers').orderBy('createdAt', 'desc').get();
      const customers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      return res.json({ success: true, data: customers });
    } else {
      const db = readDb();
      const customers = db.customers[tenantId] || [];
      return res.json({ success: true, data: customers, devMode: true });
    }
  } catch (error) {
    console.error('Error fetching customers:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch customers' });
  }
});

// POST /api/customers - Create a new customer
router.post('/', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const {
      name,
      gstin,
      stateCode,
      stateName,
      phone,
      email,
      addressLine1,
      addressLine2,
      city,
      pincode,
      shippingAddressLine1,
      shippingCity,
      shippingStateCode,
      shippingPincode
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Customer Name is required' });
    }

    if (gstin && gstin.trim() && !GSTIN_REGEX.test(gstin.trim().toUpperCase())) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid Customer GSTIN format. Example: 27AAAAA0000A1Z5' 
      });
    }

    if (phone && phone.trim() && !PHONE_REGEX.test(phone.trim())) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid 10-digit Indian Mobile Phone number' 
      });
    }

    const newCustomer = {
      tenantId,
      name: name.trim(),
      gstin: gstin ? gstin.trim().toUpperCase() : '',
      stateCode: stateCode || '27',
      stateName: stateName || 'Maharashtra',
      phone: phone ? phone.trim() : '',
      email: email ? email.trim().toLowerCase() : '',
      addressLine1: addressLine1 ? addressLine1.trim() : '',
      addressLine2: addressLine2 ? addressLine2.trim() : '',
      city: city ? city.trim() : '',
      pincode: pincode ? pincode.trim() : '',
      shippingAddressLine1: shippingAddressLine1 ? shippingAddressLine1.trim() : '',
      shippingCity: shippingCity ? shippingCity.trim() : '',
      shippingStateCode: shippingStateCode || stateCode || '27',
      shippingPincode: shippingPincode ? shippingPincode.trim() : '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (isInitialized()) {
      const db = admin.firestore();
      const docRef = await db.collection('tenants').doc(tenantId).collection('customers').add(newCustomer);
      newCustomer.id = docRef.id;
    } else {
      newCustomer.id = generateId();
      const db = readDb();
      if (!db.customers[tenantId]) db.customers[tenantId] = [];
      db.customers[tenantId].unshift(newCustomer);
      writeDb(db);
    }

    return res.status(201).json({
      success: true,
      data: newCustomer,
      message: 'Customer created successfully!'
    });
  } catch (error) {
    console.error('Error creating customer:', error);
    res.status(500).json({ success: false, error: 'Failed to create customer' });
  }
});

// PUT /api/customers/:id - Update existing customer
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const customerId = req.params.id;
    const {
      name,
      gstin,
      stateCode,
      stateName,
      phone,
      email,
      addressLine1,
      addressLine2,
      city,
      pincode,
      shippingAddressLine1,
      shippingCity,
      shippingStateCode,
      shippingPincode
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Customer Name is required' });
    }

    if (gstin && gstin.trim() && !GSTIN_REGEX.test(gstin.trim().toUpperCase())) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid Customer GSTIN format' 
      });
    }

    const updateData = {
      name: name.trim(),
      gstin: gstin ? gstin.trim().toUpperCase() : '',
      stateCode: stateCode || '27',
      stateName: stateName || 'Maharashtra',
      phone: phone ? phone.trim() : '',
      email: email ? email.trim().toLowerCase() : '',
      addressLine1: addressLine1 ? addressLine1.trim() : '',
      addressLine2: addressLine2 ? addressLine2.trim() : '',
      city: city ? city.trim() : '',
      pincode: pincode ? pincode.trim() : '',
      shippingAddressLine1: shippingAddressLine1 ? shippingAddressLine1.trim() : '',
      shippingCity: shippingCity ? shippingCity.trim() : '',
      shippingStateCode: shippingStateCode || stateCode || '27',
      shippingPincode: shippingPincode ? shippingPincode.trim() : '',
      updatedAt: new Date().toISOString()
    };

    if (isInitialized()) {
      const db = admin.firestore();
      const docRef = db.collection('tenants').doc(tenantId).collection('customers').doc(customerId);
      const doc = await docRef.get();
      if (!doc.exists) {
        return res.status(404).json({ success: false, error: 'Customer not found' });
      }
      await docRef.update(updateData);
      return res.json({ success: true, data: { id: customerId, ...updateData }, message: 'Customer updated successfully!' });
    } else {
      const db = readDb();
      const customers = db.customers[tenantId] || [];
      const index = customers.findIndex(c => c.id === customerId);
      if (index === -1) {
        return res.status(404).json({ success: false, error: 'Customer not found' });
      }
      db.customers[tenantId][index] = { ...customers[index], ...updateData };
      writeDb(db);
      return res.json({ success: true, data: db.customers[tenantId][index], message: 'Customer updated successfully!' });
    }
  } catch (error) {
    console.error('Error updating customer:', error);
    res.status(500).json({ success: false, error: 'Failed to update customer' });
  }
});

// DELETE /api/customers/:id - Delete customer
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const customerId = req.params.id;

    if (isInitialized()) {
      const db = admin.firestore();
      const docRef = db.collection('tenants').doc(tenantId).collection('customers').doc(customerId);
      await docRef.delete();
    } else {
      const db = readDb();
      const customers = db.customers[tenantId] || [];
      db.customers[tenantId] = customers.filter(c => c.id !== customerId);
      writeDb(db);
    }

    return res.json({ success: true, message: 'Customer deleted successfully!' });
  } catch (error) {
    console.error('Error deleting customer:', error);
    res.status(500).json({ success: false, error: 'Failed to delete customer' });
  }
});

module.exports = router;

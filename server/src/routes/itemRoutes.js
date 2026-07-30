const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { isInitialized, admin } = require('../config/firebaseAdmin');
const { readDb, writeDb } = require('../utils/db');

// Helper to generate unique ID
const generateId = () => 'item_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);

// GET /api/items - List all items for tenant
router.get('/', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;

    if (isInitialized()) {
      const db = admin.firestore();
      const snapshot = await db.collection('tenants').doc(tenantId).collection('items').orderBy('createdAt', 'desc').get();
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      return res.json({ success: true, data: items });
    } else {
      const db = readDb();
      const items = db.items[tenantId] || [];
      return res.json({ success: true, data: items, devMode: true });
    }
  } catch (error) {
    console.error('Error fetching items:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch items' });
  }
});

// POST /api/items - Create a new item
router.post('/', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const { name, hsnCode, price, uom, gstRate, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Item Name is required' });
    }

    const itemPrice = parseFloat(price);
    if (isNaN(itemPrice) || itemPrice < 0) {
      return res.status(400).json({ success: false, error: 'Valid item price is required' });
    }

    const validGstRates = [0, 5, 12, 18, 28];
    const rate = parseInt(gstRate);
    if (!validGstRates.includes(rate)) {
      return res.status(400).json({ success: false, error: 'GST Rate must be 0%, 5%, 12%, 18%, or 28%' });
    }

    const newItem = {
      tenantId,
      name: name.trim(),
      hsnCode: hsnCode ? hsnCode.trim() : '',
      price: itemPrice,
      uom: uom || 'Pcs',
      gstRate: rate,
      description: description ? description.trim() : '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (isInitialized()) {
      const db = admin.firestore();
      const docRef = await db.collection('tenants').doc(tenantId).collection('items').add(newItem);
      newItem.id = docRef.id;
    } else {
      newItem.id = generateId();
      const db = readDb();
      if (!db.items[tenantId]) db.items[tenantId] = [];
      db.items[tenantId].unshift(newItem);
      writeDb(db);
    }

    return res.status(201).json({
      success: true,
      data: newItem,
      message: 'Item created successfully!'
    });
  } catch (error) {
    console.error('Error creating item:', error);
    res.status(500).json({ success: false, error: 'Failed to create item' });
  }
});

// PUT /api/items/:id - Update existing item
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const itemId = req.params.id;
    const { name, hsnCode, price, uom, gstRate, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Item Name is required' });
    }

    const itemPrice = parseFloat(price);
    if (isNaN(itemPrice) || itemPrice < 0) {
      return res.status(400).json({ success: false, error: 'Valid item price is required' });
    }

    const rate = parseInt(gstRate);

    const updateData = {
      name: name.trim(),
      hsnCode: hsnCode ? hsnCode.trim() : '',
      price: itemPrice,
      uom: uom || 'Pcs',
      gstRate: rate,
      description: description ? description.trim() : '',
      updatedAt: new Date().toISOString()
    };

    if (isInitialized()) {
      const db = admin.firestore();
      const docRef = db.collection('tenants').doc(tenantId).collection('items').doc(itemId);
      const doc = await docRef.get();
      if (!doc.exists) {
        return res.status(404).json({ success: false, error: 'Item not found' });
      }
      await docRef.update(updateData);
      return res.json({ success: true, data: { id: itemId, ...updateData }, message: 'Item updated successfully!' });
    } else {
      const db = readDb();
      const items = db.items[tenantId] || [];
      const index = items.findIndex(i => i.id === itemId);
      if (index === -1) {
        return res.status(404).json({ success: false, error: 'Item not found' });
      }
      db.items[tenantId][index] = { ...items[index], ...updateData };
      writeDb(db);
      return res.json({ success: true, data: db.items[tenantId][index], message: 'Item updated successfully!' });
    }
  } catch (error) {
    console.error('Error updating item:', error);
    res.status(500).json({ success: false, error: 'Failed to update item' });
  }
});

// DELETE /api/items/:id - Delete item
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const itemId = req.params.id;

    if (isInitialized()) {
      const db = admin.firestore();
      const docRef = db.collection('tenants').doc(tenantId).collection('items').doc(itemId);
      await docRef.delete();
    } else {
      const db = readDb();
      const items = db.items[tenantId] || [];
      db.items[tenantId] = items.filter(i => i.id !== itemId);
      writeDb(db);
    }

    return res.json({ success: true, message: 'Item deleted successfully!' });
  } catch (error) {
    console.error('Error deleting item:', error);
    res.status(500).json({ success: false, error: 'Failed to delete item' });
  }
});

module.exports = router;

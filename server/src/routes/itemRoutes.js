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
    const { 
      name, 
      hsnCode, 
      price, 
      purchasePrice,
      openingStock,
      currentStock,
      lowStockThreshold,
      itemType,
      uom, 
      gstRate, 
      description 
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Item Name is required' });
    }

    const itemPrice = parseFloat(price);
    if (isNaN(itemPrice) || itemPrice < 0) {
      return res.status(400).json({ success: false, error: 'Valid selling price is required' });
    }

    const costPrice = purchasePrice !== undefined && purchasePrice !== '' ? parseFloat(purchasePrice) : 0;
    const openStock = openingStock !== undefined && openingStock !== '' ? parseFloat(openingStock) : 0;
    const currStock = currentStock !== undefined && currentStock !== '' ? parseFloat(currentStock) : openStock;
    const lowThreshold = lowStockThreshold !== undefined && lowStockThreshold !== '' ? parseFloat(lowStockThreshold) : 5;

    const rate = parseInt(gstRate) || 0;

    const newItem = {
      tenantId,
      name: name.trim(),
      hsnCode: hsnCode ? hsnCode.trim() : '',
      price: itemPrice,
      purchasePrice: costPrice,
      openingStock: openStock,
      currentStock: currStock,
      lowStockThreshold: lowThreshold,
      itemType: itemType || 'PRODUCT',
      uom: uom || 'Pcs',
      gstRate: rate,
      description: description ? description.trim() : '',
      stockHistory: [
        {
          type: 'OPENING',
          quantity: openStock,
          balance: currStock,
          date: new Date().toISOString(),
          notes: 'Initial opening stock'
        }
      ],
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
    const { 
      name, 
      hsnCode, 
      price, 
      purchasePrice,
      currentStock,
      lowStockThreshold,
      itemType,
      uom, 
      gstRate, 
      description 
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Item Name is required' });
    }

    const itemPrice = parseFloat(price);
    if (isNaN(itemPrice) || itemPrice < 0) {
      return res.status(400).json({ success: false, error: 'Valid selling price is required' });
    }

    const costPrice = purchasePrice !== undefined && purchasePrice !== '' ? parseFloat(purchasePrice) : 0;
    const currStock = currentStock !== undefined && currentStock !== '' ? parseFloat(currentStock) : 0;
    const lowThreshold = lowStockThreshold !== undefined && lowStockThreshold !== '' ? parseFloat(lowStockThreshold) : 5;
    const rate = parseInt(gstRate) || 0;

    const updateData = {
      name: name.trim(),
      hsnCode: hsnCode ? hsnCode.trim() : '',
      price: itemPrice,
      purchasePrice: costPrice,
      currentStock: currStock,
      lowStockThreshold: lowThreshold,
      itemType: itemType || 'PRODUCT',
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
      return res.json({ success: true, data: { id: itemId, ...doc.data(), ...updateData }, message: 'Item updated successfully!' });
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

// POST /api/items/:id/stock-adjust - Adjust stock (Stock In / Stock Out)
router.post('/:id/stock-adjust', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const itemId = req.params.id;
    const { type, quantity, notes } = req.body; // type: 'IN' | 'OUT'

    const adjustQty = parseFloat(quantity);
    if (isNaN(adjustQty) || adjustQty <= 0) {
      return res.status(400).json({ success: false, error: 'Valid adjustment quantity is required' });
    }

    if (isInitialized()) {
      const db = admin.firestore();
      const docRef = db.collection('tenants').doc(tenantId).collection('items').doc(itemId);
      const doc = await docRef.get();
      if (!doc.exists) {
        return res.status(404).json({ success: false, error: 'Item not found' });
      }

      const item = doc.data();
      const currentStock = parseFloat(item.currentStock || 0);
      const newStock = type === 'IN' ? currentStock + adjustQty : Math.max(0, currentStock - adjustQty);

      const historyEntry = {
        type: type === 'IN' ? 'STOCK_IN' : 'STOCK_OUT',
        quantity: adjustQty,
        balance: newStock,
        date: new Date().toISOString(),
        notes: notes || (type === 'IN' ? 'Manual Stock Purchase / Inflow' : 'Manual Stock Deduction / Outflow')
      };

      const stockHistory = Array.isArray(item.stockHistory) ? [historyEntry, ...item.stockHistory.slice(0, 20)] : [historyEntry];

      await docRef.update({
        currentStock: newStock,
        stockHistory,
        updatedAt: new Date().toISOString()
      });

      return res.json({
        success: true,
        data: { id: itemId, ...item, currentStock: newStock, stockHistory },
        message: `Stock updated successfully! New Stock: ${newStock} ${item.uom || 'Pcs'}`
      });
    } else {
      const db = readDb();
      const items = db.items[tenantId] || [];
      const index = items.findIndex(i => i.id === itemId);
      if (index === -1) {
        return res.status(404).json({ success: false, error: 'Item not found' });
      }

      const item = items[index];
      const currentStock = parseFloat(item.currentStock || 0);
      const newStock = type === 'IN' ? currentStock + adjustQty : Math.max(0, currentStock - adjustQty);

      const historyEntry = {
        type: type === 'IN' ? 'STOCK_IN' : 'STOCK_OUT',
        quantity: adjustQty,
        balance: newStock,
        date: new Date().toISOString(),
        notes: notes || (type === 'IN' ? 'Manual Stock Purchase / Inflow' : 'Manual Stock Deduction / Outflow')
      };

      const stockHistory = Array.isArray(item.stockHistory) ? [historyEntry, ...item.stockHistory.slice(0, 20)] : [historyEntry];

      db.items[tenantId][index] = {
        ...item,
        currentStock: newStock,
        stockHistory,
        updatedAt: new Date().toISOString()
      };
      writeDb(db);

      return res.json({
        success: true,
        data: db.items[tenantId][index],
        message: `Stock updated successfully! New Stock: ${newStock} ${item.uom || 'Pcs'}`
      });
    }
  } catch (error) {
    console.error('Error adjusting stock:', error);
    res.status(500).json({ success: false, error: 'Failed to adjust stock' });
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
      return res.json({ success: true, message: 'Item deleted successfully' });
    } else {
      const db = readDb();
      if (db.items[tenantId]) {
        db.items[tenantId] = db.items[tenantId].filter(i => i.id !== itemId);
        writeDb(db);
      }
      return res.json({ success: true, message: 'Item deleted successfully' });
    }
  } catch (error) {
    console.error('Error deleting item:', error);
    res.status(500).json({ success: false, error: 'Failed to delete item' });
  }
});

module.exports = router;

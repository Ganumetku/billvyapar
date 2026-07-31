const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { isInitialized, admin } = require('../config/firebaseAdmin');
const { readDb, writeDb } = require('../utils/db');

const generateId = () => 'inv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);

// Helper to format invoice number
function formatInvoiceNumber(count) {
  const year = new Date().getFullYear();
  const padded = String(count).padStart(4, '0');
  return `INV-${year}-${padded}`;
}

// GET /api/invoices/next-number - Fetch next sequential invoice number
router.get('/next-number', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    let nextCount = 1;

    if (isInitialized()) {
      const db = admin.firestore();
      const counterRef = db.collection('tenants').doc(tenantId).collection('settings').doc('invoiceCounter');
      const doc = await counterRef.get();
      if (doc.exists && doc.data().count) {
        nextCount = doc.data().count + 1;
      }
    } else {
      const db = readDb();
      const current = db.counters[tenantId] || 0;
      nextCount = current + 1;
    }

    const nextInvoiceNumber = formatInvoiceNumber(nextCount);
    return res.json({ success: true, nextInvoiceNumber, count: nextCount });
  } catch (error) {
    console.error('Error generating next invoice number:', error);
    res.status(500).json({ success: false, error: 'Failed to generate invoice number' });
  }
});

// GET /api/invoices - List all invoices for tenant
router.get('/', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;

    if (isInitialized()) {
      const db = admin.firestore();
      const snapshot = await db.collection('tenants').doc(tenantId).collection('invoices').orderBy('createdAt', 'desc').get();
      const invoices = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      return res.json({ success: true, data: invoices });
    } else {
      const db = readDb();
      const invoices = db.invoices[tenantId] || [];
      return res.json({ success: true, data: invoices, devMode: true });
    }
  } catch (error) {
    console.error('Error fetching invoices:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch invoices' });
  }
});

// GET /api/invoices/:id - Get single invoice details
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const invoiceId = req.params.id;

    if (isInitialized()) {
      const db = admin.firestore();
      const docRef = db.collection('tenants').doc(tenantId).collection('invoices').doc(invoiceId);
      const doc = await docRef.get();
      if (!doc.exists) {
        return res.status(404).json({ success: false, error: 'Invoice not found' });
      }
      return res.json({ success: true, data: { id: doc.id, ...doc.data() } });
    } else {
      const db = readDb();
      const invoices = db.invoices[tenantId] || [];
      const invoice = invoices.find(inv => inv.id === invoiceId);
      if (!invoice) {
        return res.status(404).json({ success: false, error: 'Invoice not found' });
      }
      return res.json({ success: true, data: invoice });
    }
  } catch (error) {
    console.error('Error fetching invoice:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch invoice' });
  }
});

// POST /api/invoices - Create and save a new GST Invoice
router.post('/', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const {
      invoiceNumber,
      invoiceDate,
      dueDate,
      customer,
      items,
      notes,
      terms,
      status
    } = req.body;

    if (!customer || !customer.name) {
      return res.status(400).json({ success: false, error: 'Customer details are required' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'At least one line item is required' });
    }

    // Fetch Tenant Business Profile
    let businessProfile = null;
    const dbFile = readDb();

    if (isInitialized()) {
      const db = admin.firestore();
      const profileDoc = await db.collection('tenants').doc(tenantId).collection('profile').doc('business').get();
      if (profileDoc.exists) businessProfile = profileDoc.data();
    } else {
      businessProfile = dbFile.profiles[tenantId] || { stateCode: '27', stateName: 'Maharashtra' };
    }

    const businessStateCode = businessProfile?.stateCode || '27';
    const customerStateCode = customer.stateCode || businessStateCode;
    const isIntraState = String(businessStateCode) === String(customerStateCode);

    // Calculate Line Items & Taxes
    let subtotal = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalIgst = 0;

    const processedItems = items.map(item => {
      const qty = parseFloat(item.quantity) || 1;
      const rate = parseFloat(item.rate) || 0;
      const gstRate = parseFloat(item.gstRate) || 0;

      const taxableValue = Math.round(qty * rate * 100) / 100;
      subtotal += taxableValue;

      const totalTaxForLine = Math.round(taxableValue * (gstRate / 100) * 100) / 100;
      let cgstAmount = 0;
      let sgstAmount = 0;
      let igstAmount = 0;

      if (isIntraState) {
        cgstAmount = Math.round((totalTaxForLine / 2) * 100) / 100;
        sgstAmount = Math.round((totalTaxForLine / 2) * 100) / 100;
        totalCgst += cgstAmount;
        totalSgst += sgstAmount;
      } else {
        igstAmount = totalTaxForLine;
        totalIgst += igstAmount;
      }

      const itemTotal = taxableValue + totalTaxForLine;

      return {
        name: item.name,
        hsnCode: item.hsnCode || '',
        quantity: qty,
        rate: rate,
        uom: item.uom || 'Pcs',
        gstRate: gstRate,
        taxableValue,
        cgstAmount,
        sgstAmount,
        igstAmount,
        itemTotal
      };
    });

    const totalTax = isIntraState ? (totalCgst + totalSgst) : totalIgst;
    const unroundedTotal = subtotal + totalTax;
    const grandTotal = Math.round(unroundedTotal);
    const roundOff = Math.round((grandTotal - unroundedTotal) * 100) / 100;

    const currentCount = (dbFile.counters[tenantId] || 0) + 1;

    const newInvoice = {
      tenantId,
      invoiceNumber: invoiceNumber || formatInvoiceNumber(currentCount),
      invoiceDate: invoiceDate || new Date().toISOString().split('T')[0],
      dueDate: dueDate || new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      customer: {
        id: customer.id || '',
        name: customer.name,
        gstin: customer.gstin || '',
        stateCode: customerStateCode,
        stateName: customer.stateName || '',
        phone: customer.phone || '',
        email: customer.email || '',
        addressLine1: customer.addressLine1 || '',
        city: customer.city || '',
        pincode: customer.pincode || ''
      },
      business: {
        businessName: businessProfile?.businessName || 'My Business',
        legalName: businessProfile?.legalName || '',
        gstin: businessProfile?.gstin || '',
        stateCode: businessStateCode,
        stateName: businessProfile?.stateName || 'Maharashtra',
        phone: businessProfile?.phone || '',
        email: businessProfile?.email || '',
        addressLine1: businessProfile?.addressLine1 || '',
        city: businessProfile?.city || '',
        pincode: businessProfile?.pincode || '',
        bankName: businessProfile?.bankName || '',
        accountNumber: businessProfile?.accountNumber || '',
        ifscCode: businessProfile?.ifscCode || '',
        logoUrl: businessProfile?.logoUrl || ''
      },
      items: processedItems,
      isIntraState,
      subtotal,
      totalCgst,
      totalSgst,
      totalIgst,
      totalTax,
      roundOff,
      grandTotal,
      notes: notes || '',
      terms: terms || businessProfile?.defaultTerms || 'Goods once sold will not be taken back.',
      status: status || 'UNPAID',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (isInitialized()) {
      const db = admin.firestore();
      const docRef = await db.collection('tenants').doc(tenantId).collection('invoices').add(newInvoice);
      newInvoice.id = docRef.id;

      const counterRef = db.collection('tenants').doc(tenantId).collection('settings').doc('invoiceCounter');
      await counterRef.set({ count: admin.firestore.FieldValue.increment(1) }, { merge: true });
    } else {
      newInvoice.id = generateId();
      if (!dbFile.invoices[tenantId]) dbFile.invoices[tenantId] = [];
      dbFile.invoices[tenantId].unshift(newInvoice);
      dbFile.counters[tenantId] = currentCount;
      writeDb(dbFile);
    }

    return res.status(201).json({
      success: true,
      data: newInvoice,
      message: 'Invoice created successfully!'
    });
  } catch (error) {
    console.error('Error creating invoice:', error);
    res.status(500).json({ success: false, error: 'Failed to create invoice' });
  }
});

// PUT /api/invoices/:id - Update invoice status
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const invoiceId = req.params.id;
    const { status } = req.body;

    if (isInitialized()) {
      const db = admin.firestore();
      const docRef = db.collection('tenants').doc(tenantId).collection('invoices').doc(invoiceId);
      await docRef.update({ status, updatedAt: new Date().toISOString() });
    } else {
      const db = readDb();
      const invoices = db.invoices[tenantId] || [];
      const index = invoices.findIndex(i => i.id === invoiceId || i.invoiceNumber === invoiceId);
      if (index !== -1) {
        db.invoices[tenantId][index].status = status;
        db.invoices[tenantId][index].updatedAt = new Date().toISOString();
        writeDb(db);
      }
    }

    return res.json({ success: true, message: `Invoice status updated to ${status}` });
  } catch (error) {
    console.error('Error updating invoice:', error);
    res.status(500).json({ success: false, error: 'Failed to update invoice' });
  }
});

// DELETE /api/invoices/:id - Delete invoice
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const invoiceId = req.params.id;

    if (isInitialized()) {
      const db = admin.firestore();
      const docRef = db.collection('tenants').doc(tenantId).collection('invoices').doc(invoiceId);
      await docRef.delete();
    } else {
      const db = readDb();
      const invoices = db.invoices[tenantId] || [];
      db.invoices[tenantId] = invoices.filter(i => i.id !== invoiceId && i.invoiceNumber !== invoiceId);
      writeDb(db);
    }

    return res.json({ success: true, message: 'Invoice deleted successfully!' });
  } catch (error) {
    console.error('Error deleting invoice:', error);
    res.status(500).json({ success: false, error: 'Failed to delete invoice' });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { isInitialized, admin } = require('../config/firebaseAdmin');
const { readDb } = require('../utils/db');

// Helper to get invoice array for tenant
async function getTenantInvoices(tenantId) {
  if (isInitialized()) {
    const db = admin.firestore();
    const snapshot = await db.collection('tenants').doc(tenantId).collection('invoices').get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } else {
    const db = readDb();
    return db.invoices[tenantId] || [];
  }
}

// GET /api/reports/dashboard-stats - Executive KPI analytics
router.get('/dashboard-stats', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const invoices = await getTenantInvoices(tenantId);

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let totalRevenue = 0;
    let totalInvoices = invoices.length;
    let unpaidAmount = 0;
    let unpaidCount = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalIgst = 0;
    let totalGstCollected = 0;

    const customerMap = {};

    invoices.forEach(inv => {
      totalRevenue += inv.grandTotal || 0;
      totalCgst += inv.totalCgst || 0;
      totalSgst += inv.totalSgst || 0;
      totalIgst += inv.totalIgst || 0;
      totalGstCollected += inv.totalTax || 0;

      if (inv.status === 'UNPAID' || inv.status === 'PARTIALLY PAID') {
        unpaidAmount += inv.grandTotal || 0;
        unpaidCount++;
      }

      // Customer Aggregate
      const custName = inv.customer?.name || 'Unknown';
      if (!customerMap[custName]) {
        customerMap[custName] = { name: custName, totalSpent: 0, count: 0 };
      }
      customerMap[custName].totalSpent += inv.grandTotal || 0;
      customerMap[custName].count += 1;
    });

    const topCustomers = Object.values(customerMap)
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 5);

    return res.json({
      success: true,
      data: {
        totalRevenue,
        totalInvoices,
        unpaidAmount,
        unpaidCount,
        totalCgst,
        totalSgst,
        totalIgst,
        totalGstCollected,
        topCustomers
      }
    });
  } catch (error) {
    console.error('Error computing dashboard stats:', error);
    res.status(500).json({ success: false, error: 'Failed to compute dashboard analytics' });
  }
});

// GET /api/reports/gst-filing - GSTR-1 Monthly Summary
router.get('/gst-filing', verifyToken, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const invoices = await getTenantInvoices(tenantId);

    // Grouping by GST Rate Slabs (0%, 5%, 12%, 18%, 28%)
    const gstSlabs = {
      0: { slab: '0%', taxableValue: 0, taxAmount: 0 },
      5: { slab: '5%', taxableValue: 0, taxAmount: 0 },
      12: { slab: '12%', taxableValue: 0, taxAmount: 0 },
      18: { slab: '18%', taxableValue: 0, taxAmount: 0 },
      28: { slab: '28%', taxableValue: 0, taxAmount: 0 }
    };

    let totalTaxableValue = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalIgst = 0;

    invoices.forEach(inv => {
      totalTaxableValue += inv.subtotal || 0;
      totalCgst += inv.totalCgst || 0;
      totalSgst += inv.totalSgst || 0;
      totalIgst += inv.totalIgst || 0;

      if (inv.items && Array.isArray(inv.items)) {
        inv.items.forEach(item => {
          const rate = parseInt(item.gstRate) || 0;
          const taxable = item.taxableValue || 0;
          const tax = (item.cgstAmount || 0) + (item.sgstAmount || 0) + (item.igstAmount || 0);

          if (!gstSlabs[rate]) {
            gstSlabs[rate] = { slab: `${rate}%`, taxableValue: 0, taxAmount: 0 };
          }
          gstSlabs[rate].taxableValue += taxable;
          gstSlabs[rate].taxAmount += tax;
        });
      }
    });

    return res.json({
      success: true,
      data: {
        totalTaxableValue,
        totalCgst,
        totalSgst,
        totalIgst,
        totalTax: totalCgst + totalSgst + totalIgst,
        gstSlabs: Object.values(gstSlabs)
      }
    });
  } catch (error) {
    console.error('Error computing GST filing report:', error);
    res.status(500).json({ success: false, error: 'Failed to generate GST filing report' });
  }
});

module.exports = router;

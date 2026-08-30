/**
 * Official NIC E-Way Bill JSON Generator for ewaybillgst.gov.in
 * Formats invoices into the official Government of India bulk E-Way Bill generation schema (v1.0.0621).
 */

// Helper to format date into DD/MM/YYYY required by NIC E-Way Bill portal
export function formatEwbDate(dateStr) {
  if (!dateStr) {
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${d.getFullYear()}`;
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

// Convert UOM string to NIC standard 3-letter code
export function normalizeEwbUqc(uom = 'PCS') {
  const map = {
    'pcs': 'PCS',
    'kg': 'KGS',
    'mtr': 'MTR',
    'box': 'BOX',
    'hrs': 'HRS',
    'set': 'SET',
    'nos': 'NOS',
    'ltr': 'LTR',
    'sq.ft': 'SQF',
    'pack': 'PAC',
    'bags': 'BAG'
  };
  return map[uom.toLowerCase()] || 'PCS';
}

/**
 * Generate NIC E-Way Bill JSON for an individual invoice or multiple invoices
 */
export function generateEwayBillJson(invoices = [], business = {}, options = {}) {
  const invoiceList = Array.isArray(invoices) ? invoices : [invoices];

  const billLists = invoiceList.map((inv) => {
    const transport = inv.transport || {};
    const cust = inv.customer || {};
    const biz = inv.business || business || {};

    const fromGstin = (biz.gstin || '27AAAAA0000A1Z5').trim().toUpperCase();
    const toGstin = cust.gstin && cust.gstin.trim().length === 15 ? cust.gstin.trim().toUpperCase() : 'URP';

    const fromState = parseInt(biz.stateCode) || 27;
    const toState = parseInt(cust.stateCode) || fromState;
    const isInterState = fromState !== toState;

    // Doc Type
    let docType = 'INV';
    if (inv.invoiceType === 'BILL_OF_SUPPLY') docType = 'BIL';
    else if (inv.invoiceType === 'CREDIT_NOTE') docType = 'CRN';
    else if (inv.invoiceType === 'DEBIT_NOTE') docType = 'DBN';
    else if (inv.invoiceType === 'DELIVERY_CHALLAN') docType = 'CHN';

    // Sub-supply type (1 - Supply, 3 - Export, 8 - Others)
    let subSupplyType = '1';
    if (inv.invoiceType === 'EXPORT_INVOICE') subSupplyType = '3';

    // Item List
    const itemList = (inv.items || []).map((it, idx) => {
      const hsnNum = parseInt(String(it.hsnCode || '8471').replace(/\D/g, '')) || 8471;
      const rate = parseFloat(it.gstRate) || 0;
      const txval = parseFloat(it.taxableValue) || 0;

      return {
        itemNo: idx + 1,
        productName: (it.name || 'Goods').substring(0, 100),
        productDesc: (it.name || 'Goods').substring(0, 100),
        hsnCode: hsnNum,
        quantity: parseFloat(it.quantity) || 1,
        qtyUnit: normalizeEwbUqc(it.uom || 'PCS'),
        cgstRate: isInterState ? 0 : rate / 2,
        sgstRate: isInterState ? 0 : rate / 2,
        igstRate: isInterState ? rate : 0,
        cessRate: 0,
        taxableAmount: Math.round(txval * 100) / 100
      };
    });

    const totalTaxable = Math.round((parseFloat(inv.subtotal) || 0) * 100) / 100;
    const totalCgst = Math.round((parseFloat(inv.totalCgst) || 0) * 100) / 100;
    const totalSgst = Math.round((parseFloat(inv.totalSgst) || 0) * 100) / 100;
    const totalIgst = Math.round((parseFloat(inv.totalIgst) || 0) * 100) / 100;
    const grandTotal = Math.round((parseFloat(inv.grandTotal) || 0) * 100) / 100;

    // Transport overrides from modal if provided
    const vehicleNo = (options.vehicleNumber || transport.vehicleNumber || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    const distanceKm = parseInt(options.transDistance || transport.transDistance || transport.distance || '100') || 100;
    const transporterName = options.transporterName || transport.transporterName || '';
    const transporterId = (options.transporterId || transport.transporterId || '').trim().toUpperCase();
    const transDocNo = options.lrNumber || transport.lrNumber || transport.transDocNo || '';
    const transMode = options.transMode || transport.transMode || '1'; // 1-Road, 2-Rail, 3-Air, 4-Ship
    const vehicleType = options.vehicleType || transport.vehicleType || 'R'; // R-Regular, O-ODC

    return {
      userGstin: fromGstin,
      supplyType: 'O', // Outward
      subSupplyType,
      docType,
      docNo: inv.invoiceNumber || 'INV-001',
      docDate: formatEwbDate(inv.invoiceDate),
      transType: cust.shippingAddressLine1 && cust.shippingAddressLine1 !== cust.addressLine1 ? '2' : '1', // 1-Regular, 2-Bill to Ship to
      fromGstin,
      fromTrdName: (biz.businessName || 'Seller Trade Name').substring(0, 100),
      fromAddr1: (biz.addressLine1 || 'Main Street').substring(0, 100),
      fromAddr2: (biz.addressLine2 || '').substring(0, 100),
      fromPlace: (biz.city || 'Mumbai').substring(0, 50),
      fromPincode: parseInt(String(biz.pincode || '400001').replace(/\D/g, '')) || 400001,
      actFromStateCode: fromState,
      fromStateCode: fromState,
      toGstin,
      toTrdName: (cust.name || 'Recipient Name').substring(0, 100),
      toAddr1: (cust.shippingAddressLine1 || cust.addressLine1 || 'Destination Address').substring(0, 100),
      toAddr2: '',
      toPlace: (cust.shippingCity || cust.city || 'Pune').substring(0, 50),
      toPincode: parseInt(String(cust.shippingPincode || cust.pincode || '411001').replace(/\D/g, '')) || 411001,
      actToStateCode: toState,
      toStateCode: toState,
      totalValue: totalTaxable,
      cgstValue: isInterState ? 0 : totalCgst,
      sgstValue: isInterState ? 0 : totalSgst,
      igstValue: isInterState ? totalIgst : 0,
      cessValue: 0,
      totInvValue: grandTotal,
      transMode: String(transMode),
      transDistance: String(distanceKm),
      transporterName: transporterName.substring(0, 100),
      transporterId: transporterId.length === 15 ? transporterId : '',
      transDocNo: transDocNo.substring(0, 30),
      transDocDate: formatEwbDate(inv.invoiceDate),
      vehicleNo: vehicleNo.substring(0, 20),
      vehicleType,
      itemList
    };
  });

  return {
    version: '1.0.0621',
    billLists
  };
}

import React, { useState, useEffect, useMemo } from 'react';
import api, { getCachedWorkspaceData } from '../services/api';
import SEO from '../components/SEO';
import { getTenantId } from '../utils/tenant';
import { 
  generateGstr1Json, 
  generateSalesRegisterCsv, 
  generateB2bCsv, 
  generateHsnCsv, 
  downloadFile,
  getFilingPeriod,
  formatGstDate
} from '../utils/gstr1Generator';
import { 
  BarChart3, 
  FileSpreadsheet, 
  Download, 
  TrendingUp, 
  Percent, 
  Layers, 
  Calendar, 
  Building2, 
  ShoppingBag, 
  Package, 
  RotateCcw, 
  FileText, 
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  FileCode,
  IndianRupee,
  Clock,
  ArrowUpDown
} from 'lucide-react';

function getCachedInvoices() {
  try {
    const cached = getCachedWorkspaceData();
    if (cached.invoices && cached.invoices.length > 0) {
      return cached.invoices;
    }
    const tenantId = getTenantId();
    const raw = localStorage.getItem('billvyapar_cloud_db_v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      const doublePrefixed = 'user_' + tenantId;
      if (parsed.invoices) {
        if (parsed.invoices[tenantId] && parsed.invoices[tenantId].length > 0) {
          return parsed.invoices[tenantId];
        }
        if (parsed.invoices[doublePrefixed] && parsed.invoices[doublePrefixed].length > 0) {
          return parsed.invoices[doublePrefixed];
        }
        if (parsed.invoices['default_tenant'] && parsed.invoices['default_tenant'].length > 0) {
          return parsed.invoices['default_tenant'];
        }
      }
    }
  } catch (e) {}
  return [];
}

export default function Reports() {
  const initialCache = getCachedWorkspaceData();
  const initialInvoices = initialCache.invoices?.length ? initialCache.invoices : getCachedInvoices();
  const [invoices, setInvoices] = useState(initialInvoices);
  const [businessProfile, setBusinessProfile] = useState(initialCache.profile || null);
  const [loading, setLoading] = useState(initialInvoices.length === 0);

  // Financial Year Selection (REP-01)
  const getDefaultFy = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = d.getMonth();
    const startY = m >= 3 ? y : y - 1;
    return `${startY}-${startY + 1}`;
  };

  const [selectedFy, setSelectedFy] = useState(getDefaultFy());

  // Period / Date Filters
  const [periodFilter, setPeriodFilter] = useState('THIS_MONTH'); // 'THIS_MONTH' | 'LAST_MONTH' | 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'FY' | 'ALL' | 'CUSTOM'
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Active Tab
  const [activeTab, setActiveTab] = useState('SLABS'); // 'SLABS' | 'B2B' | 'B2CS' | 'HSN' | 'CDNR'

  useEffect(() => {
    async function loadReportsData() {
      try {
        if (initialInvoices.length === 0) {
          setLoading(true);
        }
        const [invRes, profileRes] = await Promise.all([
          api.get('/invoices'),
          api.get('/profile')
        ]);

        if (invRes.data?.success && invRes.data?.data) {
          setInvoices(invRes.data.data);
        }
        if (profileRes.data?.success && profileRes.data?.data) {
          setBusinessProfile(profileRes.data.data);
        }
      } catch (err) {
        console.error('Failed to load reports data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadReportsData();
  }, []);

  // Filter Invoices by Period
  const filteredInvoices = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-indexed

    const [fyStartYearStr, fyEndYearStr] = (selectedFy || '2026-2027').split('-');
    const fyStartYear = parseInt(fyStartYearStr, 10) || currentYear;
    const fyEndYear = parseInt(fyEndYearStr, 10) || (fyStartYear + 1);

    return invoices.filter(inv => {
      if (periodFilter === 'ALL') return true;

      const invDate = inv.invoiceDate ? new Date(inv.invoiceDate) : null;
      if (!invDate || isNaN(invDate.getTime())) return true;

      if (periodFilter === 'THIS_MONTH') {
        return invDate.getMonth() === currentMonth && invDate.getFullYear() === currentYear;
      }

      if (periodFilter === 'LAST_MONTH') {
        const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
        const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
        return invDate.getMonth() === lastMonth && invDate.getFullYear() === lastMonthYear;
      }

      // Financial Year Quarters (Apr-Mar) based on selectedFy
      const m = invDate.getMonth();
      const yr = invDate.getFullYear();

      if (periodFilter === 'Q1') {
        return (m >= 3 && m <= 5) && (yr === fyStartYear);
      }
      if (periodFilter === 'Q2') {
        return (m >= 6 && m <= 8) && (yr === fyStartYear);
      }
      if (periodFilter === 'Q3') {
        return (m >= 9 && m <= 11) && (yr === fyStartYear);
      }
      if (periodFilter === 'Q4') {
        return (m >= 0 && m <= 2) && (yr === fyEndYear);
      }

      if (periodFilter === 'FY') {
        const fyStart = new Date(fyStartYear, 3, 1);
        const fyEnd = new Date(fyEndYear, 2, 31, 23, 59, 59);
        return invDate >= fyStart && invDate <= fyEnd;
      }

      if (periodFilter === 'CUSTOM') {
        if (customStartDate && new Date(customStartDate) > invDate) return false;
        if (customEndDate && new Date(customEndDate + 'T23:59:59') < invDate) return false;
        return true;
      }

      return true;
    });
  }, [invoices, periodFilter, selectedFy, customStartDate, customEndDate]);

  // UNVERIFIED: Rate list derived from statutory tax schedules and general tax commentary.
  // Not extracted from an authenticated official GSTN schema definition.
  const OFFICIAL_PORTAL_RATES = [0, 0.1, 0.25, 1, 1.5, 3, 5, 6, 7.5, 12, 18, 28, 40];

  const nonStandardRates = useMemo(() => {
    const ratesSet = new Set();
    filteredInvoices.forEach(inv => {
      (inv.items || []).forEach(it => {
        const r = parseFloat(it.gstRate);
        if (!isNaN(r) && !OFFICIAL_PORTAL_RATES.includes(r)) {
          ratesSet.add(r);
        }
      });
    });
    return Array.from(ratesSet).sort((a, b) => a - b);
  }, [filteredInvoices]);

  // Financial & Tax Calculations
  const metrics = useMemo(() => {
    let totalGrossSales = 0;
    let b2bSales = 0;
    let b2cSales = 0;
    let exportSales = 0;
    let creditNotesVal = 0;
    let totalTaxable = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalIgst = 0;
    let totalTax = 0;

    let b2bCount = 0;
    let b2cCount = 0;
    let cdnrCount = 0;

    // Rate Slabs Aggregation (including GST 2.0 slabs)
    const slabs = {
      0: { slab: '0%', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      0.25: { slab: '0.25%', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      3: { slab: '3%', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      5: { slab: '5%', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      12: { slab: '12%', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      18: { slab: '18%', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      28: { slab: '28%', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      40: { slab: '40%', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 }
    };

    // HSN Aggregation
    const hsnMap = {};

    filteredInvoices.forEach(inv => {
      const gTotal = parseFloat(inv.grandTotal) || 0;
      const invType = inv.invoiceType || 'TAX_INVOICE';
      const custGstin = inv.customer?.gstin ? inv.customer.gstin.trim() : '';
      const isReg = custGstin && custGstin.length === 15;
      const isInter = !inv.isIntraState;

      if (invType === 'CREDIT_NOTE' || invType === 'DEBIT_NOTE') {
        creditNotesVal += gTotal;
        cdnrCount++;
      } else if (invType === 'EXPORT_INVOICE') {
        exportSales += gTotal;
        totalGrossSales += gTotal;
      } else {
        totalGrossSales += gTotal;
        if (isReg) {
          b2bSales += gTotal;
          b2bCount++;
        } else {
          b2cSales += gTotal;
          b2cCount++;
        }
      }

      totalTaxable += parseFloat(inv.subtotal) || 0;
      totalCgst += parseFloat(inv.totalCgst) || 0;
      totalSgst += parseFloat(inv.totalSgst) || 0;
      totalIgst += parseFloat(inv.totalIgst) || 0;
      totalTax += parseFloat(inv.totalTax) || 0;

      // Line items breakdown
      (inv.items || []).forEach(it => {
        const rate = parseFloat(it.gstRate) || 0;
        if (!slabs[rate]) {
          slabs[rate] = { slab: `${rate}%`, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
        }
        const txval = parseFloat(it.taxableValue) || 0;
        const taxAmt = Math.round(txval * (rate / 100) * 100) / 100;
        const cgst = isInter ? 0 : Math.round((taxAmt / 2) * 100) / 100;
        const sgst = isInter ? 0 : Math.round((taxAmt / 2) * 100) / 100;
        const igst = isInter ? taxAmt : 0;

        if (!slabs[rate]) {
          slabs[rate] = { slab: `${rate}%`, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
        }
        slabs[rate].taxable += txval;
        slabs[rate].cgst += cgst;
        slabs[rate].sgst += sgst;
        slabs[rate].igst += igst;
        slabs[rate].totalTax += taxAmt;

        // HSN
        const hsn = (it.hsnCode || '9999').trim();
        if (!hsnMap[hsn]) {
          hsnMap[hsn] = {
            hsn,
            desc: it.name || 'Goods/Services',
            uqc: (it.uom || 'PCS').toUpperCase(),
            qty: 0,
            taxable: 0,
            cgst: 0,
            sgst: 0,
            igst: 0,
            totalTax: 0,
            totalVal: 0
          };
        }
        hsnMap[hsn].qty += (parseFloat(it.quantity) || 1);
        hsnMap[hsn].taxable += txval;
        hsnMap[hsn].cgst += cgst;
        hsnMap[hsn].sgst += sgst;
        hsnMap[hsn].igst += igst;
        hsnMap[hsn].totalTax += taxAmt;
        hsnMap[hsn].totalVal += (txval + taxAmt);
      });
    });

    return {
      totalGrossSales,
      b2bSales,
      b2cSales,
      exportSales,
      creditNotesVal,
      totalTaxable,
      totalCgst,
      totalSgst,
      totalIgst,
      totalTax,
      b2bCount,
      b2cCount,
      cdnrCount,
      slabsList: Object.values(slabs),
      hsnList: Object.values(hsnMap)
    };
  }, [filteredInvoices]);

  // Export GSTR-1 JSON (GST Portal Upload Ready)
  const handleExportGstr1Json = () => {
    const fp = getFilingPeriod();
    const gstin = businessProfile?.gstin || '27AAAAA0000A1Z5';
    const jsonPayload = generateGstr1Json(filteredInvoices, businessProfile || {}, fp);
    const jsonString = JSON.stringify(jsonPayload, null, 2);
    downloadFile(jsonString, `GSTR1_${gstin}_${fp}.json`, 'application/json');
  };

  // Export Sales Register CSV
  const handleExportSalesCsv = () => {
    const csv = generateSalesRegisterCsv(filteredInvoices);
    downloadFile(csv, `Sales_Register_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv;charset=utf-8;');
  };

  // Export B2B CSV
  const handleExportB2bCsv = () => {
    const csv = generateB2bCsv(filteredInvoices);
    downloadFile(csv, `GSTR1_B2B_Table4_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv;charset=utf-8;');
  };

  // Export HSN Summary CSV
  const handleExportHsnCsv = () => {
    const csv = generateHsnCsv(filteredInvoices, businessProfile || {});
    downloadFile(csv, `GSTR1_HSN_Table12_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv;charset=utf-8;');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900">
      <SEO 
        title="GSTR-1 Reports &amp; Sales Analytics - GSTBillo" 
        noindex={true} 
      />
      
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-indigo-600" />
            GSTR-1 Reports &amp; Sales Register
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Generate GSTR-1 helper JSON, B2B/B2C summaries, HSN Table 12, and full Sales Register spreadsheets
          </p>
        </div>

        {/* 4 Direct Export Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportGstr1Json}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
            title="Download helper JSON for GSTR-1 review"
          >
            <FileCode className="w-4 h-4" />
            <span>GSTR-1 JSON (Helper)</span>
          </button>

          <button
            onClick={handleExportSalesCsv}
            className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
            title="Export complete sales ledger with customer and tax details"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Sales CSV</span>
          </button>

          <button
            onClick={handleExportB2bCsv}
            className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-200 flex items-center gap-1.5 transition-all"
            title="Export Table 4 B2B Registered Invoices"
          >
            <Building2 className="w-4 h-4 text-indigo-600" />
            <span>B2B Table</span>
          </button>

          <button
            onClick={handleExportHsnCsv}
            className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-200 flex items-center gap-1.5 transition-all"
            title="Export Table 12 HSN Summary"
          >
            <Package className="w-4 h-4 text-purple-600" />
            <span>HSN Table</span>
          </button>
        </div>
      </div>

      {/* Non-Standard Rates Warning Banner (if custom rates exist) */}
      {nonStandardRates.length > 0 && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Non-Standard GST Rates Detected: </span>
            <span>
              Your selected invoices include custom rate(s): <strong>{nonStandardRates.map(r => `${r}%`).join(', ')}</strong>. The GST portal only accepts standard rate slabs (0%, 0.1%, 0.25%, 1%, 1.5%, 3%, 5%, 6%, 7.5%, 12%, 18%, 28%, 40%). Direct upload of these items may be rejected by the portal offline utility unless mapped to standard slabs.
            </span>
          </div>
        </div>
      )}

      {/* Official Helper Disclaimer Note */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 px-4 py-3 rounded-xl bg-amber-50/60 border border-amber-200 text-amber-900 text-xs">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
        <span>
          <strong>Notice:</strong> GSTR-1 JSON export is an experimental helper format that has <strong>NOT been validated</strong> with the official GST Offline Utility. Sub-keys like <code>b2b_hsn</code> / <code>b2c_hsn</code> and accepted rate lists are UNVERIFIED against live portal schema files. Please have your accountant test it on a small sample first before uploading to the GST portal. CSV exports provide raw ledger data.
        </span>
      </div>

      {/* Date Range / Period Filter Bar */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <span className="font-bold text-slate-700">Financial Year:</span>
          
          <select
            value={selectedFy}
            onChange={(e) => setSelectedFy(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 font-bold focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="2026-2027">FY 2026-27</option>
            <option value="2025-2026">FY 2025-26</option>
            <option value="2024-2025">FY 2024-25</option>
            <option value="2023-2024">FY 2023-24</option>
          </select>

          <div className="h-5 w-[1px] bg-slate-200 mx-1 hidden sm:block"></div>

          <button
            onClick={() => setPeriodFilter('THIS_MONTH')}
            className={`px-2.5 py-1.5 rounded-xl font-bold transition-colors ${periodFilter === 'THIS_MONTH' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            This Month
          </button>
          <button
            onClick={() => setPeriodFilter('LAST_MONTH')}
            className={`px-2.5 py-1.5 rounded-xl font-bold transition-colors ${periodFilter === 'LAST_MONTH' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            Last Month
          </button>
          <button
            onClick={() => setPeriodFilter('Q1')}
            className={`px-2.5 py-1.5 rounded-xl font-bold transition-colors ${periodFilter === 'Q1' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            Q1 (Apr-Jun)
          </button>
          <button
            onClick={() => setPeriodFilter('Q2')}
            className={`px-2.5 py-1.5 rounded-xl font-bold transition-colors ${periodFilter === 'Q2' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            Q2 (Jul-Sep)
          </button>
          <button
            onClick={() => setPeriodFilter('Q3')}
            className={`px-2.5 py-1.5 rounded-xl font-bold transition-colors ${periodFilter === 'Q3' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            Q3 (Oct-Dec)
          </button>
          <button
            onClick={() => setPeriodFilter('Q4')}
            className={`px-2.5 py-1.5 rounded-xl font-bold transition-colors ${periodFilter === 'Q4' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            Q4 (Jan-Mar)
          </button>
          <button
            onClick={() => setPeriodFilter('FY')}
            className={`px-2.5 py-1.5 rounded-xl font-bold transition-colors ${periodFilter === 'FY' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            Full FY
          </button>
          <button
            onClick={() => setPeriodFilter('ALL')}
            className={`px-2.5 py-1.5 rounded-xl font-bold transition-colors ${periodFilter === 'ALL' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            All Time ({invoices.length})
          </button>
          <button
            onClick={() => setPeriodFilter('CUSTOM')}
            className={`px-2.5 py-1.5 rounded-xl font-bold transition-colors ${periodFilter === 'CUSTOM' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            Custom...
          </button>
        </div>

        {/* Custom Start/End Date Pickers */}
        {periodFilter === 'CUSTOM' && (
          <div className="flex flex-wrap items-center gap-2 animate-fadeIn">
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="py-1 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 focus:outline-none"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="py-1 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* 5 High-Impact Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Gross Turnover */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1.5">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Gross Turnover</div>
          <div className="text-2xl font-extrabold text-slate-900">
            ₹{metrics.totalGrossSales.toLocaleString('en-IN')}.00
          </div>
          <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> {filteredInvoices.length} Total Documents
          </p>
        </div>

        {/* B2B Registered Sales */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1.5">
          <div className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">B2B Registered (Table 4)</div>
          <div className="text-2xl font-extrabold text-indigo-600">
            ₹{metrics.b2bSales.toLocaleString('en-IN')}.00
          </div>
          <p className="text-[11px] text-slate-500">
            {metrics.b2bCount} GST Registered Invoices
          </p>
        </div>

        {/* B2C Retail Sales */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1.5">
          <div className="text-[11px] font-bold text-cyan-700 uppercase tracking-wider">B2C Retail (Table 7)</div>
          <div className="text-2xl font-extrabold text-cyan-600">
            ₹{metrics.b2cSales.toLocaleString('en-IN')}.00
          </div>
          <p className="text-[11px] text-slate-500">
            {metrics.b2cCount} Consumer Sales
          </p>
        </div>

        {/* Total GST Tax Collected */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1.5">
          <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">GST Tax Output</div>
          <div className="text-2xl font-extrabold text-emerald-700">
            ₹{metrics.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-500">
            CGST: ₹{metrics.totalCgst.toFixed(2)} | SGST: ₹{metrics.totalSgst.toFixed(2)}
          </p>
        </div>

        {/* Credit / Debit Notes */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1.5">
          <div className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">Credit/Debit Notes (Table 9)</div>
          <div className="text-2xl font-extrabold text-rose-600">
            ₹{metrics.creditNotesVal.toLocaleString('en-IN')}.00
          </div>
          <p className="text-[11px] text-slate-500">
            {metrics.cdnrCount} Adjustment Notes
          </p>
        </div>
      </div>

      {/* Interactive Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-bold">
        <button
          onClick={() => setActiveTab('SLABS')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'SLABS'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Percent className="w-4 h-4" />
          <span>GST Rate Slabs (0%, 5%, 18%, 40% & Legacy Slabs)</span>
        </button>

        <button
          onClick={() => setActiveTab('B2B')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'B2B'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>B2B Invoices Table 4 ({metrics.b2bCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('HSN')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'HSN'
              ? 'bg-purple-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>HSN Summary Table 12 ({metrics.hsnList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('CDNR')}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'CDNR'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <RotateCcw className="w-4 h-4" />
          <span>Credit / Debit Notes Table 9 ({metrics.cdnrCount})</span>
        </button>
      </div>

      {/* Tab 1: GST Rate Slabs Summary */}
      {activeTab === 'SLABS' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">GST Rate Slabs Breakdown</h3>
              <p className="text-xs text-slate-500 mt-0.5">Aggregated taxable values and CGST/SGST/IGST tax collected per slab</p>
            </div>
            <button
              onClick={handleExportSalesCsv}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Rate Slab</th>
                  <th className="py-3 px-4 text-right">Taxable Value (₹)</th>
                  <th className="py-3 px-4 text-right">CGST (₹)</th>
                  <th className="py-3 px-4 text-right">SGST (₹)</th>
                  <th className="py-3 px-4 text-right">IGST (₹)</th>
                  <th className="py-3 px-4 text-right">Total Tax Amount (₹)</th>
                  <th className="py-3 px-4 text-right">Total Value (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.slabsList.map(row => (
                  <tr key={row.slab} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {row.slab} GST
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-slate-700">
                      ₹{row.taxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-600">
                      ₹{row.cgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-600">
                      ₹{row.sgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-600">
                      ₹{row.igst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-indigo-600">
                      ₹{row.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                      ₹{(row.taxable + row.totalTax).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 font-bold text-slate-900 border-t-2 border-slate-200">
                  <td className="py-4 px-4 uppercase text-xs">Total Aggregate</td>
                  <td className="py-4 px-4 text-right font-extrabold text-slate-900">
                    ₹{metrics.totalTaxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-4 px-4 text-right text-slate-700">
                    ₹{metrics.totalCgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-4 px-4 text-right text-slate-700">
                    ₹{metrics.totalSgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-4 px-4 text-right text-slate-700">
                    ₹{metrics.totalIgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-4 px-4 text-right text-emerald-600 font-extrabold text-sm">
                    ₹{metrics.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-4 px-4 text-right text-slate-900 font-extrabold text-sm">
                    ₹{(metrics.totalTaxable + metrics.totalTax).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: B2B Registered Invoices (Table 4) */}
      {activeTab === 'B2B' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Table 4: B2B Taxable Supplies</h3>
              <p className="text-xs text-slate-500 mt-0.5">Invoices issued to registered recipients with valid 15-character GSTIN</p>
            </div>
            <button
              onClick={handleExportB2bCsv}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1.5 transition-colors border border-indigo-200"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Table 4 CSV</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">GSTIN of Recipient</th>
                  <th className="py-3 px-4">Party Trade Name</th>
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Place of Supply</th>
                  <th className="py-3 px-4 text-right">Taxable (₹)</th>
                  <th className="py-3 px-4 text-right">Tax (₹)</th>
                  <th className="py-3 px-4 text-right">Invoice Total (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices
                  .filter(inv => inv.customer?.gstin && inv.customer.gstin.length === 15)
                  .map(inv => (
                    <tr key={inv.id || inv.invoiceNumber} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">
                        {inv.customer.gstin}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {inv.customer.name}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {formatGstDate(inv.invoiceDate)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {inv.customer.stateCode || '27'} - {inv.customer.stateName || 'Maharashtra'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-slate-800">
                        ₹{parseFloat(inv.subtotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-indigo-600">
                        ₹{parseFloat(inv.totalTax || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                        ₹{parseFloat(inv.grandTotal || 0).toLocaleString('en-IN')}.00
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: HSN Summary (Table 12) */}
      {activeTab === 'HSN' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Table 12: HSN/SAC Summary of Outward Supplies</h3>
              <p className="text-xs text-slate-500 mt-0.5">Aggregated quantity, taxable values, and integrated/central/state tax per HSN code</p>
            </div>
            <button
              onClick={handleExportHsnCsv}
              className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold flex items-center gap-1.5 transition-colors border border-purple-200"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Table 12 CSV</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">HSN Code</th>
                  <th className="py-3 px-4">Item Description</th>
                  <th className="py-3 px-4 text-center">UQC</th>
                  <th className="py-3 px-4 text-center">Total Quantity</th>
                  <th className="py-3 px-4 text-right">Taxable Value (₹)</th>
                  <th className="py-3 px-4 text-right">CGST (₹)</th>
                  <th className="py-3 px-4 text-right">SGST (₹)</th>
                  <th className="py-3 px-4 text-right">IGST (₹)</th>
                  <th className="py-3 px-4 text-right">Total Value (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.hsnList.map(h => (
                  <tr key={h.hsn} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono font-bold text-purple-700">
                      {h.hsn}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-900">
                      {h.desc}
                    </td>
                    <td className="py-3.5 px-4 text-center text-slate-500 font-bold">
                      {h.uqc}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-800">
                      {h.qty}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-slate-800">
                      ₹{h.taxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-600">
                      ₹{h.cgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-600">
                      ₹{h.sgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-600">
                      ₹{h.igst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                      ₹{h.totalVal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Credit / Debit Notes (Table 9) */}
      {activeTab === 'CDNR' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Table 9B: Credit &amp; Debit Notes (CDNR / CDNUR)</h3>
              <p className="text-xs text-slate-500 mt-0.5">Summary of adjustment notes issued against outward supplies</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Note Type</th>
                  <th className="py-3 px-4">Note Number</th>
                  <th className="py-3 px-4">Note Date</th>
                  <th className="py-3 px-4">Original Invoice #</th>
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">GSTIN</th>
                  <th className="py-3 px-4 text-right">Adjustment Value (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices
                  .filter(inv => inv.invoiceType === 'CREDIT_NOTE' || inv.invoiceType === 'DEBIT_NOTE')
                  .map(inv => (
                    <tr key={inv.id || inv.invoiceNumber} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          inv.invoiceType === 'CREDIT_NOTE' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {inv.invoiceType === 'CREDIT_NOTE' ? 'Credit Note' : 'Debit Note'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {formatGstDate(inv.invoiceDate)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700">
                        {inv.originalInvoiceReference?.invoiceNumber || '-'}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {inv.customer?.name}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500">
                        {inv.customer?.gstin || 'Unregistered'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                        ₹{parseFloat(inv.grandTotal || 0).toLocaleString('en-IN')}.00
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}

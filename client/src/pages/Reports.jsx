import React, { useState, useEffect } from 'react';
import api from '../services/api';
import SEO from '../components/SEO';
import { 
  BarChart3, 
  FileSpreadsheet, 
  TrendingUp, 
  Percent, 
  Layers
} from 'lucide-react';

export default function Reports() {
  const [stats, setStats] = useState(null);
  const [gstrData, setGstrData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadReportsData() {
      try {
        setLoading(true);
        const [statsRes, gstrRes] = await Promise.all([
          api.get('/reports/dashboard-stats'),
          api.get('/reports/gst-filing')
        ]);

        if (statsRes.data.success) setStats(statsRes.data.data);
        if (gstrRes.data.success) setGstrData(gstrRes.data.data);
      } catch (err) {
        console.error('Failed to load reports:', err);
      } finally {
        setLoading(false);
      }
    }

    loadReportsData();
  }, []);

  const exportCSV = () => {
    if (!gstrData) return;

    let csv = 'GST Tax Rate Slab,Taxable Value (INR),Total GST Tax Amount (INR)\n';
    gstrData.gstSlabs.forEach(row => {
      csv += `"${row.slab}",${row.taxableValue.toFixed(2)},${row.taxAmount.toFixed(2)}\n`;
    });
    csv += `\n"TOTAL",${gstrData.totalTaxableValue.toFixed(2)},${gstrData.totalTax.toFixed(2)}\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `GSTR1_Monthly_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-500 text-sm">
        Loading reports...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900">
      <SEO 
        title="GST Reports & Tax Summaries - BillVyapar" 
        noindex={true} 
      />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            <BarChart3 className="w-7 h-7 text-indigo-600" />
            GST Monthly Return Summary
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Organized tax breakdown by GST rate slabs for monthly GSTR-1 return filing
          </p>
        </div>

        <button
          onClick={exportCSV}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-all"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Export GSTR-1 CSV Report
        </button>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1.5">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Sales Revenue</div>
          <div className="text-2xl font-extrabold text-slate-900">
            ₹{(stats?.totalRevenue || 0).toLocaleString('en-IN')}.00
          </div>
          <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Gross Sales
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1.5">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total GST Collected</div>
          <div className="text-2xl font-extrabold text-indigo-600">
            ₹{(stats?.totalGstCollected || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-500">
            CGST: ₹{stats?.totalCgst?.toFixed(2)} | SGST: ₹{stats?.totalSgst?.toFixed(2)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1.5">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Integrated GST (IGST)</div>
          <div className="text-2xl font-extrabold text-purple-600">
            ₹{(stats?.totalIgst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-500">Inter-State GST Collection</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-1.5">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pending Receivables</div>
          <div className="text-2xl font-extrabold text-amber-600">
            ₹{(stats?.unpaidAmount || 0).toLocaleString('en-IN')}.00
          </div>
          <p className="text-[11px] text-amber-700 font-medium">
            {stats?.unpaidCount || 0} Unpaid Invoice(s)
          </p>
        </div>

      </div>

      {/* GSTR-1 Tax Rate Slab Table */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Percent className="w-5 h-5 text-indigo-600" />
              GSTR-1 Tax Rate Slab Summary Table
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Use these aggregated figures for your monthly GST return filing</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">GST Tax Rate Slab</th>
                <th className="py-3 px-4 text-right">Taxable Value (₹)</th>
                <th className="py-3 px-4 text-right">Total GST Tax Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {gstrData?.gstSlabs?.map((row) => (
                <tr key={row.slab} className="hover:bg-slate-50/80">
                  <td className="py-3.5 px-4 font-bold text-slate-900">
                    {row.slab} GST
                  </td>
                  <td className="py-3.5 px-4 text-right text-slate-700 font-medium">
                    ₹{row.taxableValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-indigo-600">
                    ₹{row.taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 font-bold text-slate-900 border-t-2 border-slate-200">
                <td className="py-3.5 px-4 uppercase text-xs">Total Aggregate</td>
                <td className="py-3.5 px-4 text-right text-slate-900">
                  ₹{(gstrData?.totalTaxableValue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="py-3.5 px-4 text-right text-emerald-600 text-base">
                  ₹{(gstrData?.totalTax || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

    </div>
  );
}

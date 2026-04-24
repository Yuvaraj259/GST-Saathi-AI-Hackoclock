import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { FileText, CheckCircle, Download, RefreshCw, TrendingUp, TrendingDown, Calendar, Filter } from 'lucide-react';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const CURRENT_YEAR = new Date().getFullYear();

const formatINR = (n) => n ? `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹0.00';

const SummaryTable = ({ title, rows }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-sm">
      <tbody className="divide-y divide-slate-100">
        {rows.map(([label, value, highlight]) => (
          <tr key={label} className="hover:bg-slate-50">
            <td className="py-3 px-4 text-slate-600">{label}</td>
            <td className={`py-3 px-4 text-right font-bold ${highlight ? 'text-blue-700 text-lg' : 'text-slate-700'}`}>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const GSTRSummary = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('GSTR-1');
  const [gstr1, setGstr1] = useState(null);
  const [gstr3b, setGstr3b] = useState(null);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(CURRENT_YEAR);
  const [exporting, setExporting] = useState(false);

  const fetchData = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [g1, g3] = await Promise.all([
        api.get(`/dashboard/gstr1/${user.id}?month=${month}&year=${year}`),
        api.get(`/dashboard/gstr3b/${user.id}?month=${month}&year=${year}`)
      ]);
      setGstr1(g1.data);
      setGstr3b(g3.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [user?.id, month, year]);

  const downloadReport = async () => {
    setExporting(true);
    try {
      const resp = await api.get(`/reports/generate/${user.id}?month=${month}&year=${year}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([resp.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `GST_Report_${MONTHS[month-1]}_${year}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) { alert('Report generation failed: ' + e.message); }
    finally { setExporting(false); }
  };

  const gstr1Rows = gstr1 ? [
    ['Period', gstr1.period],
    ['B2B Invoices (Registered Buyers)', gstr1.b2b?.length?.toString() || '0'],
    ['B2C Invoices (Unregistered Buyers)', gstr1.b2c?.length?.toString() || '0'],
    ['Total Taxable Value', formatINR(gstr1.totals?.taxableValue)],
    ['CGST', formatINR(gstr1.totals?.cgst)],
    ['SGST', formatINR(gstr1.totals?.sgst)],
    ['IGST', formatINR(gstr1.totals?.igst)],
    ['Total Invoice Value', formatINR(gstr1.totals?.total), true],
  ] : [];

  const gstr3bRows = gstr3b ? [
    ['Period', gstr3b.period],
    ['--- OUTWARD SUPPLIES ---', ''],
    ['Taxable Value', formatINR(gstr3b.outwardSupplies?.taxableValue)],
    ['CGST (Output)', formatINR(gstr3b.outwardSupplies?.cgst)],
    ['SGST (Output)', formatINR(gstr3b.outwardSupplies?.sgst)],
    ['IGST (Output)', formatINR(gstr3b.outwardSupplies?.igst)],
    ['--- ITC AVAILABLE ---', ''],
    ['CGST (Input Credit)', formatINR(gstr3b.itcAvailable?.cgst)],
    ['SGST (Input Credit)', formatINR(gstr3b.itcAvailable?.sgst)],
    ['IGST (Input Credit)', formatINR(gstr3b.itcAvailable?.igst)],
    ['--- NET TAX PAYABLE ---', ''],
    ['CGST Payable', formatINR(gstr3b.netPayable?.cgst)],
    ['SGST Payable', formatINR(gstr3b.netPayable?.sgst)],
    ['IGST Payable', formatINR(gstr3b.netPayable?.igst)],
    ['TOTAL TAX PAYABLE', formatINR(gstr3b.totalPayable), true],
  ] : [];

  const chartData = gstr3b ? [
    { name: 'CGST', output: gstr3b.outwardSupplies?.cgst || 0, itc: gstr3b.itcAvailable?.cgst || 0, payable: gstr3b.netPayable?.cgst || 0 },
    { name: 'SGST', output: gstr3b.outwardSupplies?.sgst || 0, itc: gstr3b.itcAvailable?.sgst || 0, payable: gstr3b.netPayable?.sgst || 0 },
    { name: 'IGST', output: gstr3b.outwardSupplies?.igst || 0, itc: gstr3b.itcAvailable?.igst || 0, payable: gstr3b.netPayable?.igst || 0 },
  ] : [];

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-800">GSTR Summary</h2>
          <p className="text-sm text-slate-400">One-tap filing-ready summaries for GSTR-1 and GSTR-3B</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <select value={month} onChange={e => setMonth(Number(e.target.value))} className="input-primary py-2 text-sm w-36">
            {MONTHS.map((m, i) => <option key={m} value={i+1}>{m}</option>)}
          </select>
          <select value={year} onChange={e => setYear(Number(e.target.value))} className="input-primary py-2 text-sm w-28">
            {[CURRENT_YEAR, CURRENT_YEAR-1, CURRENT_YEAR-2].map(y => <option key={y}>{y}</option>)}
          </select>
          <button onClick={fetchData} className="btn-secondary py-2 text-sm">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            id="download-report-btn"
            onClick={downloadReport}
            disabled={exporting}
            className="btn-primary py-2 text-sm"
          >
            {exporting ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <><Download size={14} /> Export PDF</>
            )}
          </button>
        </div>
      </div>

      {/* Filing readiness alert */}
      {gstr3b?.filingReadiness && (
        <div className={`flex items-center gap-4 p-4 rounded-2xl border ${
          gstr3b.filingReadiness.hasAllInvoices ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'
        }`}>
          {gstr3b.filingReadiness.hasAllInvoices 
            ? <CheckCircle size={20} className="text-green-600 flex-shrink-0" />
            : <FileText size={20} className="text-amber-600 flex-shrink-0" />
          }
          <div>
            <p className={`font-bold text-sm ${gstr3b.filingReadiness.hasAllInvoices ? 'text-green-700' : 'text-amber-700'}`}>
              {gstr3b.filingReadiness.hasAllInvoices ? '✅ Ready to File — All data available' : '⚠️ Incomplete — Upload pending invoices'}
            </p>
            {gstr3b.filingReadiness.pendingInvoices > 0 && (
              <p className="text-amber-600 text-xs">{gstr3b.filingReadiness.pendingInvoices} invoice(s) still in pending status</p>
            )}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-2xl w-fit">
        {['GSTR-1', 'GSTR-3B'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-2.5 rounded-xl font-semibold text-sm transition-all ${
              activeTab === tab 
                ? 'bg-white text-blue-700 shadow-sm' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="h-64 shimmer rounded-2xl"></div>
        </div>
      ) : (
        <>
          {/* GSTR-1 */}
          {activeTab === 'GSTR-1' && (
            <div className="space-y-4 animate-fade-in">
              <div className="bg-white rounded-3xl border border-slate-100 shadow-card overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800">GSTR-1 Summary</h3>
                    <p className="text-xs text-slate-400">Outward Supplies for {gstr1?.period}</p>
                  </div>
                  <span className="badge-info">Outward Supplies</span>
                </div>
                {gstr1Rows.length > 0 ? (
                  <SummaryTable title="GSTR-1" rows={gstr1Rows} />
                ) : (
                  <div className="py-12 text-center text-slate-400">
                    <FileText size={32} className="mx-auto mb-3 text-slate-200" />
                    <p>No sales invoices found for this period</p>
                  </div>
                )}
              </div>

              <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl">
                <p className="text-xs text-blue-600 font-medium">
                  <strong>📋 GSTR-1 Filing Tip:</strong> Include all B2B (registered buyers) and B2C (unregistered) sales invoices. 
                  Due date: 11th of next month. File at <strong>gst.gov.in</strong>
                </p>
              </div>
            </div>
          )}

          {/* GSTR-3B */}
          {activeTab === 'GSTR-3B' && (
            <div className="space-y-4 animate-fade-in">
              {/* Chart */}
              {chartData.some(d => d.output > 0 || d.itc > 0) && (
                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-card">
                  <h3 className="font-bold text-slate-800 mb-1">Tax vs ITC Comparison</h3>
                  <p className="text-xs text-slate-400 mb-4">Output tax, ITC, and net payable</p>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} 
                        tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                      <Tooltip formatter={(v) => [`₹${v.toLocaleString('en-IN')}`, '']}
                        contentStyle={{ borderRadius: 12, fontSize: 11, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                      <Bar dataKey="output" fill="#3b82f6" radius={[6,6,0,0]} name="Output Tax" />
                      <Bar dataKey="itc" fill="#10b981" radius={[6,6,0,0]} name="ITC" />
                      <Bar dataKey="payable" fill="#ef4444" radius={[6,6,0,0]} name="Net Payable" />
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="flex gap-4 mt-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-blue-500"></span>Output Tax</span>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-green-500"></span>ITC</span>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-red-500"></span>Net Payable</span>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-3xl border border-slate-100 shadow-card overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800">GSTR-3B Summary</h3>
                    <p className="text-xs text-slate-400">Tax liability & ITC for {gstr3b?.period}</p>
                  </div>
                  <span className="badge-warning">Monthly Return</span>
                </div>
                {gstr3bRows.length > 0 ? (
                  <SummaryTable title="GSTR-3B" rows={gstr3bRows} />
                ) : (
                  <div className="py-12 text-center text-slate-400">
                    <FileText size={32} className="mx-auto mb-3 text-slate-200" />
                    <p>No invoice data found for this period</p>
                  </div>
                )}
              </div>

              <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl">
                <p className="text-xs text-amber-700 font-medium">
                  <strong>📋 GSTR-3B Filing Tip:</strong> Pay the net tax payable (after ITC adjustment) by the 20th of next month. 
                  File and pay at <strong>gst.gov.in</strong>. Late fees apply from the 21st.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default GSTRSummary;

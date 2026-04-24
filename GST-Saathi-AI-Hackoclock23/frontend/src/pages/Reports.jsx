import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { 
  FileText, Download, Filter, Search, Calendar, 
  BarChart3, CheckCircle, AlertTriangle, FilePieChart,
  ArrowRight, Printer, Mail, Share2
} from 'lucide-react';

const ReportCard = ({ title, date, size, type, onDownload }) => (
  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
    <div className="flex items-start justify-between mb-4">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
        type === 'annual' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'
      }`}>
        <FilePieChart size={24} />
      </div>
      <button 
        onClick={onDownload}
        className="p-2 rounded-xl bg-slate-50 text-slate-400 group-hover:text-blue-600 group-hover:bg-blue-50 transition-all"
      >
        <Download size={18} />
      </button>
    </div>
    <h3 className="font-bold text-slate-800 mb-1">{title}</h3>
    <div className="flex items-center gap-3 text-xs text-slate-400">
      <span className="flex items-center gap-1"><Calendar size={12} /> {date}</span>
      <span className="flex items-center gap-1"><FileText size={12} /> {size}</span>
    </div>
    <div className="mt-4 flex gap-2">
      <button className="flex-1 py-2 rounded-xl bg-slate-50 text-slate-600 text-xs font-semibold hover:bg-slate-100 transition-all flex items-center justify-center gap-2">
        <Mail size={14} /> Email
      </button>
      <button className="flex-1 py-2 rounded-xl bg-slate-50 text-slate-600 text-xs font-semibold hover:bg-slate-100 transition-all flex items-center justify-center gap-2">
        <Printer size={14} /> Print
      </button>
    </div>
  </div>
);

const Reports = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  const handleGenerate = async () => {
    setExporting(true);
    try {
      const resp = await api.get(`/reports/generate/${user.id}?month=${month}&year=${year}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([resp.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `GST_Saathi_Report_${month}_${year}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      alert('Report generation failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const monthlyReports = [
    { title: 'March 2024 GST Summary', date: '05 Apr 2024', size: '1.2 MB', type: 'monthly' },
    { title: 'February 2024 GST Summary', date: '04 Mar 2024', size: '1.1 MB', type: 'monthly' },
    { title: 'January 2024 GST Summary', date: '06 Feb 2024', size: '0.9 MB', type: 'monthly' },
  ];

  return (
    <div className="p-6 space-y-8 max-w-6xl mx-auto">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-indigo-900 to-blue-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-md">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/10 text-blue-200 text-xs font-bold mb-4 uppercase tracking-widest">
              Professional Reporting
            </div>
            <h1 className="text-3xl font-black mb-4">Generate Compliance Reports in Seconds</h1>
            <p className="text-blue-100 text-sm leading-relaxed mb-6">
              Get detailed analysis of your sales, purchases, and tax breakdowns. Ready for your CA or for internal record keeping.
            </p>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <select 
                  value={month} 
                  onChange={(e) => setMonth(e.target.value)}
                  className="bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-white/30"
                >
                  <option value="1" className="text-slate-800">January</option>
                  <option value="2" className="text-slate-800">February</option>
                  <option value="3" className="text-slate-800">March</option>
                  <option value="4" className="text-slate-800">April</option>
                  {/* Add more as needed */}
                </select>
                <select 
                  value={year} 
                  onChange={(e) => setYear(e.target.value)}
                  className="bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-white/30"
                >
                  <option value="2024" className="text-slate-800">2024</option>
                  <option value="2023" className="text-slate-800">2023</option>
                </select>
              </div>
              <button 
                onClick={handleGenerate}
                disabled={exporting}
                className="btn-primary bg-white text-blue-900 border-none hover:bg-blue-50 py-2"
              >
                {exporting ? 'Generating...' : <><Download size={18} /> Generate PDF</>}
              </button>
            </div>
          </div>
          <div className="hidden md:block">
            <div className="relative">
              <div className="w-48 h-64 bg-white/10 rounded-2xl border border-white/20 backdrop-blur-sm -rotate-6 flex flex-col p-4">
                <div className="w-full h-4 bg-white/20 rounded-full mb-4"></div>
                <div className="w-3/4 h-2 bg-white/10 rounded-full mb-2"></div>
                <div className="w-full h-2 bg-white/10 rounded-full mb-2"></div>
                <div className="flex-1"></div>
                <div className="w-full h-8 bg-blue-400/30 rounded-xl"></div>
              </div>
              <div className="absolute top-4 left-4 w-48 h-64 bg-white rounded-2xl shadow-2xl flex flex-col p-4 text-slate-800 font-sans">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center text-white text-[10px] font-bold">GS</div>
                  <span className="text-[10px] font-bold text-slate-400">GST SAATHI REPORT</span>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="h-1.5 w-full bg-slate-100 rounded-full"></div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full"></div>
                  <div className="h-1.5 w-3/4 bg-slate-100 rounded-full"></div>
                </div>
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <div className="h-12 bg-blue-50 rounded-lg"></div>
                  <div className="h-12 bg-green-50 rounded-lg"></div>
                </div>
                <div className="h-1 w-full bg-slate-50 rounded-full mb-1"></div>
                <div className="h-1 w-full bg-slate-50 rounded-full mb-1"></div>
                <div className="h-1 w-full bg-slate-50 rounded-full"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reports Grid */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-slate-800">Recent Reports</h2>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <input 
                type="text" 
                placeholder="Search reports..." 
                className="pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <button className="p-2 border border-slate-200 rounded-xl text-slate-400 hover:bg-slate-50 transition-all">
              <Filter size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <ReportCard 
            title="Annual Audit Report FY23-24" 
            date="20 Mar 2024" 
            size="4.5 MB" 
            type="annual" 
            onDownload={() => {}} 
          />
          {monthlyReports.map((report, idx) => (
            <ReportCard 
              key={idx}
              title={report.title} 
              date={report.date} 
              size={report.size} 
              type={report.type} 
              onDownload={() => {}} 
            />
          ))}
        </div>
      </div>

      {/* Insights Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-slate-900 rounded-3xl p-8 text-white">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-400">
              <BarChart3 size={20} />
            </div>
            <h3 className="font-bold">Compliance Health Check</h3>
          </div>
          <div className="space-y-6">
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-slate-400">GSTR-3B Filing Rate</span>
                <span className="text-blue-400 font-bold">100%</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 w-full rounded-full"></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-slate-400">Invoice Accuracy</span>
                <span className="text-green-400 font-bold">98.5%</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 w-[98.5%] rounded-full"></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-slate-400">ITC Reconciliation</span>
                <span className="text-amber-400 font-bold">85%</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 w-[85%] rounded-full"></div>
              </div>
            </div>
          </div>
          <button className="w-full mt-8 py-3 rounded-2xl bg-white/5 border border-white/10 text-sm font-bold hover:bg-white/10 transition-all flex items-center justify-center gap-2">
            View Detailed Analytics <ArrowRight size={16} />
          </button>
        </div>

        <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-card">
          <h3 className="font-black text-slate-800 mb-6 flex items-center gap-3">
            <AlertTriangle className="text-amber-500" size={20} />
            Recommendations
          </h3>
          <div className="space-y-4">
            <div className="flex gap-4 p-4 rounded-2xl bg-amber-50 border border-amber-100">
              <div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center text-white flex-shrink-0">1</div>
              <div>
                <p className="text-sm font-bold text-amber-900 mb-1">Verify GSTR-2B Mismatch</p>
                <p className="text-xs text-amber-700">You have 3 invoices from last month that are not appearing in GSTR-2B. Contact your vendors.</p>
              </div>
            </div>
            <div className="flex gap-4 p-4 rounded-2xl bg-green-50 border border-green-100">
              <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white flex-shrink-0">2</div>
              <div>
                <p className="text-sm font-bold text-green-900 mb-1">ITC Optimization Ready</p>
                <p className="text-xs text-green-700">All purchase invoices are verified. You can claim full ITC of ₹12,450 this month.</p>
              </div>
            </div>
            <div className="flex gap-4 p-4 rounded-2xl bg-blue-50 border border-blue-100">
              <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white flex-shrink-0">
                <CheckCircle size={16} />
              </div>
              <div>
                <p className="text-sm font-bold text-blue-900 mb-1">Audit Trail Maintained</p>
                <p className="text-xs text-blue-700">All OCR data logs are securely stored for future tax audits.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;

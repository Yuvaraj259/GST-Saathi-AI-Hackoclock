import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import {
  TrendingUp, TrendingDown, IndianRupee, FileText, AlertTriangle, Users,
  Upload, MessageSquare, BarChart3, CheckCircle, XCircle, Clock, ArrowRight,
  RefreshCw, Shield, Zap
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const formatINR = (n) => {
  if (!n && n !== 0) return '—';
  if (n >= 10000000) return `₹${(n/10000000).toFixed(2)}Cr`;
  if (n >= 100000) return `₹${(n/100000).toFixed(2)}L`;
  return `₹${n.toLocaleString('en-IN')}`;
};

const KPICard = ({ title, value, subtitle, icon: Icon, trend, color, loading }) => (
  <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-card hover:shadow-card-hover transition-all duration-300 card-hover">
    <div className="flex items-start justify-between mb-4">
      <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}>
        <Icon size={18} />
      </div>
      {trend !== undefined && (
        <div className={`flex items-center gap-1 text-xs font-semibold ${trend >= 0 ? 'text-green-600' : 'text-red-500'}`}>
          {trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {Math.abs(trend)}%
        </div>
      )}
    </div>
    <div>
      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{title}</p>
      {loading ? (
        <div className="h-7 w-24 shimmer rounded-lg mt-1"></div>
      ) : (
        <h3 className="text-2xl font-black text-slate-800">{value}</h3>
      )}
      {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
    </div>
  </div>
);

const QuickAction = ({ to, icon: Icon, label, sublabel, color }) => (
  <Link to={to} className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-slate-100 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200">
    <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center flex-shrink-0`}>
      <Icon size={18} />
    </div>
    <div>
      <p className="text-sm font-semibold text-slate-700">{label}</p>
      <p className="text-xs text-slate-400">{sublabel}</p>
    </div>
    <ArrowRight size={16} className="text-slate-300 ml-auto" />
  </Link>
);

const Dashboard = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [penalty, setPenalty] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [summaryRes, penaltyRes] = await Promise.all([
        api.get(`/dashboard/summary/${user.id}`),
        api.get(`/penalty/predict/${user.id}`)
      ]);
      setSummary(summaryRes.data);
      setPenalty(penaltyRes.data);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Dashboard data error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [user?.id]);

  const s = summary?.summary;
  const trends = summary?.trends || [];
  const taxBreakdown = summary?.taxBreakdown || [];

  // Mock data when no invoices exist
  const mockTrends = [
    { name: 'Nov', sales: 120000, purchases: 80000, tax: 21600 },
    { name: 'Dec', sales: 145000, purchases: 95000, tax: 26100 },
    { name: 'Jan', sales: 98000, purchases: 65000, tax: 17640 },
    { name: 'Feb', sales: 175000, purchases: 120000, tax: 31500 },
    { name: 'Mar', sales: 210000, purchases: 145000, tax: 37800 },
    { name: 'Apr', sales: 165000, purchases: 110000, tax: 29700 },
  ];

  const chartData = trends.some(t => t.sales > 0) ? trends : mockTrends;

  const pieData = taxBreakdown.length > 0 ? taxBreakdown : [
    { name: 'CGST', value: 9 },
    { name: 'SGST', value: 9 },
    { name: 'IGST', value: 0 },
  ];

  return (
    <div className="p-6 space-y-6 bg-mesh min-h-full">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-3xl p-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-white/5 -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-white/5 translate-y-8 -translate-x-8"></div>
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
              <span className="text-blue-200 text-xs font-medium">Live Dashboard</span>
            </div>
            <h2 className="text-2xl font-black">
              Hello, {user?.fullName?.split(' ')[0]}! 👋
            </h2>
            <p className="text-blue-200 text-sm mt-1">
              {user?.businessName} · {user?.gstin}
            </p>
            <p className="text-blue-100 text-xs mt-2">
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {s?.filingReadiness !== undefined && (
              <div className={`px-4 py-2 rounded-xl border ${s.filingReadiness >= 80 ? 'bg-green-500/20 border-green-400/30' : 'bg-amber-500/20 border-amber-400/30'}`}>
                <p className="text-xs text-white/70">Filing Readiness</p>
                <p className="text-lg font-black">{s?.filingReadiness || 0}%</p>
              </div>
            )}
            <button onClick={fetchData} className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center hover:bg-white/30 transition-all" title="Refresh">
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Penalty Alert */}
      {penalty?.gstr3b?.status === 'late' && (
        <div className="flex items-center gap-4 p-4 bg-red-50 border border-red-200 rounded-2xl">
          <div className="w-10 h-10 rounded-xl bg-red-500 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={18} className="text-white" />
          </div>
          <div>
            <p className="text-red-700 font-bold text-sm">⚠️ GSTR-3B is overdue by {penalty.gstr3b.daysLate} days!</p>
            <p className="text-red-600 text-xs">Penalty: ₹{penalty.gstr3b.penalty?.toLocaleString('en-IN')} + Interest: ₹{penalty.gstr3b.interest?.toLocaleString('en-IN')} = Total: ₹{penalty.gstr3b.total?.toLocaleString('en-IN')}</p>
          </div>
          <Link to="/penalty" className="ml-auto px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-all flex-shrink-0">
            View Details
          </Link>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KPICard title="Total Sales" value={formatINR(s?.totalSales)} subtitle={`${s?.salesInvoices || 0} invoices`}
          icon={TrendingUp} color="bg-blue-100 text-blue-600" trend={8} loading={loading} />
        <KPICard title="Total Purchases" value={formatINR(s?.totalPurchases)} subtitle={`${s?.purchaseInvoices || 0} invoices`}
          icon={TrendingDown} color="bg-purple-100 text-purple-600" loading={loading} />
        <KPICard title="Tax Liability" value={formatINR(s?.taxLiability)} subtitle="On outward supplies"
          icon={IndianRupee} color="bg-orange-100 text-orange-600" loading={loading} />
        <KPICard title="ITC Available" value={formatINR(s?.totalITC)} subtitle="Input Tax Credit"
          icon={Shield} color="bg-green-100 text-green-600" trend={3} loading={loading} />
        <KPICard title="Net Payable" value={formatINR(s?.netTaxPayable)} subtitle="After ITC adjustment"
          icon={Zap} color="bg-red-100 text-red-600" loading={loading} />
        <KPICard title="Total Invoices" value={s?.totalInvoices?.toString() || '0'} subtitle={`${s?.flaggedCount || 0} flagged`}
          icon={FileText} color="bg-indigo-100 text-indigo-600" loading={loading} />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Area Chart */}
        <div className="xl:col-span-2 bg-white rounded-2xl p-6 border border-slate-100 shadow-card">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-slate-800">Sales & Tax Trend</h3>
              <p className="text-xs text-slate-400">Last 6 months overview</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-blue-500"></div><span className="text-slate-500">Sales</span></div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-green-500"></div><span className="text-slate-500">Purchases</span></div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorPurch" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v, n) => [formatINR(v), n === 'sales' ? 'Sales' : 'Purchases']}
                contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }} />
              <Area type="monotone" dataKey="sales" stroke="#3b82f6" strokeWidth={2} fill="url(#colorSales)" />
              <Area type="monotone" dataKey="purchases" stroke="#10b981" strokeWidth={2} fill="url(#colorPurch)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* ITC Pie */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-card">
          <h3 className="font-bold text-slate-800 mb-1">Tax Breakdown</h3>
          <p className="text-xs text-slate-400 mb-4">CGST / SGST / IGST split</p>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={pieData.map(d => ({ ...d, value: d.liability || d.value || 1 }))}
                cx="50%" cy="50%" innerRadius={45} outerRadius={70}
                dataKey="value" paddingAngle={3}>
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v) => [formatINR(v), '']}
                contentStyle={{ borderRadius: 8, fontSize: 11, border: 'none', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2">
            {taxBreakdown.length > 0 ? taxBreakdown.map((t, i) => (
              <div key={t.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i] }}></div>
                  <span className="text-slate-600 font-medium">{t.name}</span>
                </div>
                <span className="font-bold text-slate-700">{formatINR(t.payable)}</span>
              </div>
            )) : (
              <p className="text-xs text-slate-400 text-center py-2">Upload invoices to see breakdown</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions + Filing Status */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <h3 className="font-bold text-slate-800 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <QuickAction to="/upload" icon={Upload} label="Upload Invoice" sublabel="OCR process an invoice" color="bg-blue-100 text-blue-600" />
            <QuickAction to="/chat" icon={MessageSquare} label="Ask AI Assistant" sublabel="GST queries in seconds" color="bg-purple-100 text-purple-600" />
            <QuickAction to="/penalty" icon={AlertTriangle} label="Check Penalties" sublabel="Avoid late filing fines" color="bg-red-100 text-red-600" />
            <QuickAction to="/vendors" icon={Users} label="Vendor Reminders" sublabel="Send SMS to vendors" color="bg-amber-100 text-amber-600" />
            <QuickAction to="/gstr" icon={FileText} label="GSTR Summary" sublabel="GSTR-1 & 3B overview" color="bg-green-100 text-green-600" />
            <QuickAction to="/reports" icon={BarChart3} label="Generate Report" sublabel="Download PDF report" color="bg-indigo-100 text-indigo-600" />
          </div>
        </div>

        {/* Filing Status Panel */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-card">
          <h3 className="font-bold text-slate-800 mb-4">Filing Status</h3>
          {penalty ? (
            <div className="space-y-4">
              {[penalty.gstr1, penalty.gstr3b].map((item) => (
                <div key={item.form} className="p-4 rounded-xl border border-slate-100 bg-slate-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-slate-700">{item.form}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item.status === 'on_time' ? 'badge-success' : 'badge-danger'
                    }`}>
                      {item.status === 'on_time' ? 'ON TIME' : 'OVERDUE'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">Due: {item.dueDateFormatted}</p>
                  {item.status === 'on_time' ? (
                    <p className="text-xs font-semibold text-green-600 mt-1">✅ {item.daysLeft} days left</p>
                  ) : (
                    <p className="text-xs font-semibold text-red-500 mt-1">⚠️ {item.daysLate} days overdue · ₹{item.penalty?.toLocaleString('en-IN')} penalty</p>
                  )}
                </div>
              ))}
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
                <p className="text-xs text-blue-600 font-medium">
                  Filing period: {penalty.period}
                </p>
                {penalty.unpaidTax > 0 && (
                  <p className="text-xs text-blue-600 mt-0.5">
                    Unpaid tax: ₹{penalty.unpaidTax.toLocaleString('en-IN')}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {['GSTR-1', 'GSTR-3B'].map(f => (
                <div key={f} className="h-16 shimmer rounded-xl"></div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { AlertTriangle, Clock, Calendar, Bell, IndianRupee, TrendingUp, Info, Send } from 'lucide-react';

const PenaltyMeter = ({ score }) => {
  const pct = Math.min(score, 100);
  const color = score === 0 ? '#10b981' : score < 30 ? '#f59e0b' : '#ef4444';
  return (
    <div className="relative w-40 h-40">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
        <circle cx="50" cy="50" r="40" fill="none" stroke="#f1f5f9" strokeWidth="8" />
        <circle cx="50" cy="50" r="40" fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={`${pct * 2.51} 251`} strokeLinecap="round" className="transition-all duration-1000" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-black" style={{ color }}>
          {score === 0 ? '✓' : `₹${(score * 100).toLocaleString('en-IN')}`}
        </span>
        <span className="text-xs text-slate-500 mt-1">{score === 0 ? 'No Penalty' : 'Fine'}</span>
      </div>
    </div>
  );
};

const PenaltyPredictor = () => {
  const { user } = useAuth();
  const [penalty, setPenalty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [calendar, setCalendar] = useState([]);
  const [manualCalc, setManualCalc] = useState({ dueDate: '', unpaidTax: '', returnType: 'GSTR-3B' });
  const [manualResult, setManualResult] = useState(null);
  const [sendingAlert, setSendingAlert] = useState(false);
  const [alertSent, setAlertSent] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      if (!user?.id) return;
      try {
        const [pd, cal] = await Promise.all([
          api.get(`/penalty/predict/${user.id}`),
          api.get('/penalty/calendar')
        ]);
        setPenalty(pd.data);
        setCalendar(cal.data);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();
  }, [user?.id]);

  const calculateManual = async () => {
    if (!manualCalc.dueDate) return;
    try {
      const { data } = await api.post('/penalty/calculate', manualCalc);
      setManualResult(data);
    } catch (e) { console.error(e); }
  };

  const sendReminder = async () => {
    if (!user?.id) return;
    setSendingAlert(true);
    try {
      await api.post(`/vendors/filing-reminder/${user.id}`, {
        returnType: 'GSTR-3B',
        dueDate: penalty?.gstr3b?.dueDateFormatted
      });
      setAlertSent(true);
    } catch (e) { console.error(e); }
    finally { setSendingAlert(false); }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map(i => <div key={i} className="h-48 shimmer rounded-3xl"></div>)}
        </div>
      </div>
    );
  }

  const gstr1 = penalty?.gstr1;
  const gstr3b = penalty?.gstr3b;

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-800">Penalty Predictor</h2>
          <p className="text-sm text-slate-400">
            {penalty?.period} · Unpaid Tax: 
            <span className="font-bold text-slate-700 ml-1">₹{penalty?.unpaidTax?.toLocaleString('en-IN') || 0}</span>
          </p>
        </div>
        <button
          onClick={sendReminder}
          disabled={sendingAlert || alertSent}
          className={`btn-primary text-sm ${alertSent ? 'opacity-70 cursor-default' : ''}`}
        >
          {alertSent ? '✅ Alert Sent' : sendingAlert ? 'Sending...' : <><Bell size={15} /> Send SMS Alert</>}
        </button>
      </div>

      {/* Penalty Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[gstr1, gstr3b].map((item) => (
          item && (
            <div key={item.form} className={`bg-white rounded-3xl p-6 border shadow-card
              ${item.status === 'late' ? 'border-red-200 bg-red-50/30' : 'border-green-200 bg-green-50/30'}`}>
              <div className="flex items-start justify-between mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle size={18} className={item.status === 'late' ? 'text-red-500' : 'text-green-500'} />
                    <h3 className="font-bold text-lg text-slate-800">{item.form}</h3>
                  </div>
                  <span className={`badge-${item.status === 'late' ? 'danger' : 'success'}`}>
                    {item.status === 'on_time' ? '✅ ON TIME' : `⚠️ OVERDUE`}
                  </span>
                </div>
                <PenaltyMeter score={item.status === 'on_time' ? 0 : Math.round((item.penalty || 0) / 100)} />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-slate-500 text-sm">
                    <Calendar size={14} />
                    <span>Due Date</span>
                  </div>
                  <span className="font-semibold text-slate-700 text-sm">{item.dueDateFormatted}</span>
                </div>

                {item.status === 'on_time' ? (
                  <div className="flex items-center justify-between py-2">
                    <div className="flex items-center gap-2 text-slate-500 text-sm">
                      <Clock size={14} />
                      <span>Days Remaining</span>
                    </div>
                    <span className="font-bold text-green-600">{item.daysLeft} days</span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500 text-sm">Days Overdue</span>
                      <span className="font-bold text-red-600">{item.daysLate} days</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500 text-sm">Late Penalty (₹50/day)</span>
                      <span className="font-bold text-red-600">₹{item.penalty?.toLocaleString('en-IN')}</span>
                    </div>
                    {item.interest > 0 && (
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500 text-sm">Interest (18% p.a.)</span>
                        <span className="font-bold text-orange-600">₹{item.interest?.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between py-2 bg-red-50 rounded-xl px-3">
                      <span className="font-bold text-slate-700 text-sm">Total Due</span>
                      <span className="font-black text-red-600 text-lg">₹{item.total?.toLocaleString('en-IN')}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )
        ))}
      </div>

      {/* Manual Calculator */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-card">
        <div className="flex items-center gap-2 mb-5">
          <IndianRupee size={18} className="text-blue-600" />
          <h3 className="font-bold text-slate-800">Manual Penalty Calculator</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="label">Return Type</label>
            <select value={manualCalc.returnType}
              onChange={e => setManualCalc(m => ({ ...m, returnType: e.target.value }))}
              className="input-primary">
              <option>GSTR-1</option>
              <option>GSTR-3B</option>
              <option>GSTR-9</option>
            </select>
          </div>
          <div>
            <label className="label">Due Date</label>
            <input type="date" value={manualCalc.dueDate}
              onChange={e => setManualCalc(m => ({ ...m, dueDate: e.target.value }))}
              className="input-primary" />
          </div>
          <div>
            <label className="label">Unpaid Tax (₹)</label>
            <input type="number" placeholder="0" value={manualCalc.unpaidTax}
              onChange={e => setManualCalc(m => ({ ...m, unpaidTax: e.target.value }))}
              className="input-primary" />
          </div>
        </div>
        <button onClick={calculateManual} className="btn-primary">
          <TrendingUp size={16} /> Calculate Penalty
        </button>

        {manualResult && (
          <div className={`mt-4 p-4 rounded-2xl border ${manualResult.status === 'on_time' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            {manualResult.status === 'on_time' ? (
              <p className="text-green-700 font-semibold">✅ On time! {manualResult.daysLeft} days remaining for {manualResult.returnType}</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-xs text-slate-500">Days Late</p>
                  <p className="text-2xl font-black text-red-600">{manualResult.daysLate}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-slate-500">Penalty</p>
                  <p className="text-2xl font-black text-red-600">₹{manualResult.penalty?.toLocaleString('en-IN')}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-slate-500">Interest</p>
                  <p className="text-2xl font-black text-orange-600">₹{manualResult.interest?.toLocaleString('en-IN')}</p>
                </div>
                <div className="text-center bg-red-100 rounded-xl p-2">
                  <p className="text-xs text-slate-500">Total Fine</p>
                  <p className="text-2xl font-black text-red-700">₹{manualResult.total?.toLocaleString('en-IN')}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* GST Calendar */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-card">
        <div className="flex items-center gap-2 mb-5">
          <Calendar size={18} className="text-blue-600" />
          <h3 className="font-bold text-slate-800">GST Compliance Calendar {new Date().getFullYear()}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left py-2 px-4 text-xs font-bold text-slate-400 uppercase">Month</th>
                <th className="text-center py-2 px-4 text-xs font-bold text-slate-400 uppercase">GSTR-1 Due</th>
                <th className="text-center py-2 px-4 text-xs font-bold text-slate-400 uppercase">GSTR-3B Due</th>
                <th className="text-center py-2 px-4 text-xs font-bold text-slate-400 uppercase">Status</th>
              </tr>
            </thead>
            <tbody>
              {calendar.map((c, i) => (
                <tr key={i} className={`border-b border-slate-50 ${c.isPast ? 'opacity-50' : ''}`}>
                  <td className="py-3 px-4 font-semibold text-slate-700">{c.month}</td>
                  <td className="py-3 px-4 text-center text-slate-600 font-mono text-xs">{c.gstr1Due}</td>
                  <td className="py-3 px-4 text-center text-slate-600 font-mono text-xs">{c.gstr3bDue}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={c.isPast ? 'badge-info' : 'badge-success'}>
                      {c.isPast ? 'Past' : 'Upcoming'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 p-3 rounded-xl bg-blue-50 border border-blue-100 flex items-start gap-2">
          <Info size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-blue-600">
            Late fee: <strong>₹50/day</strong> (max ₹5,000 per return) for GSTR-1 and GSTR-3B. Interest: <strong>18% p.a.</strong> on unpaid tax from due date.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PenaltyPredictor;

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { Users, Plus, Send, Trash2, Edit3, Phone, Building2, AlertCircle, CheckCircle, MessageSquare } from 'lucide-react';

const INDIAN_STATES = ['Karnataka', 'Maharashtra', 'Tamil Nadu', 'Gujarat', 'Andhra Pradesh', 'Telangana', 'Kerala', 'Rajasthan', 'Uttar Pradesh', 'West Bengal'];

const VendorForm = ({ onSave, onCancel, initial }) => {
  const { user } = useAuth();
  const [form, setForm] = useState(initial || { name: '', businessName: '', gstin: '', mobileNumber: '', email: '', pendingInvoices: 0, state: '' });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({ ...form, userId: user?.id });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Contact Name *</label>
          <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            className="input-primary" placeholder="Vendor contact name" required />
        </div>
        <div>
          <label className="label">Business Name</label>
          <input type="text" value={form.businessName} onChange={e => setForm(f => ({ ...f, businessName: e.target.value }))}
            className="input-primary" placeholder="Company/firm name" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Mobile Number *</label>
          <input type="tel" value={form.mobileNumber} onChange={e => setForm(f => ({ ...f, mobileNumber: e.target.value }))}
            className="input-primary" placeholder="+91XXXXXXXXXX" required />
        </div>
        <div>
          <label className="label">GSTIN</label>
          <input type="text" value={form.gstin} onChange={e => setForm(f => ({ ...f, gstin: e.target.value.toUpperCase() }))}
            className="input-primary font-mono uppercase" placeholder="15-digit GSTIN" maxLength={15} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">State</label>
          <select value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} className="input-primary">
            <option value="">Select state</option>
            {INDIAN_STATES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Pending Invoices</label>
          <input type="number" min={0} value={form.pendingInvoices} onChange={e => setForm(f => ({ ...f, pendingInvoices: parseInt(e.target.value) || 0 }))}
            className="input-primary" placeholder="0" />
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Save Vendor'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );
};

const Vendors = () => {
  const { user } = useAuth();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editVendor, setEditVendor] = useState(null);
  const [remindingId, setRemindingId] = useState(null);
  const [reminderSent, setReminderSent] = useState({});
  const [bulkSending, setBulkSending] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);

  const fetchVendors = async () => {
    if (!user?.id) return;
    try {
      const { data } = await api.get(`/vendors/user/${user.id}`);
      setVendors(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchVendors(); }, [user?.id]);

  const saveVendor = async (form) => {
    if (editVendor) {
      await api.put(`/vendors/${editVendor._id}`, form);
    } else {
      await api.post('/vendors/add', form);
    }
    setShowForm(false);
    setEditVendor(null);
    fetchVendors();
  };

  const deleteVendor = async (id) => {
    if (!window.confirm('Delete this vendor?')) return;
    await api.delete(`/vendors/${id}`);
    fetchVendors();
  };

  const sendReminder = async (vendorId) => {
    setRemindingId(vendorId);
    try {
      await api.post(`/vendors/remind/${vendorId}`);
      setReminderSent(r => ({ ...r, [vendorId]: true }));
    } catch (e) {
      alert('SMS failed: ' + (e.response?.data?.message || e.message));
    } finally {
      setRemindingId(null);
    }
  };

  const sendBulkReminders = async () => {
    if (!user?.id) return;
    setBulkSending(true);
    try {
      const { data } = await api.post(`/vendors/remind-all/${user.id}`);
      setBulkResult(data);
    } catch (e) { console.error(e); }
    finally { setBulkSending(false); }
  };

  const pendingVendors = vendors.filter(v => v.pendingInvoices > 0);

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-800">Vendor Reminders</h2>
          <p className="text-sm text-slate-400">{vendors.length} vendors · {pendingVendors.length} with pending invoices</p>
        </div>
        <div className="flex gap-3">
          {pendingVendors.length > 0 && (
            <button onClick={sendBulkReminders} disabled={bulkSending} className="btn-secondary text-sm">
              {bulkSending ? 'Sending...' : <><Send size={14} /> Remind All ({pendingVendors.length})</>}
            </button>
          )}
          <button onClick={() => { setShowForm(true); setEditVendor(null); }} className="btn-primary text-sm">
            <Plus size={16} /> Add Vendor
          </button>
        </div>
      </div>

      {/* Bulk result */}
      {bulkResult && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
          <p className="text-green-700 font-semibold text-sm">{bulkResult.message}</p>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl p-8 w-full max-w-lg shadow-2xl">
            <h3 className="font-bold text-slate-800 text-lg mb-6">
              {editVendor ? 'Edit Vendor' : 'Add New Vendor'}
            </h3>
            <VendorForm onSave={saveVendor} onCancel={() => { setShowForm(false); setEditVendor(null); }} initial={editVendor} />
          </div>
        </div>
      )}

      {/* Vendor stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Vendors', value: vendors.length, color: 'bg-blue-100 text-blue-600' },
          { label: 'Pending Action', value: pendingVendors.length, color: 'bg-amber-100 text-amber-600' },
          { label: 'Active', value: vendors.filter(v => v.status === 'Active').length, color: 'bg-green-100 text-green-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-card text-center">
            <div className={`text-2xl font-black mb-1 ${s.color.split(' ')[1]}`}>{s.value}</div>
            <p className="text-xs text-slate-400 font-medium">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Vendor list */}
      {loading ? (
        <div className="space-y-3">
          {[0,1,2].map(i => <div key={i} className="h-24 shimmer rounded-2xl"></div>)}
        </div>
      ) : vendors.length === 0 ? (
        <div className="text-center py-16">
          <Users size={48} className="text-slate-200 mx-auto mb-4" />
          <h3 className="text-slate-400 font-semibold mb-2">No vendors added yet</h3>
          <p className="text-slate-300 text-sm mb-4">Add vendors to track and send payment reminders</p>
          <button onClick={() => setShowForm(true)} className="btn-primary text-sm">
            <Plus size={16} /> Add First Vendor
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {vendors.map((v) => (
            <div key={v._id} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-card hover:shadow-card-hover transition-all">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200 flex items-center justify-center">
                    <Building2 size={20} className="text-blue-600" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-700">{v.name}</h3>
                      <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${v.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                        {v.status}
                      </span>
                    </div>
                    {v.businessName && <p className="text-xs text-slate-400">{v.businessName}</p>}
                    <div className="flex items-center gap-3 mt-1">
                      <div className="flex items-center gap-1 text-slate-400">
                        <Phone size={11} />
                        <span className="text-xs font-mono">{v.mobileNumber}</span>
                      </div>
                      {v.gstin && (
                        <span className="text-xs font-mono text-slate-300">{v.gstin}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 flex-shrink-0">
                  {v.pendingInvoices > 0 && (
                    <div className="text-center">
                      <div className="text-lg font-black text-amber-600">{v.pendingInvoices}</div>
                      <div className="text-[9px] text-slate-400 font-medium">Pending</div>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button
                      onClick={() => sendReminder(v._id)}
                      disabled={remindingId === v._id || reminderSent[v._id]}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all
                        ${reminderSent[v._id] ? 'bg-green-100 text-green-700 cursor-default' :
                          'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}
                      title="Send SMS Reminder"
                    >
                      {remindingId === v._id ? (
                        <div className="w-3 h-3 border border-blue-600 border-t-transparent rounded-full animate-spin" />
                      ) : reminderSent[v._id] ? (
                        <CheckCircle size={12} />
                      ) : (
                        <MessageSquare size={12} />
                      )}
                      {reminderSent[v._id] ? 'Sent' : 'Remind'}
                    </button>
                    <button onClick={() => { setEditVendor(v); setShowForm(true); }}
                      className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200 transition-all">
                      <Edit3 size={14} />
                    </button>
                    <button onClick={() => deleteVendor(v._id)}
                      className="p-2 rounded-xl bg-red-100 text-red-500 hover:bg-red-200 transition-all">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
              {v.lastReminderSent && (
                <p className="text-[10px] text-slate-300 mt-2">
                  Last reminded: {new Date(v.lastReminderSent).toLocaleDateString('en-IN')} · {v.reminderCount} total reminders
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Vendors;

import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import {
  Upload, FileImage, X, CheckCircle, XCircle, AlertTriangle, Save,
  RotateCcw, Eye, Zap, FileText, Info
} from 'lucide-react';

const QualityBadge = ({ score }) => {
  const color = score >= 80 ? 'text-green-600 bg-green-100' : score >= 60 ? 'text-amber-600 bg-amber-100' : 'text-red-600 bg-red-100';
  const label = score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : 'Poor';
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${color}`}>
      {score}% · {label}
    </span>
  );
};

const FieldInput = ({ label, value, onChange, type = 'text', mono, prefix }) => (
  <div>
    <label className="label">{label}</label>
    <div className="relative">
      {prefix && <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">{prefix}</span>}
      <input
        type={type}
        value={value || ''}
        onChange={e => onChange(e.target.value)}
        className={`input-primary ${mono ? 'font-mono uppercase' : ''} ${prefix ? 'pl-8' : ''}`}
      />
    </div>
  </div>
);

const UploadInvoice = () => {
  const { user } = useAuth();
  const fileRef = useRef();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [extracted, setExtracted] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');

  const handleFile = (f) => {
    if (!f) return;
    const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (!allowed.includes(f.type)) {
      setError('Only JPG, PNG, or PDF files allowed');
      return;
    }
    setFile(f);
    setError('');
    setSaved(false);
    setExtracted(null);
    if (f.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target.result);
      reader.readAsDataURL(f);
    } else {
      setPreview(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const processOCR = async () => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('invoice', file);
      const { data } = await api.post('/invoices/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000
      });
      setExtracted({ ...data.extractedData, type: 'Sales' });
    } catch (err) {
      setError(err.response?.data?.message || 'OCR processing failed. Try with a clearer image.');
    } finally {
      setUploading(false);
    }
  };

  const saveInvoice = async () => {
    if (!extracted || !user?.id) return;
    setSaving(true);
    try {
      await api.post('/invoices/save', {
        userId: user.id,
        ...extracted,
        cgst: extracted.cgst || 0,
        sgst: extracted.sgst || 0,
        igst: extracted.igst || 0,
        totalTax: (extracted.cgst || 0) + (extracted.sgst || 0) + (extracted.igst || 0),
      });
      setSaved(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save invoice');
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setFile(null); setPreview(null); setExtracted(null);
    setSaved(false); setError(''); setUploading(false);
  };

  const update = (key, val) => setExtracted(e => ({ ...e, [key]: val }));

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-800">Upload Invoice</h2>
          <p className="text-sm text-slate-400">AI-powered OCR extracts GST data from printed or handwritten invoices</p>
        </div>
        {extracted && (
          <button onClick={reset} className="btn-secondary text-sm">
            <RotateCcw size={15} /> New Upload
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
          <XCircle size={18} className="text-red-500 flex-shrink-0" />
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Upload area */}
        <div className="space-y-4">
          {/* Drop zone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onClick={() => fileRef.current?.click()}
            className={`relative border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all duration-200
              ${dragOver ? 'border-blue-500 bg-blue-50' : file ? 'border-green-400 bg-green-50' : 'border-slate-200 hover:border-blue-400 hover:bg-blue-50/50'}`}
          >
            <input ref={fileRef} type="file" className="hidden" accept="image/*,.pdf" onChange={e => handleFile(e.target.files[0])} />
            
            {!file ? (
              <>
                <div className="w-16 h-16 rounded-2xl bg-blue-100 flex items-center justify-center mx-auto mb-4">
                  <Upload size={28} className="text-blue-500" />
                </div>
                <p className="text-slate-700 font-semibold mb-1">Drop invoice here or click to upload</p>
                <p className="text-slate-400 text-sm">Supports JPG, PNG, PDF — Max 10MB</p>
                <p className="text-xs text-slate-300 mt-2">Works with printed & handwritten invoices</p>
              </>
            ) : (
              <>
                <CheckCircle size={32} className="text-green-500 mx-auto mb-3" />
                <p className="text-green-700 font-semibold">{file.name}</p>
                <p className="text-slate-400 text-sm">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </>
            )}
          </div>

          {/* Image preview */}
          {preview && (
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
              <img src={preview} alt="Invoice preview" className="w-full max-h-64 object-contain bg-slate-50" />
              <div className="absolute top-2 right-2">
                <span className="px-2 py-1 rounded-lg bg-black/70 text-white text-[10px] font-medium">Preview</span>
              </div>
            </div>
          )}

          {/* Process button */}
          {file && !extracted && (
            <button
              id="process-ocr-btn"
              onClick={processOCR}
              disabled={uploading}
              className="btn-primary w-full py-4 text-base"
            >
              {uploading ? (
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>AI Processing... (30-60 seconds)</span>
                </div>
              ) : (
                <><Zap size={20} /> Process with AI OCR</>
              )}
            </button>
          )}

          {/* How it works */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-2 mb-3">
              <Info size={14} className="text-blue-500" />
              <p className="text-xs font-bold text-slate-600">How OCR works</p>
            </div>
            <div className="space-y-2">
              {[
                ['1', 'Upload invoice image or PDF'],
                ['2', 'AI scans and extracts text'],
                ['3', 'Fields auto-populated for review'],
                ['4', 'Edit and save to your account'],
              ].map(([n, t]) => (
                <div key={n} className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">{n}</div>
                  <span className="text-xs text-slate-600">{t}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Extracted Data Form */}
        <div>
          {!extracted ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
              <FileText size={40} className="text-slate-300 mb-4" />
              <p className="text-slate-400 font-medium">Extracted data will appear here</p>
              <p className="text-slate-300 text-sm mt-1">Upload and process an invoice to get started</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Quality score */}
              <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-card">
                <div>
                  <p className="text-sm font-bold text-slate-700">OCR Quality Score</p>
                  <p className="text-xs text-slate-400">{extracted.qualityCheck?.warnings?.length || 0} warnings detected</p>
                </div>
                <QualityBadge score={extracted.qualityCheck?.score || 100} />
              </div>

              {/* Warnings */}
              {extracted.qualityCheck?.warnings?.length > 0 && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle size={14} className="text-amber-600" />
                    <p className="text-xs font-bold text-amber-700">Warnings — Please Review</p>
                  </div>
                  <ul className="space-y-1">
                    {extracted.qualityCheck.warnings.map((w, i) => (
                      <li key={i} className="text-xs text-amber-700 flex items-start gap-1.5">
                        <span className="mt-0.5">•</span>{w}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Extracted fields */}
              <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-card space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Zap size={15} className="text-blue-500" />
                  <h3 className="font-bold text-slate-700 text-sm">Extracted Invoice Data</h3>
                  <span className="text-[10px] text-slate-400 font-medium bg-slate-100 px-2 py-0.5 rounded-full ml-auto">Editable</span>
                </div>

                <FieldInput label="Invoice Number" value={extracted.invoiceNumber} onChange={v => update('invoiceNumber', v)} />
                
                <div className="grid grid-cols-2 gap-3">
                  <FieldInput label="Date" value={extracted.date ? new Date(extracted.date).toISOString().split('T')[0] : ''} type="date" onChange={v => update('date', v)} />
                  <div>
                    <label className="label">Type</label>
                    <select value={extracted.type || 'Sales'} onChange={e => update('type', e.target.value)} className="input-primary">
                      <option>Sales</option>
                      <option>Purchase</option>
                    </select>
                  </div>
                </div>

                <FieldInput label="Vendor GSTIN" value={extracted.vendorGSTIN} onChange={v => update('vendorGSTIN', v.toUpperCase())} mono />
                <FieldInput label="Vendor Name" value={extracted.vendorName} onChange={v => update('vendorName', v)} />
                
                <div className="grid grid-cols-2 gap-3">
                  <FieldInput label="Taxable Amount" value={extracted.taxableAmount} onChange={v => update('taxableAmount', parseFloat(v) || 0)} type="number" prefix="₹" />
                  <FieldInput label="Total Amount" value={extracted.totalAmount} onChange={v => update('totalAmount', parseFloat(v) || 0)} type="number" prefix="₹" />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <FieldInput label="CGST (₹)" value={extracted.cgst} onChange={v => update('cgst', parseFloat(v) || 0)} type="number" />
                  <FieldInput label="SGST (₹)" value={extracted.sgst} onChange={v => update('sgst', parseFloat(v) || 0)} type="number" />
                  <FieldInput label="IGST (₹)" value={extracted.igst} onChange={v => update('igst', parseFloat(v) || 0)} type="number" />
                </div>
              </div>

              {/* Save button */}
              {!saved ? (
                <button
                  id="save-invoice-btn"
                  onClick={saveInvoice}
                  disabled={saving}
                  className="btn-primary w-full py-3.5"
                >
                  {saving ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <><Save size={18} /> Save Invoice</>
                  )}
                </button>
              ) : (
                <div className="flex items-center justify-center gap-2 p-4 bg-green-50 border border-green-200 rounded-xl">
                  <CheckCircle size={20} className="text-green-600" />
                  <p className="text-green-700 font-semibold text-sm">Invoice saved successfully!</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UploadInvoice;

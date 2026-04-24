import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { Shield, Eye, EyeOff, CheckCircle, XCircle, ArrowRight, ArrowLeft, User, Building2, Globe, Lock } from 'lucide-react';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman & Nicobar', 'Chandigarh', 'Delhi', 'Jammu & Kashmir', 'Lakshadweep',
  'Puducherry', 'Ladakh'
];

const validateGSTIN = (g) => /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/.test(g?.toUpperCase());

const STEPS = [
  { id: 1, title: 'Personal Details', icon: User },
  { id: 2, title: 'Business Info', icon: Building2 },
  { id: 3, title: 'Preferences', icon: Globe },
  { id: 4, title: 'Security', icon: Lock },
];

const Register = () => {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    fullName: '', mobileNumber: '', email: '',
    businessName: '', gstin: '', businessType: '', state: '',
    languagePreference: 'English',
    password: '', confirmPassword: ''
  });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [gstinValid, setGstinValid] = useState(null);
  const { login } = useAuth();
  const navigate = useNavigate();

  const update = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleGSTINChange = (v) => {
    const upper = v.toUpperCase();
    update('gstin', upper);
    if (upper.length === 15) setGstinValid(validateGSTIN(upper));
    else setGstinValid(null);
  };

  const validateStep = () => {
    setError('');
    if (step === 1) {
      if (!form.fullName.trim()) { setError('Full name is required'); return false; }
      if (!/^\d{10}$/.test(form.mobileNumber)) { setError('Enter valid 10-digit mobile number'); return false; }
    }
    if (step === 2) {
      if (!form.businessName.trim()) { setError('Business name is required'); return false; }
      if (!validateGSTIN(form.gstin)) { setError('Enter valid 15-digit GSTIN (e.g., 29ABCDE1234F1Z5)'); return false; }
      if (!form.businessType) { setError('Select business type'); return false; }
      if (!form.state) { setError('Select your state'); return false; }
    }
    if (step === 4) {
      if (form.password.length < 6) { setError('Password must be at least 6 characters'); return false; }
      if (form.password !== form.confirmPassword) { setError('Passwords do not match'); return false; }
    }
    return true;
  };

  const nextStep = () => { if (validateStep()) setStep(s => Math.min(s + 1, 4)); };
  const prevStep = () => { setError(''); setStep(s => Math.max(s - 1, 1)); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep()) return;
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', form);
      login(data.token, data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-blue-500/5 blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 rounded-full bg-indigo-500/5 blur-3xl"></div>

      <div className="w-full max-w-lg relative">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
              <Shield size={24} className="text-white" />
            </div>
            <div className="text-left">
              <div className="text-white font-bold text-xl">GST Saathi AI</div>
              <div className="text-blue-300 text-sm">Create your account</div>
            </div>
          </div>
          <p className="text-slate-400 text-sm">Join thousands of businesses managing GST effortlessly</p>
        </div>

        {/* Step Progress */}
        <div className="flex items-center justify-between mb-8 px-2">
          {STEPS.map((s, i) => (
            <React.Fragment key={s.id}>
              <div className="flex flex-col items-center gap-1">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all duration-300
                  ${step > s.id ? 'bg-green-500 border-green-500 text-white' : 
                    step === s.id ? 'bg-blue-600 border-blue-400 text-white shadow-glow' :
                    'bg-white/10 border-white/20 text-slate-500'}`}
                >
                  {step > s.id ? <CheckCircle size={16} /> : <s.icon size={14} />}
                </div>
                <span className={`text-[9px] font-semibold hidden sm:block ${step === s.id ? 'text-blue-300' : 'text-slate-500'}`}>
                  {s.title}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 transition-all duration-300 ${step > s.id ? 'bg-green-500' : 'bg-white/15'}`} />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Form Card */}
        <div className="glass rounded-3xl p-8 shadow-2xl border border-white/20">
          {error && (
            <div className="mb-5 flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
              <XCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={step === 4 ? handleSubmit : (e) => { e.preventDefault(); nextStep(); }}>
            {/* Step 1: Personal Details */}
            {step === 1 && (
              <div className="space-y-4 animate-fade-in">
                <h3 className="text-lg font-bold text-slate-800 mb-5">Personal Details</h3>
                <div>
                  <label className="label">Full Name *</label>
                  <input id="reg-name" type="text" placeholder="Your full name" value={form.fullName}
                    onChange={(e) => update('fullName', e.target.value)} className="input-primary" required />
                </div>
                <div>
                  <label className="label">Mobile Number *</label>
                  <div className="flex gap-2">
                    <div className="flex items-center px-3 py-3 bg-slate-100 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold">+91</div>
                    <input id="reg-mobile" type="tel" placeholder="10-digit mobile" value={form.mobileNumber}
                      onChange={(e) => update('mobileNumber', e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="input-primary flex-1" maxLength={10} required />
                  </div>
                </div>
                <div>
                  <label className="label">Email Address <span className="text-slate-400 font-normal">(optional)</span></label>
                  <input id="reg-email" type="email" placeholder="your@email.com" value={form.email}
                    onChange={(e) => update('email', e.target.value)} className="input-primary" />
                </div>
              </div>
            )}

            {/* Step 2: Business Details */}
            {step === 2 && (
              <div className="space-y-4 animate-fade-in">
                <h3 className="text-lg font-bold text-slate-800 mb-5">Business Information</h3>
                <div>
                  <label className="label">Business Name *</label>
                  <input id="reg-biz" type="text" placeholder="Registered business name" value={form.businessName}
                    onChange={(e) => update('businessName', e.target.value)} className="input-primary" required />
                </div>
                <div>
                  <label className="label">GSTIN *</label>
                  <div className="relative">
                    <input id="reg-gstin" type="text" placeholder="e.g., 29ABCDE1234F1Z5" value={form.gstin}
                      onChange={(e) => handleGSTINChange(e.target.value)} className="input-primary uppercase font-mono pr-10"
                      maxLength={15} required />
                    {gstinValid !== null && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        {gstinValid ? <CheckCircle size={16} className="text-green-500" /> : <XCircle size={16} className="text-red-500" />}
                      </div>
                    )}
                  </div>
                  {form.gstin.length === 15 && !gstinValid && (
                    <p className="text-xs text-red-500 mt-1">⚠️ Invalid GSTIN format. Format: 29ABCDE1234F1Z5</p>
                  )}
                  {gstinValid && <p className="text-xs text-green-600 mt-1">✅ Valid GSTIN format</p>}
                </div>
                <div>
                  <label className="label">Business Type *</label>
                  <select id="reg-type" value={form.businessType}
                    onChange={(e) => update('businessType', e.target.value)} className="input-primary" required>
                    <option value="">Select business type</option>
                    {['Retailer', 'Wholesaler', 'Service', 'Manufacturer'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">State *</label>
                  <select id="reg-state" value={form.state}
                    onChange={(e) => update('state', e.target.value)} className="input-primary" required>
                    <option value="">Select your state</option>
                    {INDIAN_STATES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            )}

            {/* Step 3: Language Preference */}
            {step === 3 && (
              <div className="animate-fade-in">
                <h3 className="text-lg font-bold text-slate-800 mb-5">Language Preference</h3>
                <p className="text-sm text-slate-500 mb-6">Choose your preferred language for the AI Assistant</p>
                <div className="grid grid-cols-2 gap-4">
                  {['English', 'Kannada'].map(lang => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => update('languagePreference', lang)}
                      className={`p-6 rounded-2xl border-2 transition-all flex flex-col items-center gap-3
                        ${form.languagePreference === lang 
                          ? 'border-blue-600 bg-blue-50' 
                          : 'border-slate-200 hover:border-slate-300'}`}
                    >
                      <span className="text-3xl">{lang === 'English' ? '🇬🇧' : '🇮🇳'}</span>
                      <div>
                        <p className={`font-bold text-sm ${form.languagePreference === lang ? 'text-blue-700' : 'text-slate-700'}`}>{lang}</p>
                        <p className="text-xs text-slate-400">{lang === 'Kannada' ? 'ಕನ್ನಡ' : 'English'}</p>
                      </div>
                      {form.languagePreference === lang && (
                        <CheckCircle size={20} className="text-blue-600" />
                      )}
                    </button>
                  ))}
                </div>
                <div className="mt-6 p-4 rounded-xl bg-amber-50 border border-amber-200">
                  <p className="text-xs text-amber-700">
                    <strong>Note:</strong> You can change your language preference anytime from settings. The AI chatbot will respond in your selected language.
                  </p>
                </div>
              </div>
            )}

            {/* Step 4: Password */}
            {step === 4 && (
              <div className="space-y-4 animate-fade-in">
                <h3 className="text-lg font-bold text-slate-800 mb-5">Create Password</h3>
                <div>
                  <label className="label">Password *</label>
                  <div className="relative">
                    <input id="reg-pass" type={showPass ? 'text' : 'password'} placeholder="Minimum 6 characters"
                      value={form.password} onChange={(e) => update('password', e.target.value)}
                      className="input-primary pr-11" minLength={6} required />
                    <button type="button" onClick={() => setShowPass(!showPass)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {form.password && (
                    <div className="flex gap-1 mt-2">
                      {[1,2,3,4].map(i => (
                        <div key={i} className={`h-1 flex-1 rounded-full ${
                          form.password.length >= i * 3 ? 
                            form.password.length >= 10 ? 'bg-green-500' : 
                            form.password.length >= 7 ? 'bg-amber-500' : 'bg-red-400'
                          : 'bg-slate-200'
                        }`} />
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="label">Confirm Password *</label>
                  <div className="relative">
                    <input id="reg-confirm" type={showPass ? 'text' : 'password'} placeholder="Repeat your password"
                      value={form.confirmPassword} onChange={(e) => update('confirmPassword', e.target.value)}
                      className="input-primary pr-11" required />
                    {form.confirmPassword && (
                      <div className="absolute right-4 top-1/2 -translate-y-1/2">
                        {form.password === form.confirmPassword 
                          ? <CheckCircle size={16} className="text-green-500" />
                          : <XCircle size={16} className="text-red-500" />
                        }
                      </div>
                    )}
                  </div>
                </div>

                {/* Summary */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <p className="text-xs font-bold text-slate-600 uppercase tracking-wide mb-2">Account Summary</p>
                  <p className="text-xs text-slate-600"><span className="font-semibold">Name:</span> {form.fullName}</p>
                  <p className="text-xs text-slate-600"><span className="font-semibold">Business:</span> {form.businessName}</p>
                  <p className="text-xs text-slate-600"><span className="font-semibold">GSTIN:</span> <span className="font-mono">{form.gstin}</span></p>
                  <p className="text-xs text-slate-600"><span className="font-semibold">State:</span> {form.state}</p>
                </div>
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-3 mt-7">
              {step > 1 && (
                <button type="button" onClick={prevStep} className="btn-secondary flex-1">
                  <ArrowLeft size={16} />Back
                </button>
              )}
              <button
                id={step === 4 ? 'reg-submit' : `reg-next-${step}`}
                type="submit"
                disabled={loading}
                className="btn-primary flex-1"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : step === 4 ? (
                  <>Create Account <ArrowRight size={16} /></>
                ) : (
                  <>Continue <ArrowRight size={16} /></>
                )}
              </button>
            </div>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 font-semibold hover:text-blue-700">Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;

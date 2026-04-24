import React, { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bell, Search, Globe, ChevronDown, Settings, LogOut, User } from 'lucide-react';

const PAGE_TITLES = {
  '/dashboard': { title: 'Dashboard', sub: 'Business overview & GST insights' },
  '/': { title: 'Dashboard', sub: 'Business overview & GST insights' },
  '/upload': { title: 'Upload Invoice', sub: 'OCR-powered invoice processing' },
  '/chat': { title: 'AI Assistant', sub: 'Ask anything about GST' },
  '/reports': { title: 'Reports', sub: 'Downloadable PDF reports' },
  '/penalty': { title: 'Penalty Predictor', sub: 'Avoid late filing fines' },
  '/vendors': { title: 'Vendor Reminders', sub: 'SMS alerts for pending invoices' },
  '/gstr': { title: 'GSTR Summary', sub: 'GSTR-1 and GSTR-3B filing overview' },
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [lang, setLang] = useState(user?.languagePreference || 'English');

  const page = PAGE_TITLES[location.pathname] || { title: 'GST Saathi', sub: '' };

  const today = new Date().toLocaleDateString('en-IN', { 
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' 
  });

  return (
    <header className="h-16 bg-white border-b border-slate-100 flex items-center justify-between px-6 flex-shrink-0 shadow-sm">
      {/* Left: Page title */}
      <div>
        <h1 className="text-base font-bold text-slate-800 leading-tight">{page.title}</h1>
        <p className="text-xs text-slate-400 leading-tight">{page.sub}</p>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-3">
        {/* Date */}
        <span className="hidden lg:block text-xs text-slate-400">{today}</span>

        {/* Language Toggle */}
        <button
          onClick={() => setLang(lang === 'English' ? 'Kannada' : 'English')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-all"
          title="Toggle language"
        >
          <Globe size={13} />
          <span>{lang === 'English' ? 'EN' : 'ಕನ್ನಡ'}</span>
        </button>

        {/* Notification Bell */}
        <button className="relative w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-all">
          <Bell size={16} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 border border-white"></span>
        </button>

        {/* User Menu */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold">
              {user?.fullName?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold text-slate-700 leading-tight">{user?.fullName}</p>
              <p className="text-[9px] text-slate-400 leading-tight">{user?.businessType}</p>
            </div>
            <ChevronDown size={13} className="text-slate-400" />
          </button>

          {showUserMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowUserMenu(false)} />
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-100 py-1 z-20 animate-slide-up">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-700">{user?.fullName}</p>
                  <p className="text-[10px] text-slate-400">{user?.mobileNumber}</p>
                </div>
                <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 transition-all">
                  <User size={14} />
                  Profile
                </button>
                <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 transition-all">
                  <Settings size={14} />
                  Settings
                </button>
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-all"
                >
                  <LogOut size={14} />
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;

import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Upload, MessageSquare, FileText, AlertTriangle,
  Users, BarChart3, ChevronLeft, ChevronRight, LogOut, Building2,
  Shield, Zap
} from 'lucide-react';

const NAV_ITEMS = [
  {
    group: 'Main',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', sublabel: 'Overview & KPIs' },
      { to: '/upload', icon: Upload, label: 'Upload Invoice', sublabel: 'OCR Processing' },
      { to: '/gstr', icon: FileText, label: 'GSTR Summary', sublabel: 'GSTR-1 & GSTR-3B' },
    ]
  },
  {
    group: 'AI Tools',
    items: [
      { to: '/chat', icon: MessageSquare, label: 'AI Assistant', sublabel: 'GST Chatbot' },
      { to: '/penalty', icon: AlertTriangle, label: 'Penalty Predictor', sublabel: 'Avoid Late Fines' },
      { to: '/vendors', icon: Users, label: 'Vendor Reminders', sublabel: 'SMS Alerts' },
    ]
  },
  {
    group: 'Reports',
    items: [
      { to: '/reports', icon: BarChart3, label: 'Reports & PDF', sublabel: 'Export & Analysis' },
    ]
  }
];

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <aside className={`${collapsed ? 'w-20' : 'w-64'} flex-shrink-0 h-screen bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 flex flex-col transition-all duration-300 ease-in-out relative z-10 shadow-2xl`}>
      
      {/* Logo */}
      <div className={`flex items-center ${collapsed ? 'justify-center p-4' : 'justify-between px-6 py-5'} border-b border-white/10`}>
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
              <Shield size={18} className="text-white" />
            </div>
            <div>
              <div className="text-white font-bold text-sm leading-tight">GST Saathi</div>
              <div className="text-blue-300 text-[10px] font-medium">AI Platform</div>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
            <Shield size={18} className="text-white" />
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`${collapsed ? 'absolute -right-3 top-6' : ''} w-6 h-6 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-600 transition-all`}
        >
          {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </button>
      </div>

      {/* User Info */}
      {!collapsed && (
        <div className="mx-4 mt-4 mb-2 p-3 rounded-xl bg-white/5 border border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
              {user?.fullName?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-semibold truncate">{user?.fullName || 'User'}</p>
              <p className="text-slate-400 text-[10px] truncate">{user?.businessName || 'Business'}</p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <Building2 size={10} className="text-slate-400" />
            <span className="text-slate-400 text-[9px] font-mono truncate">{user?.gstin || 'GSTIN not set'}</span>
          </div>
        </div>
      )}

      {/* Nav Items */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {NAV_ITEMS.map((group) => (
          <div key={group.group}>
            {!collapsed && (
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest px-2 py-2 mt-2">
                {group.group}
              </p>
            )}
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center ${collapsed ? 'justify-center' : 'gap-3'} px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative
                  ${isActive 
                    ? 'bg-gradient-to-r from-blue-600/30 to-indigo-600/20 text-white border border-blue-500/30' 
                    : 'text-slate-400 hover:text-white hover:bg-white/8'
                  }`
                }
                title={collapsed ? item.label : undefined}
              >
                {({ isActive }) => (
                  <>
                    <item.icon size={18} className={isActive ? 'text-blue-400' : 'group-hover:text-slate-300'} />
                    {!collapsed && (
                      <div>
                        <div className="text-xs font-semibold leading-tight">{item.label}</div>
                        <div className="text-[9px] text-slate-500 leading-tight">{item.sublabel}</div>
                      </div>
                    )}
                    {isActive && !collapsed && (
                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400"></div>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Bottom - Pro Badge + Logout */}
      <div className="p-3 border-t border-white/10 space-y-2">
        {!collapsed && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/20">
            <Zap size={14} className="text-amber-400" />
            <div>
              <p className="text-amber-300 text-[10px] font-bold">FREE PLAN</p>
              <p className="text-slate-400 text-[9px]">Upgrade for unlimited access</p>
            </div>
          </div>
        )}
        <button
          onClick={logout}
          className={`w-full flex items-center ${collapsed ? 'justify-center' : 'gap-3'} px-3 py-2.5 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all text-sm font-medium`}
        >
          <LogOut size={16} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;

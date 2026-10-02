import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../utils/auth';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = false, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    if (onClose) onClose();
    navigate('/');
  };

  const navItems = [
    {
      to: '/dashboard',
      label: 'E-Prescription',
      subLabel: 'Doctor Clinical Workspace',
      icon: 'edit_note',
    },
    {
      to: '/compounder',
      label: 'Compounder Desk',
      subLabel: 'Serial Queue & Vitals',
      icon: 'groups',
    },
    {
      to: '/booking',
      label: 'Patient Portal',
      subLabel: 'Online Serial & Rx Lookup',
      icon: 'calendar_month',
    },
    {
      to: '/waiting-tv',
      label: 'Waiting Room TV',
      subLabel: '16:9 Live Queue Display',
      icon: 'tv',
    },
    {
      to: '/calibrator',
      label: 'Pad Calibrator',
      subLabel: 'A4 & Pre-Printed Margins',
      icon: 'aspect_ratio',
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`no-print fixed left-0 top-0 h-full w-64 bg-white border-r border-[#E2E8F0] z-50 flex flex-col pt-4 pb-6 transition-transform duration-200 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
      >
        {/* Logo & Brand Header */}
        <div className="px-5 mb-5 flex items-center justify-between">
          <NavLink to="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary-dark via-primary to-purple-500 flex items-center justify-center text-white shadow-md shadow-primary/25">
              <span className="material-symbols-outlined text-[24px]">medical_services</span>
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-black text-primary-dark tracking-tight leading-tight">Doctor Serial Rx</span>
              <span className="text-[10px] text-on-surface-variant font-medium">
                Technical Partner:{' '}
                <a
                  href="https://mehediit.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary font-black hover:underline"
                >
                  Mehedi IT Solution
                </a>
              </span>
            </div>
          </NavLink>
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          )}
        </div>

        {/* User Role Quick Badge */}
        <div className="mx-4 mb-4 p-3 rounded-2xl bg-white border border-purple-100 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center text-primary-dark font-extrabold text-sm shrink-0">
            {user?.role === 'doctor' ? 'DR' : user?.role === 'compounder' ? 'AS' : user?.role === 'admin' ? 'AD' : 'TV'}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-on-surface truncate">{user?.full_name || 'Dr. A. Shariful'}</h4>
            <p className="text-[10px] text-on-surface-variant truncate capitalize">{user?.title || user?.role || 'Chamber Staff'}</p>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] font-bold text-emerald-700">Chamber Active</span>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 space-y-1.5 overflow-y-auto">
          <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-purple-900/60">
            Clinical Modules
          </div>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl transition-all ${isActive
                  ? 'bg-primary text-white font-bold shadow-sm shadow-primary/30'
                  : 'text-on-surface-variant hover:bg-purple-50 hover:text-primary-dark font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`material-symbols-outlined text-[22px] ${isActive ? 'text-white' : 'text-primary'
                      }`}
                  >
                    {item.icon}
                  </span>
                  <div className="flex flex-col text-left">
                    <span className="text-sm leading-snug">{item.label}</span>
                    <span
                      className={`text-[10px] leading-tight ${isActive ? 'text-purple-100' : 'text-on-surface-variant/70'
                        }`}
                    >
                      {item.subLabel}
                    </span>
                  </div>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom Support & Technical Partner Attribution */}
        <div className="mt-auto px-4 pt-3 border-t border-purple-100 space-y-2">
          <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 text-xs">
            <p className="font-extrabold text-primary-dark flex items-center justify-between">
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-primary">verified</span>
                <span>Technical Partner</span>
              </span>
              <a
                href="https://mehediit.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary font-black hover:underline"
              >
                Mehedi IT Solution
              </a>
            </p>
            <p className="text-[11px] text-on-surface-variant mt-1 leading-snug">
              Chamber ERP & Prescription Automation Support:
            </p>
            <a
              href="tel:01788326333"
              className="mt-1.5 block font-bold text-primary text-xs bg-white px-2.5 py-1.5 rounded-xl text-center border border-purple-200 hover:bg-primary hover:text-white transition-all shadow-xs"
            >
              📞 Hotline: 01788326333
            </a>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-colors duration-150 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px]">logout</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};

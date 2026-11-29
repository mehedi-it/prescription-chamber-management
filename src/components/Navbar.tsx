import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, UserRole } from '../utils/auth';
import { getDrugCount } from '../utils/medicineDb';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { useSyncStatus } from '../hooks/useSyncStatus';
import { exportFullBackupJson, restoreFullBackupJson } from '../lib/syncEngine';

interface NavbarProps {
  onToggleSidebar?: () => void;
  drugCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar, drugCount }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, switchRole, logout } = useAuth();
  const [selectedChamber, setSelectedChamber] = useState('Central Hospital Chamber (Room 304)');
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [activeDrugCount, setActiveDrugCount] = useState<number>(drugCount || 28540);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { canInstall, promptInstall } = usePwaInstall();
  const { status: syncStatus, pendingCount, syncNow } = useSyncStatus();

  useEffect(() => {
    getDrugCount().then((cnt) => {
      if (cnt > 0) setActiveDrugCount(cnt);
    });
  }, [drugCount]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setRoleDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRoleSwitch = async (role: UserRole) => {
    setRoleDropdownOpen(false);
    await switchRole(role);
    if (role === 'doctor' || role === 'admin') {
      navigate('/dashboard');
    } else if (role === 'compounder') {
      navigate('/compounder');
    } else if (role === 'tv') {
      navigate('/waiting-tv');
    }
  };

  const handleLogout = () => {
    setRoleDropdownOpen(false);
    logout();
    navigate('/');
  };

  const getRoleBadge = (role?: UserRole) => {
    switch (role) {
      case 'doctor':
        return { label: 'Doctor', color: 'bg-purple-100 text-primary-dark border-purple-200' };
      case 'compounder':
        return { label: 'Assistant', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
      case 'admin':
        return { label: 'Admin', color: 'bg-amber-100 text-amber-800 border-amber-200' };
      case 'tv':
        return { label: 'TV Mode', color: 'bg-blue-100 text-blue-800 border-blue-200' };
      default:
        return { label: 'Guest', color: 'bg-slate-100 text-slate-700 border-slate-200' };
    }
  };

  const badge = getRoleBadge(user?.role);

  return (
    <header className="no-print fixed top-0 left-0 right-0 lg:left-64 h-16 bg-white border-b border-[#E2E8F0] z-40 flex items-center justify-between px-3 sm:px-4 lg:px-6">
      {/* Left side: Hamburger (mobile), Status Pills, Chamber Switcher */}
      <div className="flex items-center gap-2 sm:gap-3">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-lg text-[#0F172A] hover:bg-slate-50 transition-colors duration-150 cursor-pointer"
            title="Toggle Menu"
            aria-label="Toggle Menu"
          >
            <span className="material-symbols-outlined text-[22px] text-[#7C3AED]">menu</span>
          </button>
        )}

        {/* Software Branding & BD Drug Synced Status Pill */}
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#F5F3FF] text-[#7C3AED] border border-[#EDE9FE] font-bold text-xs tracking-tight">
            Doctor Serial Rx
          </span>
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#475569] font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span className="material-symbols-outlined text-[16px] text-[#7C3AED]">database</span>
            <span>{activeDrugCount.toLocaleString()}+ BD Drugs</span>
          </div>
        </div>

        {/* Chamber Switcher */}
        <div className="relative hidden xl:block">
          <select
            value={selectedChamber}
            onChange={(e) => setSelectedChamber(e.target.value)}
            className="bg-purple-50/50 border border-purple-200 text-xs font-bold rounded-xl px-2.5 py-1.5 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
          >
            <option value="Central Hospital Chamber (Room 304)">Central Hospital Chamber (Room 304)</option>
            <option value="Popular Diagnostic Branch (Chamber 12)">Popular Diagnostic Branch (Chamber 12)</option>
            <option value="Dhanmondi Specialized Chamber">Dhanmondi Specialized Chamber</option>
          </select>
        </div>
      </div>

      {/* Right side: Install App, Sync Status, Technical Partner Attribution, Pad Margin Mode, Live TV, Role Switcher */}
      <div className="flex items-center gap-2 sm:gap-3">
        {canInstall && (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5F3FF] text-[#7C3AED] border border-[#EDE9FE] text-xs font-bold hover:bg-[#EDE9FE] transition-colors cursor-pointer"
            title="Install Doctor Serial Rx as an offline app"
          >
            <span className="material-symbols-outlined text-[16px]">download</span>
            <span className="hidden sm:inline">Install App</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => void syncNow()}
          title="Click to sync pending offline changes now"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
            syncStatus === 'offline'
              ? 'bg-amber-50 border-amber-300 text-amber-800'
              : syncStatus === 'syncing'
              ? 'bg-[#F5F3FF] border-[#EDE9FE] text-[#7C3AED]'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              syncStatus === 'offline'
                ? 'bg-amber-500'
                : syncStatus === 'syncing'
                ? 'bg-[#7C3AED] animate-pulse'
                : 'bg-emerald-500'
            }`}
          />
          <span className="hidden md:inline">
            {syncStatus === 'offline'
              ? `Offline Mode (${pendingCount} Pending)`
              : syncStatus === 'syncing'
              ? 'Syncing...'
              : `Online & Synced${pendingCount > 0 ? ` (${pendingCount})` : ''}`}
          </span>
        </button>

        <button
          type="button"
          onClick={async () => {
            const json = await exportFullBackupJson();
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `doctor-serial-rx-backup-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          title="Download Full JSON Backup"
          className="hidden xl:flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">cloud_download</span>
          <span>Backup</span>
        </button>
        <label
          title="Restore Full JSON Backup"
          className="hidden xl:flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">upload_file</span>
          <span>Restore</span>
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) {
                await restoreFullBackupJson(await f.text());
              }
              e.target.value = '';
            }}
          />
        </label>

        {/* Mehedi IT Solution Technical Partner Attribution */}
        <div className="hidden 2xl:flex flex-col text-right pr-2 border-r border-purple-200">
          <span className="text-[10px] text-on-surface-variant font-medium">Technical Partner:</span>
          <a
            href="https://mehediit.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-black text-primary hover:text-primary-hover hover:underline"
          >
            Mehedi IT Solution
          </a>
          <a href="tel:01788326333" className="text-[10px] text-on-surface-variant hover:text-primary font-bold">
            01788326333
          </a>
        </div>

        {/* Waiting Room TV Link */}
        <Link
          to="/waiting-tv"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-purple-50 text-primary-dark border border-purple-200 text-xs font-bold hover:bg-purple-100 transition-colors shadow-xs"
          title="Open Live 16:9 Chamber Queue TV Display"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">tv</span>
          <span className="hidden sm:inline">Waiting Room TV</span>
        </Link>

        {/* Pad Margin Mode shortcut */}
        <Link
          to="/calibrator"
          className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
            location.pathname === '/calibrator'
              ? 'bg-primary text-white shadow-sm shadow-primary/20'
              : 'bg-purple-100/60 text-primary-dark hover:bg-purple-100'
          }`}
          title="Calibrate A4 margins for pre-printed pads"
        >
          <span className="material-symbols-outlined text-[18px]">aspect_ratio</span>
          <span className="hidden sm:inline">Pad Mode</span>
        </Link>

        {/* Switch Demo Role Interactive Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
            className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-purple-200 hover:border-primary/50 bg-white hover:bg-purple-50/50 transition-all cursor-pointer shadow-xs"
            title="Switch Demo Role & Accounts"
          >
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-bold shadow-xs">
              <span className="material-symbols-outlined text-[18px]">
                {user?.role === 'doctor' ? 'stethoscope' : user?.role === 'compounder' ? 'badge' : user?.role === 'tv' ? 'tv' : 'account_circle'}
              </span>
            </div>
            <div className="hidden md:flex flex-col text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-on-surface leading-tight">
                  {user?.full_name?.split(' ')[0] || 'User'}
                </span>
                <span className={`text-[9px] font-black uppercase px-1.5 py-0.2 rounded border ${badge.color}`}>
                  {badge.label}
                </span>
              </div>
              <span className="text-[10px] text-primary font-bold">Switch Role ▾</span>
            </div>
          </button>

          {/* Dropdown Menu */}
          {roleDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-purple-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-4 py-2 border-b border-purple-100">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">Switch Demo Role</p>
                <p className="text-xs font-bold text-on-surface mt-0.5 truncate">{user?.full_name || 'Guest'}</p>
                <p className="text-[10px] text-on-surface-variant truncate">{user?.email || 'No email'}</p>
              </div>

              <div className="p-1.5 space-y-1">
                {/* Switch to Doctor */}
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('doctor')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold transition-all cursor-pointer ${
                    user?.role === 'doctor'
                      ? 'bg-purple-50 text-primary border border-purple-200'
                      : 'hover:bg-purple-50 text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px] text-primary">stethoscope</span>
                  <div className="flex-1">
                    <div>Doctor Portal</div>
                    <div className="text-[10px] font-normal text-on-surface-variant">Clinical Rx Desk</div>
                  </div>
                  {user?.role === 'doctor' && (
                    <span className="material-symbols-outlined text-[16px] text-primary">check</span>
                  )}
                </button>

                {/* Switch to Compounder */}
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('compounder')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold transition-all cursor-pointer ${
                    user?.role === 'compounder'
                      ? 'bg-purple-50 text-primary border border-purple-200'
                      : 'hover:bg-purple-50 text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px] text-emerald-600">badge</span>
                  <div className="flex-1">
                    <div>Compounder Desk</div>
                    <div className="text-[10px] font-normal text-on-surface-variant">Serial & Vitals Queue</div>
                  </div>
                  {user?.role === 'compounder' && (
                    <span className="material-symbols-outlined text-[16px] text-primary">check</span>
                  )}
                </button>

                {/* Switch to Super Admin */}
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('admin')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold transition-all cursor-pointer ${
                    user?.role === 'admin'
                      ? 'bg-purple-50 text-primary border border-purple-200'
                      : 'hover:bg-purple-50 text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px] text-amber-600">admin_panel_settings</span>
                  <div className="flex-1">
                    <div>Super Admin</div>
                    <div className="text-[10px] font-normal text-on-surface-variant">Settings & Calibrator</div>
                  </div>
                  {user?.role === 'admin' && (
                    <span className="material-symbols-outlined text-[16px] text-primary">check</span>
                  )}
                </button>

                {/* Switch to TV Mode */}
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('tv')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold transition-all cursor-pointer ${
                    user?.role === 'tv'
                      ? 'bg-purple-50 text-primary border border-purple-200'
                      : 'hover:bg-purple-50 text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px] text-blue-600">tv</span>
                  <div className="flex-1">
                    <div>Waiting Room TV</div>
                    <div className="text-[10px] font-normal text-on-surface-variant">16:9 Audio Display</div>
                  </div>
                  {user?.role === 'tv' && (
                    <span className="material-symbols-outlined text-[16px] text-primary">check</span>
                  )}
                </button>
              </div>

              {/* Patient Portal & Logout */}
              <div className="pt-1.5 mt-1 border-t border-purple-100 p-1.5 space-y-1">
                <Link
                  to="/booking"
                  onClick={() => setRoleDropdownOpen(false)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-on-surface hover:bg-purple-50 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px] text-primary">how_to_reg</span>
                  <span>Public Patient Portal</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span>
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

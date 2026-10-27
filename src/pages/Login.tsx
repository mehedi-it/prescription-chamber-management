import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth, UserRole, DEMO_ACCOUNTS } from '../utils/auth';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { user, login, loginAsRole, isLoading } = useAuth();

  const [activeRole, setActiveRole] = useState<UserRole>('doctor');
  const [identifier, setIdentifier] = useState('doctor@mehediit.com');
  const [password, setPassword] = useState('demo1234');
  const [errorMsg, setErrorMsg] = useState('');
  const [loadingRole, setLoadingRole] = useState<string | null>(null);

  const navigateByRole = (role: UserRole) => {
    if (role === 'doctor' || role === 'admin') navigate('/dashboard', { replace: true });
    else if (role === 'compounder') navigate('/compounder', { replace: true });
    else if (role === 'tv') navigate('/waiting-tv', { replace: true });
    else navigate('/dashboard', { replace: true });
  };

  useEffect(() => {
    if (user) {
      navigateByRole(user.role);
    }
  }, [user]);

  const handleSelectRole = (r: UserRole) => {
    setActiveRole(r);
    setIdentifier(DEMO_ACCOUNTS[r].email);
    setPassword(DEMO_ACCOUNTS[r].pass);
    setErrorMsg('');
  };

  const handleDirectDemoLogin = async (r: UserRole) => {
    setLoadingRole(r);
    setErrorMsg('');
    const res = await loginAsRole(r);
    setLoadingRole(null);
    if (res.success) {
      navigateByRole(r);
    } else {
      setErrorMsg(res.error || 'Failed to authenticate demo role');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const res = await login(identifier, password);
    if (res.success) {
      navigateByRole(activeRole);
    } else {
      setErrorMsg(res.error || 'Invalid credentials. Please use a 1-click demo role.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-between">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#7C3AED] flex items-center justify-center text-white shadow-sm">
              <span className="material-symbols-outlined text-[22px]">medical_services</span>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-lg font-bold text-[#0F172A] tracking-tight">Mehedi IT Solution</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F5F3FF] text-[#7C3AED] border border-[#EDE9FE]">
                Doctor Serial Rx
              </span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-3 text-sm text-[#475569]">
            <Link
              to="/booking"
              className="rounded-lg px-4 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-purple-500/20 font-medium text-sm transition-colors duration-150"
            >
              Patient Portal
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 1-Click HR Demo Role Login */}
        <section className="lg:col-span-7 bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F5F3FF] text-[#7C3AED] border border-[#EDE9FE] text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                1-Click HR Demo Access
              </span>
              <h1 className="text-2xl font-bold text-[#0F172A] mt-2 tracking-tight">
                Doctor Serial Rx Chamber Suite
              </h1>
              <p className="text-sm text-[#475569] mt-1">
                Select any role below to enter the live chamber workflow in one click.
              </p>
            </div>
          </div>

          {/* Role Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Doctor / Admin */}
            <div className="p-5 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#7C3AED]/50 transition-colors duration-150 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-lg bg-[#F5F3FF] text-[#7C3AED] border border-[#EDE9FE] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[22px]">stethoscope</span>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EDE9FE] text-[#6D28D9]">
                    Doctor
                  </span>
                </div>
                <h2 className="font-bold text-base text-[#0F172A] mt-3">Dr. A. Shariful Islam</h2>
                <p className="text-sm text-[#475569]">Chief Consultant (E-Prescription Desk)</p>
                <div className="mt-3 pt-3 border-t border-[#E2E8F0] text-xs text-[#475569] space-y-1">
                  <div>Email: <code className="text-[#7C3AED] font-semibold">doctor@mehediit.com</code></div>
                  <div>Pass: <code className="text-[#0F172A] font-medium">demo1234</code></div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDirectDemoLogin('doctor')}
                disabled={loadingRole === 'doctor'}
                className="mt-4 w-full rounded-lg px-4 py-2.5 bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loadingRole === 'doctor' ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">login</span>
                    <span>Enter as Doctor</span>
                  </>
                )}
              </button>
            </div>

            {/* Assistant / Compounder */}
            <div className="p-5 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#7C3AED]/50 transition-colors duration-150 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-lg bg-[#F5F3FF] text-[#7C3AED] border border-[#EDE9FE] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[22px]">badge</span>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EDE9FE] text-[#6D28D9]">
                    Assistant
                  </span>
                </div>
                <h2 className="font-bold text-base text-[#0F172A] mt-3">Md. Rafiqul Alam</h2>
                <p className="text-sm text-[#475569]">Receptionist / Serial & Vitals Queue</p>
                <div className="mt-3 pt-3 border-t border-[#E2E8F0] text-xs text-[#475569] space-y-1">
                  <div>Email: <code className="text-[#7C3AED] font-semibold">compounder@mehediit.com</code></div>
                  <div>Pass: <code className="text-[#0F172A] font-medium">demo1234</code></div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDirectDemoLogin('compounder')}
                disabled={loadingRole === 'compounder'}
                className="mt-4 w-full rounded-lg px-4 py-2.5 bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loadingRole === 'compounder' ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">login</span>
                    <span>Enter as Assistant</span>
                  </>
                )}
              </button>
            </div>

            {/* Super Admin */}
            <div className="p-5 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#7C3AED]/50 transition-colors duration-150 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-lg bg-[#F5F3FF] text-[#7C3AED] border border-[#EDE9FE] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[22px]">admin_panel_settings</span>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EDE9FE] text-[#6D28D9]">
                    Admin
                  </span>
                </div>
                <h2 className="font-bold text-base text-[#0F172A] mt-3">System Administrator</h2>
                <p className="text-sm text-[#475569]">Chamber Settings & Pad Calibrator</p>
                <div className="mt-3 pt-3 border-t border-[#E2E8F0] text-xs text-[#475569] space-y-1">
                  <div>Email: <code className="text-[#7C3AED] font-semibold">admin@mehediit.com</code></div>
                  <div>Pass: <code className="text-[#0F172A] font-medium">demo1234</code></div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDirectDemoLogin('admin')}
                disabled={loadingRole === 'admin'}
                className="mt-4 w-full rounded-lg px-4 py-2.5 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loadingRole === 'admin' ? (
                  <span className="w-4 h-4 border-2 border-[#7C3AED] border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px] text-[#7C3AED]">login</span>
                    <span>Enter as Admin</span>
                  </>
                )}
              </button>
            </div>

            {/* Waiting Room Smart TV */}
            <div className="p-5 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#7C3AED]/50 transition-colors duration-150 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-lg bg-[#F5F3FF] text-[#7C3AED] border border-[#EDE9FE] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[22px]">tv</span>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EDE9FE] text-[#6D28D9]">
                    Smart TV
                  </span>
                </div>
                <h2 className="font-bold text-base text-[#0F172A] mt-3">Waiting Room Display</h2>
                <p className="text-sm text-[#475569]">16:9 Live Serial Queue & Audio Ticker</p>
                <div className="mt-3 pt-3 border-t border-[#E2E8F0] text-xs text-[#475569] space-y-1">
                  <div>Email: <code className="text-[#7C3AED] font-semibold">tv@mehediit.com</code></div>
                  <div>Pass: <code className="text-[#0F172A] font-medium">demo1234</code></div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDirectDemoLogin('tv')}
                disabled={loadingRole === 'tv'}
                className="mt-4 w-full rounded-lg px-4 py-2.5 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loadingRole === 'tv' ? (
                  <span className="w-4 h-4 border-2 border-[#7C3AED] border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px] text-[#7C3AED]">tv</span>
                    <span>Launch Smart TV</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Public Patient Portal Strip */}
          <div className="mt-6 p-4 rounded-xl bg-[#F5F3FF] border border-[#EDE9FE] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white text-[#7C3AED] border border-[#EDE9FE] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">person_pin_circle</span>
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0F172A]">Public Patient Portal</h3>
                <p className="text-xs text-[#475569]">Book online serial tokens & lookup prescriptions without login</p>
              </div>
            </div>
            <Link
              to="/booking"
              className="w-full sm:w-auto rounded-lg px-4 py-2.5 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-colors duration-150 text-center shrink-0"
            >
              Open Patient Portal
            </Link>
          </div>
        </section>

        {/* Right Column: Standard Form Sign-In */}
        <section className="lg:col-span-5 bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <div className="mb-6">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-[#F5F3FF] text-[#7C3AED] border border-[#EDE9FE] mb-3">
              <span className="material-symbols-outlined text-[24px]">lock</span>
            </div>
            <h2 className="text-xl font-bold text-[#0F172A]">Sign In to Chamber</h2>
            <p className="text-sm text-[#475569] mt-1">
              Enter your credentials or pick a role tab below
            </p>
          </div>

          {/* Role selector tabs */}
          <div className="grid grid-cols-4 gap-1 bg-[#F8FAFC] p-1 rounded-lg mb-5 border border-[#E2E8F0] text-xs">
            {(['doctor', 'compounder', 'admin', 'tv'] as UserRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleSelectRole(r)}
                className={`py-2 rounded-md font-semibold capitalize transition-colors duration-150 cursor-pointer ${
                  activeRole === r
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {r === 'compounder' ? 'Assistant' : r}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                Email / Username
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-white text-[#0F172A] border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20 transition-colors duration-150"
                placeholder="name@mehediit.com"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[#0F172A]">Password</label>
                <span className="text-xs text-[#7C3AED] font-medium">Demo: demo1234</span>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-white text-[#0F172A] border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20 transition-colors duration-150"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-lg px-4 py-2.5 bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">login</span>
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#E2E8F0] text-center text-xs text-[#475569]">
            Need multi-chamber setup? Hotline:{' '}
            <a href="tel:01788326333" className="font-semibold text-[#7C3AED] hover:underline">
              01788326333
            </a>
          </div>
        </section>
      </main>

      {/* Unified Footer */}
      <footer className="bg-white border-t border-[#E2E8F0] py-4 px-6 text-center text-sm text-[#475569]">
        Powered by{' '}
        <a
          href="https://mehediit.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#7C3AED] hover:text-[#6D28D9] hover:underline"
        >
          Mehedi IT Solution (mehediit.com)
        </a>{' '}
        | Hotline:{' '}
        <a href="tel:01788326333" className="font-semibold text-[#0F172A] hover:text-[#7C3AED]">
          01788326333
        </a>
      </footer>
    </div>
  );
};

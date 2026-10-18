import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getSerials, PatientApiRecord } from '../utils/api';
import { toBengaliNumerals } from '../utils/medicineDb';

export const WaitingRoomTV: React.FC = () => {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [patients, setPatients] = useState<PatientApiRecord[]>([]);

  // Active in-cabin patient
  const inCabinPatient = patients.find((p) => p.status === 'Inside Cabin' || p.status === 'In Cabin') || patients[0];
  const upcomingPatients = patients.filter((p) => p.status === 'Waiting' || p.status === 'Vitals Ready');

  // Load serials from D1 database & poll every 3s for live chamber sync
  const fetchSerials = async () => {
    try {
      const list = await getSerials();
      if (list && list.length > 0) {
        setPatients(list);
      }
    } catch (err) {
      console.warn('TV fetch error:', err);
    }
  };

  useEffect(() => {
    fetchSerials();
    const interval = setInterval(fetchSerials, 3000);
    return () => clearInterval(interval);
  }, []);

  // Clock interval
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
      setCurrentDate(
        now.toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      );
    };
    updateTime();
    const clockInterval = setInterval(updateTime, 1000);
    return () => clearInterval(clockInterval);
  }, []);

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => { });
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => { });
        setIsFullscreen(false);
      }
    }
  };

  // Sound chime bell
  const triggerBellAnnouncement = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.8);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch {
      // Audio fallback
    }
  };

  return (
    <div className="min-h-screen bg-[#0d071a] text-white flex flex-col font-sans select-none overflow-x-hidden">
      {/* Top TV Header Bar (Purple Theme) */}
      <header className="px-6 py-3.5 bg-[#170b2e]/90 backdrop-blur-xl border-b border-purple-500/20 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/40 text-purple-300">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-400 animate-ping"></span>
            <span className="text-xs font-black uppercase tracking-wider">LIVE CHAMBER QUEUE</span>
          </div>
          <h1 className="text-base sm:text-lg font-black text-white tracking-wide">
            Central Hospital Ltd, Dhanmondi — <span className="text-purple-300">Room 304</span>
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {/* Audio Chime Button */}
          <button
            onClick={triggerBellAnnouncement}
            className="p-2 rounded-2xl bg-purple-500/20 border border-purple-500/40 text-purple-300 hover:bg-purple-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Play Calling Chime"
          >
            <span className="material-symbols-outlined text-[18px]">notifications_active</span>
            <span className="hidden sm:inline">Chime</span>
          </button>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-2xl bg-white/5 border border-white/10 text-white hover:bg-white/10 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Toggle TV Fullscreen"
          >
            <span className="material-symbols-outlined text-[18px]">
              {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
            </span>
            <span className="hidden sm:inline">{isFullscreen ? 'Exit Full' : '16:9 Fullscreen'}</span>
          </button>

          {/* Real-time Clock */}
          <div className="bg-[#120724] px-4 py-1.5 rounded-2xl border border-purple-900/80 text-right">
            <div className="text-lg sm:text-xl font-mono font-black text-purple-300 leading-tight">{currentTime}</div>
            <div className="text-[10px] text-purple-200/60 uppercase">{currentDate}</div>
          </div>

          {/* Exit Link */}
          <Link
            to="/dashboard"
            className="p-2 rounded-2xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
            title="Return to Doctor Workspace"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </Link>
        </div>
      </header>

      {/* Main 16:9 TV Split Display */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

        {/* Left Column (7 cols): Massive Calling Card & Upcoming Queue */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">

          {/* NOW IN CABIN Featured Glow Card */}
          <div className="relative bg-gradient-to-br from-[#1e0e3b] via-[#130727] to-[#250d4f] rounded-3xl p-6 sm:p-8 border-2 border-purple-500 shadow-[0_0_70px_rgba(124,58,237,0.35)] flex flex-col justify-between overflow-hidden">
            {/* Ambient Purple Backlight */}
            <div className="absolute -right-20 -top-20 w-80 h-80 bg-purple-600/20 rounded-full blur-3xl pointer-events-none"></div>

            <div className="relative z-10 flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 bg-purple-600 text-white px-4 py-1.5 rounded-xl text-xs sm:text-sm font-black tracking-wider uppercase shadow-md">
                <span className="material-symbols-outlined animate-bounce text-[20px]">campaign</span>
                <span>NOW IN CABIN / এখন চিকিৎসকের কক্ষে</span>
              </div>
              <span className="text-xs font-mono bg-purple-950/90 border border-purple-700/50 text-purple-200 px-3 py-1 rounded-full font-bold">
                Room #304
              </span>
            </div>

            <div className="relative z-10 my-4 flex flex-col sm:flex-row items-baseline sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs uppercase font-extrabold tracking-widest text-purple-300 block mb-1">
                  Active Patient Token / চিকিৎসাধীন রোগী
                </span>
                <div className="flex items-baseline gap-3 flex-wrap">
                  <div className="text-6xl sm:text-7xl lg:text-8xl font-black text-white tracking-tighter drop-shadow-[0_4px_25px_rgba(196,181,253,0.5)]">
                    {inCabinPatient ? `#${inCabinPatient.serial_no.toString().padStart(2, '0')}` : '#01'}
                  </div>
                  <div className="text-3xl sm:text-4xl font-black text-purple-300 font-bengali">
                    (নং {inCabinPatient ? toBengaliNumerals(inCabinPatient.serial_no.toString().padStart(2, '0')) : '০১'})
                  </div>
                </div>
                <div className="mt-2 text-sm sm:text-base font-mono font-bold text-purple-200 flex items-center gap-2 flex-wrap">
                  <span>Token ID:</span>
                  <span className="bg-purple-900/80 px-2.5 py-0.5 rounded-lg border border-purple-500/50 text-white">
                    {inCabinPatient?.id || 'RX-2026-0001'}
                  </span>
                  <span className="text-xs font-bengali text-purple-300">
                    (সিরিয়াল: {inCabinPatient ? toBengaliNumerals(inCabinPatient.serial_no) : '১'})
                  </span>
                </div>
              </div>

              <div className="sm:text-right">
                <h3 className="text-2xl sm:text-3xl font-black text-purple-200">
                  {inCabinPatient?.name || 'Waiting for Patient'}
                </h3>
                <p className="text-sm text-purple-300/80 mt-1">
                  ID: <span className="font-mono text-purple-200 font-bold">{inCabinPatient?.id || 'RX-0001'}</span> • {inCabinPatient?.gender || 'Patient'}
                </p>
                <span className="inline-block mt-2 px-3 py-1 rounded-xl bg-purple-900/70 border border-purple-500/40 text-xs font-bold text-purple-200">
                  {inCabinPatient?.visit_type || 'Consultation'}
                </span>
              </div>
            </div>

            <div className="relative z-10 pt-4 border-t border-purple-500/30 flex items-center justify-between text-xs text-purple-200/80">
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-purple-400 text-[18px]">person</span>
                <span>Consultant: <strong>Prof. Dr. Ahmed Shariful Islam</strong></span>
              </span>
              <span className="font-mono text-purple-300 font-bold">Status: In Progress</span>
            </div>
          </div>

          {/* NEXT IN LINE Upcoming Queue Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black uppercase tracking-wider text-purple-300 flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-purple-400">queue</span>
                <span>NEXT IN LINE / পরবর্তী সিরিয়ালসমূহ</span>
              </h2>
              <span className="text-xs text-purple-300/70 font-mono font-bold">{upcomingPatients.length} in Waiting Queue</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {upcomingPatients.slice(0, 3).map((up, idx) => (
                <div
                  key={up.id}
                  className="bg-[#170b2e] border border-purple-900/70 hover:border-purple-500/50 rounded-3xl p-4 transition-all flex flex-col justify-between shadow-sm"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-purple-400 font-mono">Position #{idx + 1}</span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-800 font-extrabold">
                      ~{(idx + 1) * 12} mins
                    </span>
                  </div>
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-black text-purple-300">#{up.serial_no.toString().padStart(2, '0')}</span>
                      <span className="text-sm font-bold text-purple-400 font-bengali">(নং {toBengaliNumerals(up.serial_no)})</span>
                    </div>
                    <div className="text-[11px] font-mono text-purple-300/80">{up.id}</div>
                    <h4 className="text-sm font-extrabold text-white mt-1 truncate">{up.name}</h4>
                    <p className="text-[11px] text-purple-300/60">{up.gender}, {up.age || 'Adult'} • <span className="text-purple-400 font-semibold">{up.status}</span></p>
                  </div>
                </div>
              ))}

              {upcomingPatients.length === 0 && (
                <div className="col-span-3 text-center py-6 text-purple-400/60 text-xs bg-[#170b2e] rounded-3xl border border-purple-900/50">
                  No further patients waiting in queue.
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Column (5 cols): Doctor Profile & Chamber Guidelines */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-6">

          {/* Doctor Chamber Profile Box */}
          <div className="bg-[#170b2e] rounded-3xl p-6 border border-purple-900/70 shadow-lg space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary-dark via-primary to-purple-400 flex items-center justify-center text-white font-black text-2xl shadow-md shrink-0">
                DR
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-purple-400 block">Senior Consultant</span>
                <h3 className="text-lg font-black text-white">Prof. Dr. Ahmed Shariful Islam</h3>
                <p className="text-xs text-purple-200">MBBS, FCPS, FRCP (Edinburgh)</p>
                <p className="text-xs text-purple-300/70 mt-0.5">Medicine & Diabetes Specialist</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#0f071f] border border-purple-900/60 text-xs text-purple-200 space-y-1 font-bengali">
              <p className="font-bold text-purple-300">চেম্বার শিডিউল:</p>
              <p>শনিবার হতে বৃহস্পতিবার: সন্ধ্যা ৬:০০টা হতে রাত ৯:৩০টা</p>
              <p className="text-amber-300">শুক্রবার চেম্বার বন্ধ থাকে</p>
            </div>
          </div>

          {/* Chamber Waiting Lounge Rules (Bengali) */}
          <div className="bg-[#170b2e] rounded-3xl p-6 border border-purple-900/70 shadow-lg space-y-3.5 font-bengali">
            <div className="flex items-center gap-2 text-purple-300 text-sm font-bold">
              <span className="material-symbols-outlined text-[20px] text-purple-400">info</span>
              <span>রোগী ও স্বজনদের জন্য সাধারণ নির্দেশনা:</span>
            </div>

            <ul className="space-y-2.5 text-xs text-purple-200/80 leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="text-purple-400 font-bold">•</span>
                <span>অনুগ্রহ করে টিভি স্ক্রিনে আপনার সিরিয়াল নম্বর প্রদর্শন পর্যন্ত অপেক্ষা করুন।</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-400 font-bold">•</span>
                <span>ডাক্তারের কক্ষে প্রবেশের পূর্বে আপনার মোবাইল ফোন সাইলেন্ট রাখুন।</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-400 font-bold">•</span>
                <span>পূর্বের সকল প্রেসক্রিপশন ও টেস্ট রিপোর্ট ক্রমানুসারে প্রস্তুত রাখুন।</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-400 font-bold">•</span>
                <span>সিরিয়াল বা বিলিং সহায়তার জন্য এসিস্ট্যান্ট ডেস্কে যোগাযোগ করুন।</span>
              </li>
            </ul>
          </div>

          {/* Technical Partner Branding Box */}
          <div className="bg-gradient-to-r from-purple-950 to-[#170b2e] rounded-3xl p-4 border border-purple-700/50 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-extrabold text-purple-300 block">Digital Chamber ERP</span>
              <span className="text-xs font-black text-white">Doctor Serial Rx</span>
              <p className="text-[11px] text-purple-200/90 font-medium">
                Technical Partner:{' '}
                <a
                  href="https://mehediit.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-purple-300 font-bold hover:text-white hover:underline"
                >
                  Mehedi IT Solution
                </a>{' '}
                (01788326333 | mehediit.com)
              </p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300">
              <span className="material-symbols-outlined text-[22px]">devices</span>
            </div>
          </div>

        </div>

      </main>

      {/* Bottom Scrolling Bengali Ticker */}
      <footer className="py-2.5 px-6 bg-[#120724] border-t border-purple-500/30 overflow-hidden text-xs text-purple-200">
        <div className="flex items-center gap-4">
          <span className="px-2.5 py-0.5 rounded-lg bg-purple-600 text-white font-black text-[10px] uppercase tracking-wider shrink-0 shadow-xs">
            NOTICE
          </span>
          <div className="marquee font-bengali font-medium tracking-wide">
            Doctor Serial Rx • অনুগ্রহ করে আপনার সিরিয়াল নম্বর লক্ষ্য রাখুন ও মোবাইল সাইলেন্ট রাখুন • জরুরি প্রয়োজনে সিরিয়াল ডেস্কে কথা বলুন • Technical Partner: Mehedi IT Solution (হটলাইন: 01788326333 | mehediit.com)
          </div>
        </div>
      </footer>
    </div>
  );
};

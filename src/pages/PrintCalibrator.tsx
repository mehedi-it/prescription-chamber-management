import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { Footer } from '../components/Footer';

export const PrintCalibrator: React.FC = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Calibration Margins in Millimeters
  const [marginTop, setMarginTop] = useState<number>(() => {
    return Number(localStorage.getItem('rx_margin_top')) || 25;
  });
  const [marginLeft, setMarginLeft] = useState<number>(() => {
    return Number(localStorage.getItem('rx_margin_left')) || 20;
  });
  const [marginRight, setMarginRight] = useState<number>(() => {
    return Number(localStorage.getItem('rx_margin_right')) || 20;
  });
  const [marginBottom, setMarginBottom] = useState<number>(() => {
    return Number(localStorage.getItem('rx_margin_bottom')) || 20;
  });

  // Pre-Printed Pad Mode toggle
  const [isPrePrintedPad, setIsPrePrintedPad] = useState<boolean>(() => {
    return localStorage.getItem('rx_pad_mode') === 'true';
  });

  const [previewScale, setPreviewScale] = useState<number>(0.85);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSaveSettings = () => {
    localStorage.setItem('rx_margin_top', marginTop.toString());
    localStorage.setItem('rx_margin_left', marginLeft.toString());
    localStorage.setItem('rx_margin_right', marginRight.toString());
    localStorage.setItem('rx_margin_bottom', marginBottom.toString());
    localStorage.setItem('rx_pad_mode', isPrePrintedPad ? 'true' : 'false');
    setSavedNotice('Printer margin template and pad mode saved permanently for this chamber!');
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleResetDefaults = () => {
    setMarginTop(25);
    setMarginLeft(20);
    setMarginRight(20);
    setMarginBottom(20);
    setIsPrePrintedPad(false);
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col font-sans">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

      <main className="lg:pl-64 pt-16 flex-1 flex flex-col">
        {/* Calibrator Control Panel (Hidden on Print) */}
        <div className="no-print max-w-7xl w-full mx-auto px-6 py-6 lg:px-10 lg:py-8 space-y-6">
          
          {savedNotice && (
            <div className="bg-purple-900 text-white px-4 py-3 rounded-2xl shadow-xl text-xs font-bold flex items-center justify-between border border-purple-400">
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-purple-300">check_circle</span>
                <span>{savedNotice}</span>
              </span>
              <button onClick={() => setSavedNotice(null)} className="text-purple-300 hover:text-white">✕</button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-black text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[26px]">aspect_ratio</span>
                <span>A4 Prescription Print & Pad Margin Calibrator</span>
              </h1>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Calibrate millimeter offsets for blank A4 sheets or pre-printed doctor letterhead pads
              </p>
            </div>

            <div className="flex items-center gap-2 self-stretch sm:self-auto">
              <button
                onClick={handleResetDefaults}
                className="px-3 py-2 bg-surface hover:bg-purple-50 text-on-surface-variant text-xs font-bold rounded-2xl border border-purple-200 transition-colors cursor-pointer"
              >
                Reset Defaults
              </button>
              <button
                onClick={handleSaveSettings}
                className="px-4 py-2.5 bg-primary text-white text-xs font-extrabold rounded-2xl hover:bg-primary-hover shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">save</span>
                <span>Save Template</span>
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2.5 bg-purple-800 text-white text-xs font-black rounded-2xl hover:bg-purple-900 shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">print</span>
                <span>Print A4 Rx</span>
              </button>
            </div>
          </div>

          {/* Sliders & Switches Toolbar */}
          <div className="bg-white p-4 rounded-3xl border border-purple-100 shadow-xs flex flex-wrap items-center justify-between gap-4">
            
            <div className="flex flex-wrap items-center gap-5 text-xs">
              {/* Top Margin */}
              <div className="flex items-center gap-2">
                <span className="text-on-surface-variant font-bold">Top Margin:</span>
                <input
                  type="range"
                  min="0"
                  max="80"
                  value={marginTop}
                  onChange={(e) => setMarginTop(Number(e.target.value))}
                  className="w-24 accent-primary cursor-pointer"
                />
                <span className="w-12 font-mono font-bold text-primary-dark bg-purple-100 px-1.5 py-0.5 rounded-lg text-center">
                  {marginTop}mm
                </span>
              </div>

              {/* Left Margin */}
              <div className="flex items-center gap-2">
                <span className="text-on-surface-variant font-bold">Left:</span>
                <input
                  type="range"
                  min="0"
                  max="50"
                  value={marginLeft}
                  onChange={(e) => setMarginLeft(Number(e.target.value))}
                  className="w-24 accent-primary cursor-pointer"
                />
                <span className="w-12 font-mono font-bold text-primary-dark bg-purple-100 px-1.5 py-0.5 rounded-lg text-center">
                  {marginLeft}mm
                </span>
              </div>

              {/* Right Margin */}
              <div className="flex items-center gap-2">
                <span className="text-on-surface-variant font-bold">Right:</span>
                <input
                  type="range"
                  min="0"
                  max="50"
                  value={marginRight}
                  onChange={(e) => setMarginRight(Number(e.target.value))}
                  className="w-20 accent-primary cursor-pointer"
                />
                <span className="w-12 font-mono font-bold text-primary-dark bg-purple-100 px-1.5 py-0.5 rounded-lg text-center">
                  {marginRight}mm
                </span>
              </div>

              {/* Bottom Margin */}
              <div className="flex items-center gap-2">
                <span className="text-on-surface-variant font-bold">Bottom:</span>
                <input
                  type="range"
                  min="0"
                  max="60"
                  value={marginBottom}
                  onChange={(e) => setMarginBottom(Number(e.target.value))}
                  className="w-20 accent-primary cursor-pointer"
                />
                <span className="w-12 font-mono font-bold text-primary-dark bg-purple-100 px-1.5 py-0.5 rounded-lg text-center">
                  {marginBottom}mm
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Zoom Controls for Mobile & Desktop */}
              <div className="flex items-center gap-1 bg-purple-50 p-1 rounded-xl border border-purple-200 text-[11px] font-bold">
                <span className="text-on-surface-variant px-1.5 hidden sm:inline">Zoom:</span>
                {[0.45, 0.7, 0.85, 1.0].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPreviewScale(s)}
                    className={`px-2 py-0.5 rounded-lg transition-colors cursor-pointer ${
                      previewScale === s ? 'bg-primary text-white font-extrabold' : 'text-primary-dark hover:bg-purple-100'
                    }`}
                  >
                    {Math.round(s * 100)}%
                  </button>
                ))}
              </div>

              {/* Toggle Switch: Pre-Printed Pad */}
              <label className="flex items-center gap-2.5 cursor-pointer bg-purple-50/70 px-3.5 py-2 rounded-2xl border border-purple-200 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={isPrePrintedPad}
                  onChange={(e) => setIsPrePrintedPad(e.target.checked)}
                  className="rounded accent-primary w-4 h-4 cursor-pointer"
                />
                <span className="text-primary-dark">
                  Pre-Printed Pad Mode <span className="text-[10px] text-on-surface-variant block font-normal">(Hides Doctor Header & Clinic Footer)</span>
                </span>
              </label>
            </div>

          </div>
        </div>

        {/* Live A4 Sheet Preview Canvas */}
        <div className="flex-1 flex justify-center items-start p-4 sm:p-6 overflow-x-auto bg-purple-50/30">
          
          <div
            id="a4-preview"
            className="a4-print-container bg-white text-slate-900 shadow-2xl rounded-xl flex flex-col justify-between transition-all duration-150 relative text-xs origin-top"
            style={{
              width: '794px',
              minHeight: '1123px',
              transform: `scale(${previewScale})`,
              marginBottom: `${(1 - previewScale) * -1123}px`,
              paddingTop: `${marginTop}mm`,
              paddingLeft: `${marginLeft}mm`,
              paddingRight: `${marginRight}mm`,
              paddingBottom: `${marginBottom}mm`,
            }}
          >
            {/* Top Doctor Header (Visible in Full Paper Mode; Hidden if Pre-printed Pad) */}
            <header
              className={`pb-4 border-b-2 border-purple-700 transition-opacity ${
                isPrePrintedPad ? 'opacity-0 invisible select-none h-20' : 'opacity-100 visible'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-bold text-purple-900 font-serif">Prof. Dr. Ahmed Shariful Islam</h2>
                  <p className="text-xs font-semibold text-slate-700">MBBS, FCPS (Medicine), FRCP (Edinburgh)</p>
                  <p className="text-[11px] text-slate-600">Senior Consultant & Chief Physician • BM&DC Reg: A-42109</p>
                  <p className="text-[11px] text-purple-700 font-semibold">Specialist in Internal Medicine & Diabetes</p>
                </div>

                <div className="text-right text-[11px] text-slate-600">
                  <h3 className="text-sm font-bold text-slate-900">Central Hospital Limited</h3>
                  <p>House 02, Road 05, Dhanmondi, Dhaka</p>
                  <p>Room: 304 (3rd Floor) • Chamber Time: 6 PM - 9:30 PM</p>
                  <p className="font-bold text-purple-800">Appointment: 01788326333</p>
                </div>
              </div>
            </header>

            {/* Patient Demographic Strip */}
            <section className="my-3 py-2 px-3 bg-purple-50/60 border border-purple-100 rounded-md flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-slate-700">Name:</span> <strong className="text-slate-900">Shakib Rahman</strong>
              </div>
              <div>
                <span className="font-bold text-slate-700">Age:</span> 32 Yrs
              </div>
              <div>
                <span className="font-bold text-slate-700">Gender:</span> Male
              </div>
              <div>
                <span className="font-bold text-slate-700">Serial #:</span> <strong className="text-primary-dark font-mono font-bold">04</strong>
              </div>
              <div>
                <span className="font-bold text-slate-700">Date:</span> {new Date().toLocaleDateString()}
              </div>
            </section>

            {/* Main Clinical Body (30% Left Column / 70% Right Column) */}
            <div className="flex-1 grid grid-cols-12 gap-5 my-2">
              
              {/* Left Column: Complaints, O/E, Investigations */}
              <div className="col-span-4 border-r border-slate-200 pr-4 space-y-4 text-[11px]">
                {/* Vitals */}
                <div className="p-2 bg-purple-50/40 rounded border border-purple-100 space-y-1">
                  <div className="font-bold text-primary-dark text-xs uppercase tracking-wide">Vitals:</div>
                  <div className="flex justify-between">
                    <span>BP:</span> <strong className="font-mono">120/80 mmHg</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Pulse:</span> <strong className="font-mono">76 bpm</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Temp:</span> <strong className="font-mono">98.6 °F</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Weight:</span> <strong className="font-mono">68 kg</strong>
                  </div>
                </div>

                {/* Chief Complaints */}
                <div>
                  <h4 className="font-bold text-primary-dark text-xs mb-1">C/C:</h4>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-700 font-bengali">
                    <li>জ্বর ৩ দিন যাবৎ</li>
                    <li>শুকনো কাশি ও গলা ব্যথা</li>
                    <li>শরীর ব্যথা ও দুর্বলতা</li>
                  </ul>
                </div>

                {/* Investigations */}
                <div>
                  <h4 className="font-bold text-primary-dark text-xs mb-1">Investigations:</h4>
                  <ul className="list-decimal list-inside space-y-0.5 text-slate-700">
                    <li>CBC with ESR</li>
                    <li>Serum Creatinine</li>
                    <li>CXR P/A View</li>
                  </ul>
                </div>

                {/* Diagnosis */}
                <div>
                  <h4 className="font-bold text-primary-dark text-xs mb-0.5">Dx:</h4>
                  <p className="font-semibold text-slate-900">Acute Upper Respiratory Tract Infection</p>
                </div>
              </div>

              {/* Right Column: Rx Medications & Bengali Instructions */}
              <div className="col-span-8 pl-2 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="text-3xl font-serif font-black text-primary">℞</span>
                </div>

                {/* Medicines List */}
                <ol className="space-y-4 text-xs font-sans">
                  <li className="space-y-0.5">
                    <div className="flex items-center justify-between font-bold">
                      <span>1. Tab. Napa Extend 665 mg</span>
                      <span className="font-mono font-normal text-slate-600">৫ দিন</span>
                    </div>
                    <div className="text-[11px] text-slate-700 font-bengali pl-3">
                      ১+০+১ (সকাল ও রাতে) — খাবার পরে (জ্বর বা শরীর ব্যথায় খাবেন)
                    </div>
                  </li>

                  <li className="space-y-0.5">
                    <div className="flex items-center justify-between font-bold">
                      <span>2. Tab. Fexo 120 mg</span>
                      <span className="font-mono font-normal text-slate-600">৭ দিন</span>
                    </div>
                    <div className="text-[11px] text-slate-700 font-bengali pl-3">
                      ০+০+১ (শুধু রাতে) — রাতে খাবার পরে
                    </div>
                  </li>

                  <li className="space-y-0.5">
                    <div className="flex items-center justify-between font-bold">
                      <span>3. Cap. Sergel 20 mg</span>
                      <span className="font-mono font-normal text-slate-600">১৪ দিন</span>
                    </div>
                    <div className="text-[11px] text-slate-700 font-bengali pl-3">
                      ১+০+১ (সকাল ও রাতে) — খাবার ২০ মিনিট পূর্বে
                    </div>
                  </li>
                </ol>

                {/* Advice Section */}
                <div className="mt-8 pt-4 border-t border-slate-200">
                  <h4 className="font-bold text-primary-dark text-xs mb-1 font-bengali">উপদেশ:</h4>
                  <p className="text-[11px] text-slate-700 font-bengali leading-relaxed">
                    ১. কুসুম গরম পানি দিয়ে নিয়মিত গড়গড়া করবেন।<br />
                    ২. ধূমপান ও অতিরিক্ত ঠান্ডা পানি পরিহার করুন। প্রচুর বিশ্রাম নিন।<br />
                    ৩. ৭ দিন পর রিপোর্টসহ সাক্ষাত করবেন।
                  </p>
                </div>
              </div>

            </div>

            {/* Bottom Signature & Footer */}
            <div className="mt-6 pt-6 border-t border-slate-200 flex items-end justify-between text-xs">
              <div>
                <p className="text-[10px] text-slate-500">
                  Doctor Serial Rx • ID: BD-88291
                </p>
              </div>

              <div className="text-center">
                <div className="w-36 border-b border-slate-400 mb-1"></div>
                <span className="text-[11px] font-bold text-slate-800">Doctor's Signature</span>
              </div>
            </div>

            {/* Printable Footer (Hidden if Pre-printed Pad) */}
            <footer
              className={`mt-3 pt-2 border-t border-slate-100 text-center text-[10px] text-slate-500 transition-opacity ${
                isPrePrintedPad ? 'opacity-0 invisible select-none h-4' : 'opacity-100 visible'
              }`}
            >
              Doctor Serial Rx — Technical Partner:{' '}
              <a
                href="https://mehediit.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-primary hover:underline"
              >
                Mehedi IT Solution
              </a>{' '}
              (mehediit.com | Hotline: 01788326333)
            </footer>

          </div>

        </div>

        <Footer />
      </main>
      <MobileBottomNav />
    </div>
  );
};

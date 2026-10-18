import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { SerialBadge } from '../components/SerialBadge';
import {
  createSerial,
  getSerials,
  getPrescriptions,
  getFamilyMembersByPhone,
  getCalculatedAge,
  computeBirthYearFromAge,
  PatientApiRecord,
  PatientProfile,
} from '../utils/api';

export const PublicBooking: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'book' | 'lookup'>('book');

  // Live Chamber Tracker State
  const [activeInCabin, setActiveInCabin] = useState<PatientApiRecord | null>(null);
  const [waitingCount, setWaitingCount] = useState<number>(0);

  // Booking Form State
  const [selectedDate, setSelectedDate] = useState<'today' | 'tomorrow' | 'date'>('today');
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [patientGender, setPatientGender] = useState<'Male' | 'Female'>('Male');
  const [patientRelation, setPatientRelation] = useState('Self');
  const [selectedFamilyUid, setSelectedFamilyUid] = useState<string | null>(null);
  const [familyMembers, setFamilyMembers] = useState<PatientProfile[]>([]);
  const [visitType, setVisitType] = useState<'New' | 'Follow-up' | 'Report'>('New');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'bKash' | 'Nagad'>('Cash');
  const [trxId, setTrxId] = useState('');
  const [symptomSummary, setSymptomSummary] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Confirmed Token State
  const [confirmedToken, setConfirmedToken] = useState<{
    serialNo: number;
    id: string;
    name: string;
    phone: string;
    date: string;
    time: string;
    fee: number;
    relation?: string;
  } | null>(null);

  // Lookup State
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupBirthYear, setLookupBirthYear] = useState('');
  const [lookupFamilyMembers, setLookupFamilyMembers] = useState<PatientProfile[]>([]);
  const [selectedLookupMember, setSelectedLookupMember] = useState<PatientProfile | null>(null);
  const [lookupResults, setLookupResults] = useState<any[]>([]);
  const [activeSerialStatus, setActiveSerialStatus] = useState<PatientApiRecord | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupSearched, setLookupSearched] = useState(false);
  const [viewingRx, setViewingRx] = useState<any | null>(null);

  // Poll live chamber status every 15s
  useEffect(() => {
    const fetchQueueStatus = async () => {
      try {
        const patients = await getSerials();
        const inCabin = patients.find((p) => p.status === 'Inside Cabin' || p.status === 'In Cabin');
        setActiveInCabin(inCabin || null);
        const waiting = patients.filter((p) => p.status === 'Waiting' || p.status === 'Vitals Ready').length;
        setWaitingCount(waiting);
      } catch (err) {
        console.warn('Queue polling error', err);
      }
    };

    fetchQueueStatus();
    const interval = setInterval(fetchQueueStatus, 15000);
    return () => clearInterval(interval);
  }, []);

  // Handle Booking Phone input & family lookup
  const handleBookingPhoneChange = async (val: string) => {
    setPatientPhone(val);
    const clean = val.replace(/[^0-9]/g, '');
    if (clean.length >= 10) {
      try {
        const members = await getFamilyMembersByPhone(clean);
        setFamilyMembers(members);
      } catch (err) {
        console.warn('Family fetch error', err);
      }
    } else {
      setFamilyMembers([]);
      setSelectedFamilyUid(null);
    }
  };

  const handleSelectFamilyMember = (m: PatientProfile | null) => {
    if (!m) {
      setSelectedFamilyUid(null);
      setPatientName('');
      setPatientRelation('Self');
      setPatientAge('');
      setBirthYear('');
      return;
    }
    setSelectedFamilyUid(m.patient_uid);
    setPatientName(m.full_name);
    setPatientRelation(m.relation || 'Self');
    if (m.gender === 'Male' || m.gender === 'Female') setPatientGender(m.gender);
    if (m.birth_year) {
      setBirthYear(String(m.birth_year));
      setPatientAge(String(getCalculatedAge(m.birth_year)));
    }
  };

  // Calculate Fee: New Visit: 800 BDT, Follow-up: 500 BDT, Report: 0 BDT (Free)
  const calculatedFee = visitType === 'Report' ? 0 : visitType === 'Follow-up' ? 500 : 800;

  // Handle Serial Booking Submit (Stored in D1 database)
  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || !patientPhone.trim()) {
      setErrorMsg('Please enter both patient name and mobile number.');
      return;
    }
    setErrorMsg(null);
    setIsSubmitting(true);

    const currentYear = new Date().getFullYear();
    const ageNum = parseInt(patientAge.replace(/[^0-9]/g, ''), 10);
    const bYear = birthYear ? parseInt(birthYear, 10) : !isNaN(ageNum) ? currentYear - ageNum : undefined;

    try {
      const res = await createSerial({
        patient_uid: selectedFamilyUid || undefined,
        name: patientName.trim(),
        relation: patientRelation,
        phone: patientPhone.trim(),
        age: !isNaN(ageNum) ? `${ageNum} Yrs` : undefined,
        birth_year: bYear,
        gender: patientGender,
        visit_type: visitType,
        payment_method: paymentMethod,
        trx_id: trxId.trim() || undefined,
        complaints: symptomSummary.trim() || undefined,
        fee: calculatedFee,
        paid: paymentMethod !== 'Cash' && !!trxId.trim(),
      });

      setConfirmedToken({
        serialNo: res.serialNo,
        id: res.id,
        name: patientName.trim(),
        phone: patientPhone.trim(),
        relation: patientRelation,
        date: selectedDate === 'today' ? 'Today (Evening)' : 'Tomorrow (Evening)',
        time: 'Approx. 07:00 PM – 09:30 PM',
        fee: calculatedFee,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to confirm booking. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Lookup by Phone & Birth Year
  const handleLookup = async (e?: React.FormEvent, selectedMember?: PatientProfile | null) => {
    if (e) e.preventDefault();
    if (!lookupPhone.trim()) return;
    setLookupLoading(true);
    setLookupSearched(true);

    try {
      // Lookup family members for this phone
      const fam = await getFamilyMembersByPhone(lookupPhone.trim());
      setLookupFamilyMembers(fam);
      if (selectedMember !== undefined) {
        setSelectedLookupMember(selectedMember);
      }

      // Lookup active serial in live D1 database
      const allPatients = await getSerials(undefined, lookupPhone.trim());
      const matchedPatient = allPatients.find(
        (p) => p.phone === lookupPhone.trim() || p.id.toLowerCase() === lookupPhone.trim().toLowerCase()
      );
      setActiveSerialStatus(matchedPatient || null);

      // Lookup past prescriptions from D1
      const rxList = await getPrescriptions({
        phone: lookupPhone.trim(),
        patient_uid: selectedMember ? selectedMember.patient_uid : undefined,
        birth_year: lookupBirthYear.trim() || undefined,
      });
      setLookupResults(rxList);
    } catch (err) {
      console.error(err);
    } finally {
      setLookupLoading(false);
    }
  };

  // WhatsApp Share URL generator
  const getWhatsAppTokenUrl = () => {
    if (!confirmedToken) return '#';
    const cleanPhone = confirmedToken.phone.replace(/[^0-9]/g, '');
    const text = encodeURIComponent(
      `*Doctor Serial Rx Token*\n` +
      `Serial: #${confirmedToken.serialNo.toString().padStart(2, '0')}\n` +
      `Patient: ${confirmedToken.name}\n` +
      `Booking ID: ${confirmedToken.id}\n` +
      `Chamber: Central Hospital Dhanmondi (Room 304)\n` +
      `Consultant: Prof. Dr. Ahmed Shariful Islam\n` +
      `Date/Time: ${confirmedToken.date} (${confirmedToken.time})\n` +
      `Fee: ৳ ${confirmedToken.fee}\n\n` +
      `Doctor Serial Rx — Technical Partner: Mehedi IT Solution (https://mehediit.com | Hotline: 01788326333)`
    );
    return `https://wa.me/88${cleanPhone}?text=${text}`;
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col font-sans">
      {/* Top Patient Portal Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-purple-100 shadow-xs">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary-dark via-primary to-purple-500 flex items-center justify-center text-white shadow-xs">
              <span className="material-symbols-outlined text-[22px]">local_hospital</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-black text-primary-dark tracking-tight">Doctor Serial Rx</span>
                <span className="text-[10px] bg-purple-100 text-primary-dark font-extrabold px-2 py-0.5 rounded-full">
                  Patient Portal
                </span>
              </div>
              <p className="text-[10px] text-on-surface-variant font-medium hidden sm:block">
                Technical Partner:{' '}
                <a
                  href="https://mehediit.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary font-black hover:underline"
                >
                  Mehedi IT Solution
                </a>{' '}
                (Hotline: 01788326333)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/waiting-tv"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs font-bold text-primary-dark bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-xl hover:bg-purple-100 transition-colors"
            >
              <span className="material-symbols-outlined text-[17px] text-primary">tv</span>
              <span>Live TV Queue</span>
            </Link>
            <Link
              to="/"
              className="flex items-center gap-1.5 text-xs font-bold text-white bg-[#7C3AED] hover:bg-[#6D28D9] px-4 py-2 rounded-lg transition-colors duration-150"
            >
              <span className="material-symbols-outlined text-[17px]">lock</span>
              <span className="hidden sm:inline">Staff Login</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-6 sm:px-8 sm:py-8 space-y-6">
        
        {/* Doctor Chamber Profile Card */}
        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-purple-100 shadow-xs relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5 text-center sm:text-left">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-tr from-primary-dark via-primary to-purple-400 flex items-center justify-center text-white font-black text-3xl shadow-md shrink-0">
              DR
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1.5">
                <span className="text-[11px] font-extrabold bg-purple-100 text-primary-dark px-3 py-0.5 rounded-full">
                  BM&DC #A-42109
                </span>
                <span className="text-[11px] font-bold bg-purple-50 text-purple-700 px-3 py-0.5 rounded-full border border-purple-200">
                  28+ Years Experience
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-on-surface">Prof. Dr. Ahmed Shariful Islam</h1>
              <p className="text-xs sm:text-sm font-bold text-primary mt-0.5">
                MBBS, FCPS (Medicine), FRCP (Edinburgh)
              </p>
              <p className="text-xs text-on-surface-variant mt-1">
                Senior Consultant & Chief Physician • Medicine & Diabetes Specialist
              </p>
              <p className="text-xs text-on-surface-variant font-medium mt-1">
                Chamber: <span className="font-bold text-primary-dark">Central Hospital Ltd, Dhanmondi (Room 304)</span>
              </p>
            </div>
          </div>
        </section>

        {/* Live Chamber Serial Status Banner (Connected to D1 live polling) */}
        <section className="bg-gradient-to-r from-primary-dark via-primary to-purple-600 text-white rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-200 animate-ping"></span>
              <span className="text-xs font-black uppercase tracking-wider text-purple-200">
                LIVE CHAMBER STATUS (D1 CLOUD SYNC)
              </span>
            </div>
            <p className="text-sm font-medium">
              {activeInCabin
                ? `Doctor is currently consulting patient inside room.`
                : `Doctor is preparing for consultations.`}
            </p>
            <p className="text-xs text-purple-200">
              Patients waiting in lobby: <strong className="text-white font-bold">{waitingCount}</strong> • Time: 6:00 PM – 9:30 PM
            </p>
          </div>

          <div className="bg-white/15 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/20 text-center shrink-0">
            <span className="text-[10px] uppercase font-bold text-purple-200 block">Now In Cabin</span>
            <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {activeInCabin ? `Serial #${activeInCabin.serial_no.toString().padStart(2, '0')}` : 'Ready'}
            </span>
          </div>
        </section>

        {/* Tab Toggle: Book Serial vs Lookup Prescription */}
        <div className="flex bg-purple-50 p-1.5 rounded-2xl gap-2 border border-purple-100">
          <button
            onClick={() => setActiveTab('book')}
            className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'book'
                ? 'bg-white text-primary-dark shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[20px] text-primary">event_available</span>
            <span>Book Serial (সিরিয়াল বুকিং)</span>
          </button>
          <button
            onClick={() => setActiveTab('lookup')}
            className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'lookup'
                ? 'bg-white text-primary-dark shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[20px] text-primary">manage_search</span>
            <span>Lookup Past Rx & Serial Status</span>
          </button>
        </div>

        {/* Tab 1: Book Chamber Serial */}
        {activeTab === 'book' && (
          <div className="space-y-4">
            {confirmedToken ? (
              /* Success Serial Confirmation Token Card */
              <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-primary shadow-xl space-y-4 text-center animate-scale-up">
                <div className="w-16 h-16 rounded-2xl bg-purple-100 text-primary-dark flex items-center justify-center mx-auto shadow-xs">
                  <span className="material-symbols-outlined text-[36px]">check_circle</span>
                </div>
                <div>
                  <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full uppercase tracking-wider">
                    Serial Confirmed & Saved in D1 Database!
                  </span>
                  <h2 className="text-4xl font-black text-primary-dark mt-2 tracking-tight">
                    Serial #{confirmedToken.serialNo.toString().padStart(2, '0')}
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-1">
                    Booking ID: <span className="font-mono font-bold text-on-surface">{confirmedToken.id}</span>
                  </p>
                </div>

                <div className="bg-purple-50/60 p-4 rounded-2xl max-w-sm mx-auto text-xs space-y-2 text-left border border-purple-200">
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Patient:</span>
                    <strong className="text-on-surface">{confirmedToken.name}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Phone:</span>
                    <strong className="text-on-surface">{confirmedToken.phone}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Date:</span>
                    <strong className="text-on-surface">{confirmedToken.date}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Time Slot:</span>
                    <strong className="text-primary-dark">{confirmedToken.time}</strong>
                  </div>
                  <div className="flex justify-between border-t border-purple-200 pt-1.5">
                    <span className="text-on-surface-variant">Consultation Fee:</span>
                    <strong className="text-emerald-700 text-sm">৳ {confirmedToken.fee} BDT</strong>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <a
                    href={getWhatsAppTokenUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 shadow-xs flex items-center gap-1.5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">chat</span>
                    <span>Send via WhatsApp</span>
                  </a>
                  <button
                    onClick={() => window.print()}
                    className="px-4 py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-hover shadow-xs flex items-center gap-1.5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">print</span>
                    <span>Print Token Slip</span>
                  </button>
                  <button
                    onClick={() => setConfirmedToken(null)}
                    className="px-4 py-2.5 bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold rounded-xl transition-colors"
                  >
                    Book Another Serial
                  </button>
                </div>
              </div>
            ) : (
              /* Booking Form */
              <form onSubmit={handleBookingSubmit} className="bg-white rounded-3xl p-5 sm:p-7 border border-purple-100 shadow-xs space-y-4">
                <div className="pb-3 border-b border-purple-100">
                  <h3 className="text-base font-extrabold text-on-surface">Book Doctor Chamber Serial</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Zero-login patient booking. Generates an instant verifiable serial token stored securely in Cloudflare D1.
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">error</span>
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Day Selection */}
                <div>
                  <label className="block text-xs font-extrabold text-on-surface mb-2">Select Chamber Date</label>
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedDate('today')}
                      className={`p-3 rounded-2xl border text-center transition-all ${
                        selectedDate === 'today'
                          ? 'border-primary bg-purple-50 text-primary-dark font-bold shadow-xs ring-1 ring-primary'
                          : 'border-purple-100 bg-surface text-on-surface hover:bg-purple-50/50'
                      }`}
                    >
                      <span className="text-xs block font-bold">Today (আজ)</span>
                      <span className="text-[10px] text-on-surface-variant mt-0.5 block">Evening 6:00 PM</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedDate('tomorrow')}
                      className={`p-3 rounded-2xl border text-center transition-all ${
                        selectedDate === 'tomorrow'
                          ? 'border-primary bg-purple-50 text-primary-dark font-bold shadow-xs ring-1 ring-primary'
                          : 'border-purple-100 bg-surface text-on-surface hover:bg-purple-50/50'
                      }`}
                    >
                      <span className="text-xs block font-bold">Tomorrow (আগামীকাল)</span>
                      <span className="text-[10px] text-on-surface-variant mt-0.5 block">Evening 6:00 PM</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedDate('date')}
                      className={`p-3 rounded-2xl border text-center transition-all ${
                        selectedDate === 'date'
                          ? 'border-primary bg-purple-50 text-primary-dark font-bold shadow-xs ring-1 ring-primary'
                          : 'border-purple-100 bg-surface text-on-surface hover:bg-purple-50/50'
                      }`}
                    >
                      <span className="text-xs block font-bold">Pick Calendar</span>
                      <span className="text-[10px] text-on-surface-variant mt-0.5 block">Custom Date</span>
                    </button>
                  </div>
                </div>

                {/* Patient Mobile & Family Directory Selection */}
                <div>
                  <label className="block text-xs font-extrabold text-on-surface mb-1">
                    Mobile Phone (মোবাইল নম্বর) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => handleBookingPhoneChange(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3.5 py-2.5 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-mono"
                  />
                  <span className="text-[10px] text-on-surface-variant mt-1 block">
                    Zero-duplicate directory: Enter phone number to link or discover family profiles.
                  </span>
                </div>

                {familyMembers.length > 0 && (
                  <div className="p-3 bg-purple-50/80 rounded-2xl border border-purple-200 space-y-2 animate-fade-in">
                    <div className="flex items-center justify-between text-xs font-extrabold text-primary-dark">
                      <span>Family Members under {patientPhone}:</span>
                      <span className="text-[10px] text-on-surface-variant font-normal">Click to auto-fill</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {familyMembers.map((m) => (
                        <button
                          key={m.patient_uid}
                          type="button"
                          onClick={() => handleSelectFamilyMember(m)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            selectedFamilyUid === m.patient_uid
                              ? 'bg-primary text-white border-primary shadow-xs'
                              : 'bg-white text-on-surface border-purple-200 hover:bg-purple-100'
                          }`}
                        >
                          👤 {m.full_name} ({m.relation || 'Self'})
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleSelectFamilyMember(null)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-primary border border-dashed border-purple-300 hover:bg-purple-100 transition-colors cursor-pointer"
                      >
                        + New Family Member
                      </button>
                    </div>
                  </div>
                )}

                {/* Patient Information Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-extrabold text-on-surface mb-1">
                      Patient Full Name (রোগীর নাম) *
                    </label>
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="e.g. Shakib Al Hasan"
                      className="w-full px-3.5 py-2.5 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-on-surface mb-1">
                      Family Relation (সম্পর্ক)
                    </label>
                    <select
                      value={patientRelation}
                      onChange={(e) => setPatientRelation(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold"
                    >
                      <option value="Self">Self (প্রধান রোগী)</option>
                      <option value="Wife">Wife (স্ত্রী)</option>
                      <option value="Husband">Husband (স্বামী)</option>
                      <option value="Son">Son (ছেলে)</option>
                      <option value="Daughter">Daughter (মেয়ে)</option>
                      <option value="Father">Father (বাবা)</option>
                      <option value="Mother">Mother (মা)</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1">Age (বয়স)</label>
                    <input
                      type="text"
                      value={patientAge}
                      onChange={(e) => {
                        setPatientAge(e.target.value);
                        const num = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10);
                        if (!isNaN(num)) {
                          setBirthYear(String(computeBirthYearFromAge(num)));
                        }
                      }}
                      placeholder="e.g. 32"
                      className="w-full px-3 py-2 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary text-center font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1">Birth Year (জন্ম সাল)</label>
                    <input
                      type="text"
                      value={birthYear}
                      onChange={(e) => {
                        setBirthYear(e.target.value);
                        const yr = parseInt(e.target.value, 10);
                        if (yr > 1900 && yr <= new Date().getFullYear()) {
                          setPatientAge(String(getCalculatedAge(yr)));
                        }
                      }}
                      placeholder="e.g. 1994"
                      className="w-full px-3 py-2 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary font-mono text-center font-bold"
                      title="Used for secure past prescription lookup and dynamic age calculation"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1">Gender (লিঙ্গ)</label>
                    <select
                      value={patientGender}
                      onChange={(e) => setPatientGender(e.target.value as any)}
                      className="w-full px-3 py-2 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary font-bold"
                    >
                      <option value="Male">Male (পুরুষ)</option>
                      <option value="Female">Female (মহিলা)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1">Visit Type</label>
                    <select
                      value={visitType}
                      onChange={(e) => setVisitType(e.target.value as any)}
                      className="w-full px-3 py-2 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary font-bold text-primary-dark"
                    >
                      <option value="New">New Visit (৳ 800)</option>
                      <option value="Follow-up">Follow-up Visit (৳ 500)</option>
                      <option value="Report">Report Review (Free / ৳ 0)</option>
                    </select>
                  </div>
                </div>

                {/* Payment Option */}
                <div className="p-3.5 bg-purple-50/50 rounded-2xl border border-purple-200 space-y-2">
                  <label className="block text-xs font-extrabold text-primary-dark">
                    Fee Payment Mode (৳ {calculatedFee} BDT)
                  </label>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {(['Cash', 'bKash', 'Nagad'] as const).map((mode) => (
                      <label key={mode} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="payMode"
                          checked={paymentMethod === mode}
                          onChange={() => setPaymentMethod(mode)}
                          className="accent-primary"
                        />
                        <span className="font-bold">{mode}</span>
                      </label>
                    ))}
                  </div>

                  {paymentMethod !== 'Cash' && (
                    <div className="pt-1">
                      <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                        bKash / Nagad TrxID (Payment Transaction ID)
                      </label>
                      <input
                        type="text"
                        value={trxId}
                        onChange={(e) => setTrxId(e.target.value)}
                        placeholder="e.g. 9J47K2L8OP"
                        className="w-full px-3 py-1.5 bg-white text-xs font-mono rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary uppercase"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">
                    Problem Summary / Chief Symptoms (সংক্ষেপে সমস্যা লিখুন)
                  </label>
                  <textarea
                    rows={2}
                    value={symptomSummary}
                    onChange={(e) => setSymptomSummary(e.target.value)}
                    placeholder="e.g. Fever for 3 days, cough, headache..."
                    className="w-full p-2.5 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-4 bg-primary text-white text-sm font-extrabold rounded-2xl hover:bg-primary-hover shadow-md shadow-primary/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[20px]">confirmation_number</span>
                  <span>{isSubmitting ? 'Registering in D1...' : 'Confirm Chamber Serial & Get Token'}</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* Tab 2: Past Prescription & Serial Lookup */}
        {activeTab === 'lookup' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl p-5 sm:p-7 border border-purple-100 shadow-xs space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-on-surface">Search Past Prescription & Serial Status</h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Enter your mobile phone number and birth year to view your serial status or past digital prescriptions saved in D1.
                </p>
              </div>

              <form onSubmit={handleLookup} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-6">
                  <input
                    type="text"
                    required
                    value={lookupPhone}
                    onChange={(e) => setLookupPhone(e.target.value)}
                    placeholder="Mobile Phone (017XXXXXXXX)"
                    className="w-full px-4 py-2.5 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary font-mono"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={lookupBirthYear}
                    onChange={(e) => setLookupBirthYear(e.target.value)}
                    placeholder="Birth Year (e.g. 1994) [Optional]"
                    className="w-full px-4 py-2.5 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="w-full py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-hover transition-colors shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">search</span>
                    <span>{lookupLoading ? 'Searching...' : 'Search'}</span>
                  </button>
                </div>
              </form>

              {/* Active Serial Status Box */}
              {lookupSearched && activeSerialStatus && (
                <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 space-y-3 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-primary block">Current Live Serial Status</span>
                      <h4 className="text-sm font-bold text-on-surface">{activeSerialStatus.name}</h4>
                      <p className="text-xs text-on-surface-variant">
                        ID: <span className="font-mono">{activeSerialStatus.id}</span> • Time: {activeSerialStatus.time_slot}
                      </p>
                    </div>
                    <SerialBadge serial={activeSerialStatus.serial_no} status={activeSerialStatus.status} />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1 border-t border-purple-200/60">
                    <div className="p-2 bg-white rounded-xl border border-purple-100">
                      <span className="text-[10px] text-on-surface-variant block">BP</span>
                      <strong className="text-on-surface">{activeSerialStatus.bp || 'Pending'}</strong>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-purple-100">
                      <span className="text-[10px] text-on-surface-variant block">Pulse</span>
                      <strong className="text-on-surface">{activeSerialStatus.pulse || 'Pending'}</strong>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-purple-100">
                      <span className="text-[10px] text-on-surface-variant block">Temp</span>
                      <strong className="text-on-surface">{activeSerialStatus.temp || 'Pending'}</strong>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-purple-100">
                      <span className="text-[10px] text-on-surface-variant block">Fee Status</span>
                      <strong className={activeSerialStatus.paid ? 'text-emerald-700' : 'text-amber-700'}>
                        {activeSerialStatus.paid ? '✓ Paid' : 'Due at Chamber'}
                      </strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Family Members Filter for Past Prescriptions */}
              {lookupSearched && lookupFamilyMembers.length > 0 && (
                <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 space-y-1.5 animate-fade-in">
                  <span className="text-[11px] font-extrabold text-primary-dark block">
                    Family Profiles under {lookupPhone}:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleLookup(undefined, null)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        !selectedLookupMember
                          ? 'bg-primary text-white shadow-xs'
                          : 'bg-white text-on-surface border border-purple-200 hover:bg-purple-100'
                      }`}
                    >
                      All Prescriptions
                    </button>
                    {lookupFamilyMembers.map((fm) => (
                      <button
                        key={fm.patient_uid}
                        type="button"
                        onClick={() => handleLookup(undefined, fm)}
                        className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          selectedLookupMember?.patient_uid === fm.patient_uid
                            ? 'bg-primary text-white shadow-xs'
                            : 'bg-white text-on-surface border border-purple-200 hover:bg-purple-100'
                        }`}
                      >
                        👤 {fm.full_name} ({fm.relation || 'Self'})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Prescriptions Result List */}
              {lookupSearched && lookupResults.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold text-primary-dark uppercase tracking-wider">
                      Past Prescriptions ({lookupResults.length} records found)
                    </h4>
                    <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Verified from D1 Cloud
                    </span>
                  </div>
                  {lookupResults.map((rx) => {
                    let meds: any[] = [];
                    let tests: any[] = [];
                    try {
                      meds = typeof rx.medications_json === 'string' ? JSON.parse(rx.medications_json) : rx.medications_json || [];
                    } catch {}
                    try {
                      tests = typeof rx.tests_json === 'string' ? JSON.parse(rx.tests_json) : rx.tests_json || [];
                    } catch {}

                    return (
                      <div key={rx.id} className="p-4 rounded-2xl bg-white border border-purple-200 shadow-xs space-y-2.5 hover:border-primary/50 transition-all">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-primary font-mono bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100">{rx.id}</span>
                              <span className="text-xs font-bold text-on-surface-variant font-mono">Serial: {rx.patient_id}</span>
                            </div>
                            <h5 className="text-sm font-bold text-on-surface mt-1">{rx.diagnosis || 'Clinical Consultation'}</h5>
                            <p className="text-[11px] text-on-surface-variant">
                              Consultant: <strong className="text-on-surface">{rx.doctor_name || 'Prof. Dr. Ahmed Shariful Islam'}</strong> • Date: {new Date(rx.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 self-end sm:self-auto">
                            <button
                              onClick={() => setViewingRx(rx)}
                              className="px-3.5 py-2 bg-primary text-white font-bold text-xs rounded-xl hover:bg-primary-hover shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[16px]">visibility</span>
                              <span>View & Download PDF</span>
                            </button>
                          </div>
                        </div>

                        {meds.length > 0 && (
                          <div className="p-3 bg-purple-50/40 rounded-xl text-xs space-y-1.5 border border-purple-100">
                            <span className="text-[10px] font-extrabold text-primary-dark uppercase block">Prescribed Medicines ({meds.length}):</span>
                            <div className="space-y-1">
                              {meds.map((m: any, mi: number) => (
                                <div key={mi} className="flex justify-between items-center text-[11px]">
                                  <span className="font-semibold text-on-surface">{m.brandName || m.name} ({m.strength}) <span className="text-[10px] text-on-surface-variant">[{m.form}]</span></span>
                                  <span className="font-bengali text-primary font-bold">{m.dosage || m.dose} • {m.timing}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {rx.advice && (
                          <div className="p-2.5 bg-surface rounded-xl text-[11px] font-bengali text-on-surface-variant">
                            <strong className="text-primary-dark font-sans text-[10px] block uppercase font-extrabold">Advice (উপদেশ):</strong>
                            {rx.advice}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Full Rx Document Modal Viewer for Download / Print */}
              {viewingRx && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
                  <div className="bg-white max-w-2xl w-full rounded-3xl p-6 shadow-2xl border border-purple-200 max-h-[90vh] overflow-y-auto space-y-4 animate-scale-up">
                    <div className="flex items-center justify-between pb-3 border-b border-purple-100">
                      <div>
                        <span className="text-[10px] uppercase font-extrabold text-primary tracking-wider">Clinical E-Prescription Document</span>
                        <h3 className="text-base font-black text-on-surface">Rx Record: {viewingRx.id}</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => window.print()}
                          className="px-3.5 py-1.5 bg-primary text-white rounded-xl text-xs font-bold flex items-center gap-1 hover:bg-primary-hover shadow-xs cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">print</span>
                          <span>Print / Save PDF</span>
                        </button>
                        <button
                          onClick={() => setViewingRx(null)}
                          className="w-8 h-8 rounded-xl bg-surface hover:bg-purple-100 text-on-surface flex items-center justify-center font-bold"
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    {/* Printable Prescription Layout */}
                    <div className="p-5 border border-purple-200 rounded-2xl bg-white space-y-4 text-xs font-sans">
                      {/* Doctor Letterhead */}
                      <div className="flex justify-between items-start pb-3 border-b-2 border-primary">
                        <div>
                          <h4 className="text-base font-black text-primary-dark font-serif">{viewingRx.doctor_name || 'Prof. Dr. Ahmed Shariful Islam'}</h4>
                          <p className="text-[11px] font-semibold text-on-surface">MBBS, FCPS (Medicine), FRCP (Edinburgh)</p>
                          <p className="text-[10px] text-on-surface-variant">Senior Consultant & Chief Physician • BM&DC Reg: A-42109</p>
                        </div>
                        <div className="text-right text-[10px] text-on-surface-variant">
                          <p className="font-bold text-on-surface text-xs">Central Hospital Chamber (Room 304)</p>
                          <p>House 02, Road 05, Dhanmondi, Dhaka</p>
                          <p className="font-bold text-primary">Hotline: 01788326333</p>
                        </div>
                      </div>

                      {/* Patient Demographic Strip */}
                      <div className="grid grid-cols-4 gap-2 p-2 bg-purple-50/70 rounded-xl border border-purple-100 text-[11px]">
                        <div><span className="text-on-surface-variant">Patient:</span> <strong className="text-on-surface">{viewingRx.patient_name || 'Rahim Uddin'}</strong></div>
                        <div><span className="text-on-surface-variant">Age/Sex:</span> <strong className="text-on-surface">{viewingRx.age || '36 Yrs'}, {viewingRx.gender || 'Male'}</strong></div>
                        <div><span className="text-on-surface-variant">Phone:</span> <strong className="text-on-surface font-mono">{viewingRx.phone}</strong></div>
                        <div><span className="text-on-surface-variant">Date:</span> <strong className="text-on-surface">{new Date(viewingRx.created_at).toLocaleDateString()}</strong></div>
                      </div>

                      {/* Diagnosis & Findings */}
                      <div className="space-y-1">
                        <div className="flex gap-2">
                          <span className="font-black text-primary uppercase">Dx:</span>
                          <strong className="text-on-surface">{viewingRx.diagnosis}</strong>
                        </div>
                        {viewingRx.complaints && (
                          <div className="flex gap-2 text-[11px]">
                            <span className="font-bold text-primary uppercase">C/C:</span>
                            <span className="text-on-surface-variant font-bengali">{viewingRx.complaints}</span>
                          </div>
                        )}
                        {viewingRx.clinical_findings && (
                          <div className="flex gap-2 text-[11px]">
                            <span className="font-bold text-primary uppercase">O/E:</span>
                            <span className="text-on-surface-variant">{viewingRx.clinical_findings}</span>
                          </div>
                        )}
                      </div>

                      {/* Medications */}
                      <div className="space-y-2 pt-2 border-t border-purple-100">
                        <span className="text-2xl font-serif font-black text-primary">℞</span>
                        <div className="space-y-2 pl-3">
                          {(() => {
                            let meds: any[] = [];
                            try {
                              meds = typeof viewingRx.medications_json === 'string' ? JSON.parse(viewingRx.medications_json) : viewingRx.medications_json || [];
                            } catch {}
                            return meds.map((m: any, idx: number) => (
                              <div key={idx} className="pb-1.5 border-b border-purple-50">
                                <div className="flex justify-between font-bold text-xs">
                                  <span>{idx + 1}. {m.brandName || m.name} {m.strength} ({m.form})</span>
                                  <span className="font-medium text-primary-dark">{m.duration}</span>
                                </div>
                                <p className="text-[11px] text-on-surface-variant font-bengali pl-4 mt-0.5">
                                  {m.dosage} — {m.timing} {m.instruction && `(${m.instruction})`}
                                </p>
                              </div>
                            ));
                          })()}
                        </div>
                      </div>

                      {/* Tests & Advice */}
                      <div className="space-y-2 pt-2 border-t border-purple-100">
                        {viewingRx.tests_json && (
                          <div>
                            <strong className="text-primary-dark text-[10px] uppercase block font-extrabold">Investigations:</strong>
                            <p className="text-[11px] text-on-surface-variant">
                              {(() => {
                                try {
                                  const t = JSON.parse(viewingRx.tests_json);
                                  return Array.isArray(t) ? t.join(', ') : viewingRx.tests_json;
                                } catch {
                                  return viewingRx.tests_json;
                                }
                              })()}
                            </p>
                          </div>
                        )}

                        {viewingRx.advice && (
                          <div>
                            <strong className="text-primary-dark text-[10px] uppercase block font-extrabold">Advice (উপদেশ):</strong>
                            <p className="text-[11px] text-on-surface font-bengali leading-relaxed">{viewingRx.advice}</p>
                          </div>
                        )}

                        {viewingRx.follow_up && (
                          <div className="text-[11px]">
                            <strong className="text-primary-dark font-bengali">পরবর্তী সাক্ষাত: </strong>
                            <span className="font-bengali">{viewingRx.follow_up}</span>
                          </div>
                        )}
                      </div>

                      {/* Document Footer */}
                      <div className="pt-4 border-t border-purple-100 flex items-center justify-between text-[10px] text-on-surface-variant">
                        <span>Digital Prescription Verified by Cloudflare D1</span>
                        <span>
                          Technical Partner:{' '}
                          <a
                            href="https://mehediit.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-black text-primary hover:underline"
                          >
                            Mehedi IT Solution
                          </a>{' '}
                          (mehediit.com | Hotline: 01788326333)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {lookupSearched && !activeSerialStatus && lookupResults.length === 0 && (
                <div className="text-center py-8 text-xs text-on-surface-variant bg-purple-50/40 rounded-2xl border border-dashed border-purple-200">
                  No active serial or saved prescription found for "{lookupPhone}". Please check the phone number or contact the chamber desk.
                </div>
              )}
            </div>
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
};

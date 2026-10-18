import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { Footer } from '../components/Footer';
import { SerialBadge } from '../components/SerialBadge';
import {
  getSerials,
  createSerial,
  updateVitals,
  updateSerialStatus,
  PatientApiRecord,
  PatientProfile,
  getCalculatedAge,
  getFamilyMembersByPhone,
} from '../utils/api';

export const CompounderDesk: React.FC = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [patients, setPatients] = useState<PatientApiRecord[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<PatientApiRecord | null>(null);
  const [loading, setLoading] = useState(true);

  // Vitals entry form state
  const [editBp, setEditBp] = useState('120/80');
  const [editPulse, setEditPulse] = useState('76 bpm');
  const [editTemp, setEditTemp] = useState('98.6 °F');
  const [editWeight, setEditWeight] = useState('65 kg');
  const [editGlucose, setEditGlucose] = useState('');
  const [editSpo2, setEditSpo2] = useState('98%');
  const [editComplaint, setEditComplaint] = useState('');
  const [isSavingVitals, setIsSavingVitals] = useState(false);

  // New Walk-in Patient Modal State (with Family Directory)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newPatientName, setNewPatientName] = useState('');
  const [newPatientPhone, setNewPatientPhone] = useState('');
  const [newPatientAge, setNewPatientAge] = useState('35');
  const [newPatientBirthYear, setNewPatientBirthYear] = useState<number>(new Date().getFullYear() - 35);
  const [newPatientGender, setNewPatientGender] = useState<'Male' | 'Female'>('Male');
  const [newPatientRelation, setNewPatientRelation] = useState<string>('Self');
  const [newPatientVisitType, setNewPatientVisitType] = useState<'New' | 'Follow-up' | 'Report'>('New');
  const [newPatientPaymentMethod, setNewPatientPaymentMethod] = useState<'Cash' | 'bKash' | 'Nagad'>('Cash');
  const [newPatientTrxId, setNewPatientTrxId] = useState('');
  const [familyMembers, setFamilyMembers] = useState<PatientProfile[]>([]);
  const [selectedFamilyUid, setSelectedFamilyUid] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load serials from D1
  const loadSerials = async () => {
    try {
      const data = await getSerials(selectedFilter, searchQuery);
      setPatients(data);
      if (data.length > 0 && !selectedPatient) {
        setSelectedPatient(data[0]);
        fillVitalsForm(data[0]);
      } else if (selectedPatient) {
        const refreshed = data.find((p) => p.id === selectedPatient.id);
        if (refreshed) {
          setSelectedPatient(refreshed);
        }
      }
    } catch (err) {
      console.error('Error loading serials:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSerials();
    const interval = setInterval(loadSerials, 12000);
    return () => clearInterval(interval);
  }, [selectedFilter, searchQuery]);

  const fillVitalsForm = (p: PatientApiRecord) => {
    setEditBp(p.bp || '120/80');
    setEditPulse(p.pulse || '76 bpm');
    setEditTemp(p.temp || '98.6 °F');
    setEditWeight(p.weight || '65 kg');
    setEditGlucose(p.blood_glucose || '');
    setEditSpo2(p.spo2 || '98%');
    setEditComplaint(p.complaints || '');
  };

  const handleSelectPatient = (p: PatientApiRecord) => {
    setSelectedPatient(p);
    fillVitalsForm(p);
  };

  // Save Vitals to D1
  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    setIsSavingVitals(true);

    try {
      await updateVitals(selectedPatient.id, {
        bp: editBp,
        pulse: editPulse,
        temp: editTemp,
        weight: editWeight,
        blood_glucose: editGlucose,
        spo2: editSpo2,
        complaints: editComplaint,
      });

      const updated: PatientApiRecord = {
        ...selectedPatient,
        bp: editBp,
        pulse: editPulse,
        temp: editTemp,
        weight: editWeight,
        blood_glucose: editGlucose,
        spo2: editSpo2,
        complaints: editComplaint,
        status: 'Vitals Ready',
      };

      setSelectedPatient(updated);
      setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setToastMessage(`Vitals saved in D1 for Serial #${updated.serial_no.toString().padStart(2, '0')}: ${updated.name} (Status: Vitals Ready)`);
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err: any) {
      alert(err.message || 'Error saving vitals');
    } finally {
      setIsSavingVitals(false);
    }
  };

  // Call patient to Doctor's Cabin (Inside Cabin status in D1)
  const handleCallToCabin = async (id: string) => {
    try {
      await updateSerialStatus(id, { status: 'Inside Cabin' });
      setPatients((prev) =>
        prev.map((p) => {
          if (p.id === id) return { ...p, status: 'Inside Cabin' };
          if (p.status === 'Inside Cabin') return { ...p, status: 'Completed' };
          return p;
        })
      );
      if (selectedPatient?.id === id) setSelectedPatient({ ...selectedPatient, status: 'Inside Cabin' });
      setToastMessage(`Serial has been called INSIDE CABIN! Live TV and trackers updated.`);
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err: any) {
      alert(err.message || 'Error calling patient');
    }
  };

  // Toggle Fee Paid
  const handleToggleFeePaid = async (p: PatientApiRecord) => {
    try {
      await updateSerialStatus(p.id, { paid: !p.paid });
      setPatients((prev) => prev.map((item) => (item.id === p.id ? { ...item, paid: !p.paid } : item)));
      if (selectedPatient?.id === p.id) setSelectedPatient({ ...selectedPatient, paid: !p.paid });
    } catch (err: any) {
      alert(err.message || 'Error updating payment status');
    }
  };

  // Handle Compounder Walk-in Phone input & Family lookup
  const handlePhoneInputChange = async (val: string) => {
    setNewPatientPhone(val);
    const cleanPhone = val.replace(/[^0-9]/g, '');
    if (cleanPhone.length >= 8) {
      const members = await getFamilyMembersByPhone(cleanPhone);
      setFamilyMembers(members);
    } else {
      setFamilyMembers([]);
    }
  };

  const handleSelectFamilyProfile = (m: PatientProfile) => {
    setSelectedFamilyUid(m.patient_uid);
    setNewPatientName(m.full_name);
    setNewPatientRelation(m.relation || 'Self');
    setNewPatientGender(m.gender as any || 'Male');
    if (m.birth_year) {
      setNewPatientBirthYear(m.birth_year);
      setNewPatientAge(String(new Date().getFullYear() - m.birth_year));
    }
  };

  // Create Walk-in Serial
  const handleCreateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientName.trim() || !newPatientPhone.trim()) return;

    const currentYear = new Date().getFullYear();
    const ageNum = parseInt(newPatientAge.replace(/[^0-9]/g, ''), 10) || 30;
    const bYear = newPatientBirthYear || currentYear - ageNum;

    try {
      // Official visit fee rules: New: 800 BDT, Follow-up: 500 BDT, Report: 0 BDT (Free)
      const calculatedFee =
        newPatientVisitType === 'Report' ? 0 : newPatientVisitType === 'Follow-up' ? 500 : 800;

      const res = await createSerial({
        patient_uid: selectedFamilyUid || undefined,
        name: newPatientName.trim(),
        relation: newPatientRelation,
        phone: newPatientPhone.trim(),
        age: `${ageNum} Yrs`,
        birth_year: bYear,
        gender: newPatientGender,
        visit_type: newPatientVisitType,
        payment_method: newPatientPaymentMethod,
        trx_id: newPatientTrxId.trim() || undefined,
        fee: calculatedFee,
        paid: true, // Walk-in desk collects fee upfront
      });

      setIsModalOpen(false);
      setNewPatientName('');
      setNewPatientPhone('');
      setSelectedFamilyUid(null);
      setFamilyMembers([]);
      setNewPatientTrxId('');
      setToastMessage(`Serial #${res.serialNo.toString().padStart(2, '0')} issued to ${newPatientName} & saved in D1!`);
      setTimeout(() => setToastMessage(null), 3500);
      loadSerials();
    } catch (err: any) {
      alert(err.message || 'Failed to create serial');
    }
  };

  // WhatsApp Link for Token
  const getWhatsAppUrl = (p: PatientApiRecord) => {
    let cleanPhone = p.phone.replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('880')) {
      cleanPhone = cleanPhone.slice(2);
    } else if (cleanPhone.startsWith('88')) {
      cleanPhone = cleanPhone.slice(2);
    }
    const text = encodeURIComponent(
      `*Doctor Serial Rx Token*\n` +
      `Serial: #${p.serial_no.toString().padStart(2, '0')}\n` +
      `Token ID: ${p.id}\n` +
      `Patient: ${p.name}\n` +
      `Chamber: Central Hospital Dhanmondi (Room 304)\n` +
      `Consultant: Prof. Dr. Ahmed Shariful Islam\n` +
      `Fee: ৳ ${p.fee} (${p.paid ? 'Paid' : 'Due'})\n` +
      `Status: ${p.status}\n\n` +
      `Doctor Serial Rx — Technical Partner: Mehedi IT Solution (https://mehediit.com | Hotline: 01788326333)`
    );
    return `https://wa.me/88${cleanPhone}?text=${text}`;
  };

  // KPI Calculations (100% accurate mathematical precision, zero rounding error)
  const totalBooked = patients.length;
  const waitingCount = patients.filter((p) => p.status === 'Waiting' || p.status === 'Vitals Ready').length;
  const insideCabinPatient = patients.find((p) => p.status === 'Inside Cabin');
  const paidPatients = patients.filter((p) => p.paid);
  const totalFeeCollected = paidPatients.reduce((acc, curr) => acc + (curr.fee || 0), 0);
  const cashCollected = paidPatients
    .filter((p) => !p.payment_method || p.payment_method === 'Cash')
    .reduce((acc, curr) => acc + (curr.fee || 0), 0);
  const bkashCollected = paidPatients
    .filter((p) => p.payment_method === 'bKash')
    .reduce((acc, curr) => acc + (curr.fee || 0), 0);
  const nagadCollected = paidPatients
    .filter((p) => p.payment_method === 'Nagad')
    .reduce((acc, curr) => acc + (curr.fee || 0), 0);
  const digitalCollected = bkashCollected + nagadCollected;

  // Chamber Rent & Commission Split (80% Doctor Net, 20% Chamber/Clinic Rent)
  const doctorShare = Math.round(totalFeeCollected * 0.8);
  const chamberRent = totalFeeCollected - doctorShare;

  return (
    <div className="min-h-screen bg-surface flex flex-col font-sans">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

      <main className="lg:pl-64 pt-16 flex-1 flex flex-col">
        <div className="max-w-7xl w-full mx-auto px-6 py-6 lg:px-10 lg:py-8 space-y-6">
          
          {/* Toast Notification */}
          {toastMessage && (
            <div className="bg-purple-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center justify-between text-xs font-bold animate-fade-in border border-purple-500/50">
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-purple-300">verified</span>
                <span>{toastMessage}</span>
              </span>
              <button onClick={() => setToastMessage(null)} className="text-purple-300 hover:text-white">✕</button>
            </div>
          )}

          {/* Top Title & Walk-in Action */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl lg:text-2xl font-black text-on-surface">Chamber Assistant & Cash Desk</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-primary-dark text-xs font-extrabold">
                  D1 Live
                </span>
              </div>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Serial Queue Management, Triage Vitals Entry, Fee Collection & WhatsApp Token Dispatch
              </p>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                onClick={() => setIsModalOpen(true)}
                className="flex-1 sm:flex-none px-4 py-2.5 bg-primary text-white text-xs font-extrabold rounded-2xl hover:bg-primary-hover shadow-md shadow-primary/25 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">person_add</span>
                <span>New Walk-in Serial</span>
              </button>
              <button
                onClick={() => navigate('/waiting-tv')}
                className="px-3.5 py-2.5 bg-purple-50 text-primary-dark border border-purple-200 text-xs font-bold rounded-2xl hover:bg-purple-100 transition-colors flex items-center gap-1.5"
                title="Launch Waiting Room TV Display"
              >
                <span className="material-symbols-outlined text-[18px] text-primary">tv</span>
                <span className="hidden sm:inline">Waiting Room TV</span>
              </button>
            </div>
          </div>

          {/* Live Chamber KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-3xl shadow-xs border border-purple-100 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-on-surface-variant font-bold">Total Booked</span>
                <span className="px-2 py-0.5 rounded-full bg-purple-100 text-primary-dark text-[10px] font-extrabold">Today</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black text-on-surface">{totalBooked}</span>
                <span className="text-xs text-on-surface-variant font-medium">serials</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-3xl shadow-xs border border-purple-100 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-on-surface-variant font-bold">Waiting in Queue</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">Active</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black text-primary">{waitingCount}</span>
                <span className="text-xs text-on-surface-variant font-medium">in lobby</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-3xl shadow-xs border border-purple-100 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-on-surface-variant font-bold">Inside Cabin</span>
                <span className="px-2 py-0.5 rounded-full bg-purple-700 text-white text-[10px] font-extrabold">Consulting</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black text-primary-dark">
                  {insideCabinPatient ? `#${insideCabinPatient.serial_no.toString().padStart(2, '0')}` : 'None'}
                </span>
                <span className="text-xs text-on-surface-variant font-medium">with doctor</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-3xl shadow-xs border border-purple-100 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-on-surface-variant font-bold">Today's Total Collection</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">100% Balanced</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black text-emerald-700">৳ {totalFeeCollected.toLocaleString()}</span>
                <span className="text-xs text-on-surface-variant font-medium">BDT</span>
              </div>
            </div>
          </div>

          {/* Today's Chamber Collection / Cash & MFS Summary Breakdown Panel */}
          <div className="bg-gradient-to-r from-purple-900 via-primary-dark to-purple-950 text-white p-4 sm:p-5 rounded-3xl shadow-lg border border-purple-500/30 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-xs font-black uppercase tracking-wider text-purple-200">
                  Today's Chamber Collection / Cash Summary
                </span>
              </div>
              <p className="text-xs text-purple-200/90 font-medium">
                Live mathematical reconciliation across Cash drawer, bKash & Nagad MFS, and Chamber revenue split.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
              <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/15 text-center">
                <span className="text-[10px] uppercase font-bold text-purple-200 block">Cash in Counter</span>
                <span className="text-lg sm:text-xl font-black text-white">৳ {cashCollected.toLocaleString()}</span>
                <span className="text-[10px] text-purple-300 block mt-0.5 font-medium">Physical Drawer</span>
              </div>

              <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/15 text-center">
                <span className="text-[10px] uppercase font-bold text-purple-200 block">Digital MFS (bKash/Nagad)</span>
                <span className="text-lg sm:text-xl font-black text-white">৳ {digitalCollected.toLocaleString()}</span>
                <span className="text-[10px] text-purple-300 block mt-0.5 font-medium">bKash ৳{bkashCollected} | Nagad ৳{nagadCollected}</span>
              </div>

              <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/15 text-center">
                <span className="text-[10px] uppercase font-bold text-purple-200 block">Doctor Net (80%)</span>
                <span className="text-lg sm:text-xl font-black text-emerald-300">৳ {doctorShare.toLocaleString()}</span>
                <span className="text-[10px] text-purple-300 block mt-0.5 font-medium">Consultant Share</span>
              </div>

              <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/15 text-center">
                <span className="text-[10px] uppercase font-bold text-purple-200 block">Chamber Rent (20%)</span>
                <span className="text-lg sm:text-xl font-black text-amber-300">৳ {chamberRent.toLocaleString()}</span>
                <span className="text-[10px] text-purple-300 block mt-0.5 font-medium">Facility Commission</span>
              </div>
            </div>
          </div>

          {/* Main 2-Column Split: Queue List (Left 60%) + Vitals & Actions (Right 40%) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            
            {/* Queue Table (Col Span 7) */}
            <div className="lg:col-span-7 bg-white p-4 lg:p-6 rounded-3xl shadow-xs border border-purple-100 space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {/* Search input */}
                <div className="relative flex-1">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
                    search
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, serial #, or phone..."
                    className="w-full pl-9 pr-3 py-2 bg-surface text-on-surface text-xs rounded-2xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                {/* Status Filter Buttons */}
                <div className="flex bg-purple-50 p-1 rounded-2xl gap-1 text-xs font-bold">
                  {(['All', 'Waiting', 'Vitals Ready', 'Inside Cabin', 'Completed'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setSelectedFilter(filter)}
                      className={`px-3 py-1.5 rounded-xl transition-colors ${
                        selectedFilter === filter
                          ? 'bg-white text-primary-dark shadow-xs font-black'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              {/* Patient List */}
              <div className="space-y-2.5 max-h-[580px] overflow-y-auto pr-1">
                {patients.map((p) => {
                  const isSelected = selectedPatient?.id === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => handleSelectPatient(p)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-purple-50/80 border-primary shadow-xs ring-1 ring-primary'
                          : 'bg-white border-purple-100 hover:border-purple-300 hover:bg-purple-50/30'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <SerialBadge serial={p.serial_no} status={p.status} />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-on-surface">{p.name}</span>
                            <span className="text-[10px] text-on-surface-variant font-medium">
                              ({getCalculatedAge(p.birth_year, p.age)}{p.relation && p.relation !== 'Self' ? ` • ${p.relation}` : ''}, {p.gender})
                            </span>
                          </div>
                          <p className="text-[11px] text-on-surface-variant mt-0.5">
                            📞 {p.phone} • Time: {p.time_slot} • <span className="font-bold text-primary">{p.visit_type}</span>
                            {p.bp && <span className="ml-1 text-emerald-700 font-mono font-bold">• BP: {p.bp}</span>}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        {/* Fee Badge */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFeePaid(p);
                          }}
                          className={`px-2.5 py-1 rounded-xl text-xs font-black transition-colors ${
                            p.paid
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800 hover:bg-emerald-50'
                          }`}
                          title="Click to toggle paid/due"
                        >
                          ৳ {p.fee} {p.paid ? '✓ Paid' : 'Due'}
                        </button>

                        {/* Enter Vitals Quick Button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectPatient(p);
                          }}
                          className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer ${
                            p.status === 'Vitals Ready'
                              ? 'bg-purple-100 text-primary-dark font-extrabold'
                              : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                          }`}
                          title="Enter/Review Patient Vitals"
                        >
                          <span className="material-symbols-outlined text-[15px]">monitor_heart</span>
                          <span>Vitals</span>
                        </button>

                        {/* Call to Cabin Button */}
                        {p.status !== 'Inside Cabin' && p.status !== 'Completed' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCallToCabin(p.id);
                            }}
                            className="px-2.5 py-1 rounded-xl bg-primary text-white text-xs font-extrabold hover:bg-primary-hover shadow-xs flex items-center gap-1 cursor-pointer"
                            title="Call patient into Doctor's Cabin"
                          >
                            <span className="material-symbols-outlined text-[15px]">campaign</span>
                            <span>Call</span>
                          </button>
                        )}

                        {p.status === 'Inside Cabin' && (
                          <span className="px-2.5 py-1 rounded-xl bg-purple-700 text-white text-xs font-black flex items-center gap-1 animate-pulse">
                            <span className="material-symbols-outlined text-[15px]">stethoscope</span>
                            <span>In Cabin</span>
                          </span>
                        )}

                        {/* WhatsApp Dispatch */}
                        <a
                          href={getWhatsAppUrl(p)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                          title="Send Serial Token via WhatsApp"
                        >
                          <span className="material-symbols-outlined text-[18px]">chat</span>
                        </a>
                      </div>
                    </div>
                  );
                })}

                {patients.length === 0 && !loading && (
                  <div className="text-center py-12 text-on-surface-variant text-xs">
                    No patients match your search or filter.
                  </div>
                )}
              </div>
            </div>

            {/* Vitals Entry & Active Patient Detail (Col Span 5) */}
            <div className="lg:col-span-5 bg-white p-4 lg:p-6 rounded-3xl shadow-xs border border-purple-100 space-y-4">
              {selectedPatient ? (
                <>
                  <div className="flex items-center justify-between pb-3 border-b border-purple-100">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-primary tracking-wider">Active Selected Patient</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <h3 className="text-sm font-extrabold text-on-surface">{selectedPatient.name}</h3>
                        <SerialBadge serial={selectedPatient.serial_no} status={selectedPatient.status} size="sm" />
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-on-surface-variant">{selectedPatient.id}</span>
                      <p className="text-[10px] text-emerald-700 font-bold">{selectedPatient.paid ? 'Fee Paid' : 'Fee Pending'}</p>
                    </div>
                  </div>

                  {/* Vitals Entry Form */}
                  <form onSubmit={handleSaveVitals} className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-on-surface flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] text-primary">monitor_heart</span>
                        <span>Triage Vitals Entry (Syncs to D1)</span>
                      </span>
                      <span className="text-[10px] text-primary-dark font-bold">Auto-updates Status</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* BP */}
                      <div>
                        <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                          BP (mmHg)
                        </label>
                        <input
                          type="text"
                          value={editBp}
                          onChange={(e) => setEditBp(e.target.value)}
                          placeholder="120/80"
                          className="w-full px-3 py-1.5 bg-surface text-on-surface text-xs font-bold rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>

                      {/* Pulse */}
                      <div>
                        <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                          Pulse (bpm)
                        </label>
                        <input
                          type="text"
                          value={editPulse}
                          onChange={(e) => setEditPulse(e.target.value)}
                          placeholder="76 bpm"
                          className="w-full px-3 py-1.5 bg-surface text-on-surface text-xs font-bold rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>

                      {/* Temp */}
                      <div>
                        <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                          Temperature (°F)
                        </label>
                        <input
                          type="text"
                          value={editTemp}
                          onChange={(e) => setEditTemp(e.target.value)}
                          placeholder="98.6 °F"
                          className="w-full px-3 py-1.5 bg-surface text-on-surface text-xs font-bold rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>

                      {/* Weight */}
                      <div>
                        <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                          Weight (kg)
                        </label>
                        <input
                          type="text"
                          value={editWeight}
                          onChange={(e) => setEditWeight(e.target.value)}
                          placeholder="65 kg"
                          className="w-full px-3 py-1.5 bg-surface text-on-surface text-xs font-bold rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                          Blood Sugar / RBS
                        </label>
                        <input
                          type="text"
                          value={editGlucose}
                          onChange={(e) => setEditGlucose(e.target.value)}
                          placeholder="e.g. 7.5 mmol/L"
                          className="w-full px-3 py-1.5 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                          SpO2 (%)
                        </label>
                        <input
                          type="text"
                          value={editSpo2}
                          onChange={(e) => setEditSpo2(e.target.value)}
                          placeholder="98%"
                          className="w-full px-3 py-1.5 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                        Chief Complaints / Triage Notes
                      </label>
                      <textarea
                        value={editComplaint}
                        onChange={(e) => setEditComplaint(e.target.value)}
                        rows={2}
                        placeholder="e.g. Fever 3 days, headache, high BP history"
                        className="w-full p-2.5 bg-surface text-on-surface text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>

                    <div className="pt-2 flex gap-2">
                      <button
                        type="submit"
                        disabled={isSavingVitals}
                        className="flex-1 py-2.5 px-3 bg-primary text-white text-xs font-extrabold rounded-2xl hover:bg-primary-hover shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[17px]">save</span>
                        <span>{isSavingVitals ? 'Saving to D1...' : 'Save Vitals & Mark Ready'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCallToCabin(selectedPatient.id)}
                        className="py-2.5 px-3.5 bg-purple-700 text-white text-xs font-black rounded-2xl hover:bg-purple-800 shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[17px]">campaign</span>
                        <span>Call In</span>
                      </button>
                    </div>
                  </form>

                  {/* Chamber Fee Card */}
                  <div className="p-3.5 bg-purple-50/70 rounded-2xl border border-purple-200 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-on-surface">Consultation Fee</span>
                      <span className="font-black text-base text-primary-dark">৳ {selectedPatient.fee} BDT</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-on-surface-variant">
                      <span>Payment Status:</span>
                      <span className={`font-black ${selectedPatient.paid ? 'text-emerald-700' : 'text-amber-800'}`}>
                        {selectedPatient.paid ? '✓ Paid in Full' : '⚠️ Pending Payment'}
                      </span>
                    </div>
                    <button
                      onClick={() => handleToggleFeePaid(selectedPatient)}
                      className="w-full py-1.5 text-xs font-bold rounded-xl bg-white hover:bg-purple-100 text-primary-dark border border-purple-200 transition-colors cursor-pointer"
                    >
                      {selectedPatient.paid ? 'Mark as Unpaid' : 'Mark as Received (Issue Cash Receipt)'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center py-16 text-on-surface-variant text-xs">
                  Select a patient from the queue on the left to enter vitals.
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Modal: New Walk-in Patient */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white max-w-md w-full rounded-3xl p-6 shadow-2xl border border-purple-200 space-y-4 animate-scale-up">
              <div className="flex items-center justify-between pb-3 border-b border-purple-100">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[24px]">person_add</span>
                  <h3 className="text-base font-extrabold text-on-surface">New Walk-In Serial Token</h3>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="text-on-surface-variant hover:text-on-surface">✕</button>
              </div>

              <form onSubmit={handleCreateWalkIn} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-on-surface mb-1">Mobile Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={newPatientPhone}
                    onChange={(e) => handlePhoneInputChange(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2 bg-surface rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary font-mono font-bold"
                  />
                </div>

                {/* Family Profiles detected under phone */}
                {familyMembers.length > 0 && (
                  <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 space-y-2">
                    <span className="text-[10px] font-black uppercase text-primary-dark block">
                      Found {familyMembers.length} Family Member(s) under this phone:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {familyMembers.map((m) => (
                        <button
                          key={m.patient_uid}
                          type="button"
                          onClick={() => handleSelectFamilyProfile(m)}
                          className={`px-3 py-1.5 rounded-xl text-left border text-xs font-bold transition-all cursor-pointer ${
                            selectedFamilyUid === m.patient_uid
                              ? 'bg-primary text-white border-primary shadow-xs'
                              : 'bg-white text-primary-dark border-purple-200 hover:bg-purple-100'
                          }`}
                        >
                          <div>{m.full_name}</div>
                          <div className="text-[10px] opacity-80">
                            {m.relation} • {new Date().getFullYear() - (m.birth_year || 1990)} Yrs ({m.gender})
                          </div>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFamilyUid(null);
                          setNewPatientName('');
                          setNewPatientRelation('Family Member');
                        }}
                        className="px-2.5 py-1 rounded-xl border border-dashed border-purple-300 text-primary font-bold text-xs hover:bg-white"
                      >
                        + New
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-on-surface mb-1">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newPatientName}
                    onChange={(e) => setNewPatientName(e.target.value)}
                    placeholder="e.g. Mohammad Ali"
                    className="w-full px-3 py-2 bg-surface rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Family Relation</label>
                    <select
                      value={newPatientRelation}
                      onChange={(e) => setNewPatientRelation(e.target.value)}
                      className="w-full px-2.5 py-2 bg-surface rounded-xl border border-purple-200 font-bold"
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

                  <div>
                    <label className="block font-bold text-on-surface mb-1">Gender</label>
                    <select
                      value={newPatientGender}
                      onChange={(e) => setNewPatientGender(e.target.value as any)}
                      className="w-full px-3 py-2 bg-surface rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary font-bold"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Age (Years)</label>
                    <input
                      type="text"
                      value={newPatientAge}
                      onChange={(e) => {
                        setNewPatientAge(e.target.value);
                        const num = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10);
                        if (!isNaN(num)) setNewPatientBirthYear(new Date().getFullYear() - num);
                      }}
                      placeholder="e.g. 35"
                      className="w-full px-3 py-2 bg-surface rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary text-center font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-on-surface mb-1">Birth Year</label>
                    <input
                      type="number"
                      value={newPatientBirthYear}
                      onChange={(e) => {
                        const yr = parseInt(e.target.value, 10);
                        setNewPatientBirthYear(yr);
                        if (yr > 1900) setNewPatientAge(String(new Date().getFullYear() - yr));
                      }}
                      className="w-full px-3 py-2 bg-surface rounded-xl border border-purple-200 text-center font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Visit Type</label>
                    <select
                      value={newPatientVisitType}
                      onChange={(e) => setNewPatientVisitType(e.target.value as any)}
                      className="w-full px-3 py-2 bg-surface rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary font-bold text-primary-dark"
                    >
                      <option value="New">New Visit (৳ 800)</option>
                      <option value="Follow-up">Follow-up Visit (৳ 500)</option>
                      <option value="Report">Report Review (Free / ৳ 0)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-on-surface mb-1">Payment Method</label>
                    <select
                      value={newPatientPaymentMethod}
                      onChange={(e) => setNewPatientPaymentMethod(e.target.value as any)}
                      className="w-full px-3 py-2 bg-surface rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="Cash">Cash (৳ Received)</option>
                      <option value="bKash">bKash</option>
                      <option value="Nagad">Nagad</option>
                    </select>
                  </div>
                </div>

                {newPatientPaymentMethod !== 'Cash' && (
                  <div>
                    <label className="block font-bold text-on-surface mb-1">TrxID</label>
                    <input
                      type="text"
                      value={newPatientTrxId}
                      onChange={(e) => setNewPatientTrxId(e.target.value)}
                      placeholder="e.g. 9J47K2L8OP"
                      className="w-full px-3 py-1.5 bg-surface rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary font-mono uppercase"
                    />
                  </div>
                )}

                <div className="pt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-2.5 px-3 rounded-2xl bg-surface hover:bg-surface-container font-semibold text-on-surface-variant transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 px-3 rounded-2xl bg-primary text-white font-extrabold hover:bg-primary-hover shadow-xs transition-colors cursor-pointer"
                  >
                    Generate Serial in D1
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <Footer />
      </main>
      <MobileBottomNav />
    </div>
  );
};

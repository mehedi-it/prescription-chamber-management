import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { Footer } from '../components/Footer';
import {
  initMedicineStore,
  searchMedicinesCached,
  addCustomMedicine,
  parseDosageShorthand,
  parseTimingShorthand,
  parseDurationShorthand,
  MedicineRecord,
} from '../utils/medicineDb';
import {
  getSerials,
  savePrescription,
  createSerial,
  PatientApiRecord,
  PatientProfile,
  AdviceTemplate,
  getCalculatedAge,
  computeBirthYearFromAge,
  getFamilyMembersByPhone,
  getPatientPrescriptionHistory,
  getAdviceTemplatesApi,
  saveAdviceTemplateApi,
  deleteAdviceTemplateApi,
} from '../utils/api';
import {
  STANDARD_DIAGNOSTIC_TESTS,
  DIAGNOSTIC_CATEGORIES,
  DiagnosticTestItem,
} from '../data/diagnosticTests';
import { useAuth } from '../utils/auth';

export interface PrescribedItem {
  id: string;
  brandName: string;
  genericName: string;
  strength: string;
  form: string;
  dosage: string;
  timing: string;
  duration: string;
  instruction: string;
}

// 1-Click Clinical Disease Protocols
const DISEASE_PROTOCOLS = [
  {
    name: 'Dengue Protocol',
    diagnosis: 'Dengue Viral Fever (Warning Phase Triage) [ICD-10: A90]',
    complaints: 'High grade fever 3 days, retro-orbital pain, generalized severe body ache, mild nausea',
    clinicalFindings: 'Flushed facies, BP 115/75 mmHg, Pulse 84 bpm, Temp 101.2 °F, SpO2 99%, No petechiae, Chest clear',
    medicines: [
      { id: 'dp-1', brandName: 'Napa Extend', genericName: 'Paracetamol', strength: '665 mg', form: 'Tab', dosage: '১+০+১ (সকাল ও রাতে)', timing: 'খাবার পরে', duration: '৩ দিন', instruction: 'জ্বর ১০০°F এর বেশি থাকলে খাবেন' },
      { id: 'dp-2', brandName: 'Sergel', genericName: 'Esomeprazole', strength: '20 mg', form: 'Cap', dosage: '১+০+১ (সকাল ও রাতে)', timing: 'খাবার আগে', duration: '১৪ দিন', instruction: 'গ্যাস্ট্রিক সুরক্ষার জন্য' },
      { id: 'dp-3', brandName: 'Oral Saline (ORS)', genericName: 'Electrolyte Salts', strength: '500 ml', form: 'Sachet', dosage: '১ প্যাকেট করে দিনে ৩-৪ বার', timing: 'খাবার পরে', duration: '৫ দিন', instruction: '৫০০ মি.লি. বিশুদ্ধ পানিতে গুলিয়ে খাবেন' },
    ],
    tests: ['CBC with ESR', 'Platelet Count', 'Dengue NS1 Antigen', 'SGPT / ALT', 'Serum Creatinine'],
    advice: 'প্রচুর তরল খাবার (ওরস্যালাইন, ডাবের পানি, স্যুপ) গ্রহণ করুন (কমপক্ষে ৩ লিটার/দিন)। তীব্র পেটে ব্যথা বা রক্তপাত হলে দ্রুত হাসপাতালে ভর্তি হবেন।',
    followUp: 'প্রতিদিন সিবিসি (প্লেটলেট) রিপোর্টসহ চেম্বারে আসবেন',
  },
  {
    name: 'PUD / GERD',
    diagnosis: 'Peptic Ulcer Disease with GERD [ICD-10: K21.9]',
    complaints: 'Severe epigastric burning pain, sour belching, acidity aggravation with spicy food',
    clinicalFindings: 'Epigastric tenderness present, BP 120/80 mmHg, Pulse 76 bpm, Abdomen soft',
    medicines: [
      { id: 'pud-1', brandName: 'Sergel', genericName: 'Esomeprazole', strength: '40 mg', form: 'Cap', dosage: '১+০+০ (সকালে)', timing: 'খাবার আগে', duration: '১৪ দিন', instruction: 'ভরা পেটে খাওয়া নিষেধ' },
      { id: 'pud-2', brandName: 'Gaviscon', genericName: 'Sodium Alginate + Potassium Bicarbonate', strength: 'Suspension', form: 'Susp', dosage: '২ চামচ করে ৩ বার', timing: 'খাবার পরে ও রাতে', duration: '৭ দিন', instruction: 'বুক জ্বালাপোড়ায় কার্যকর' },
      { id: 'pud-3', brandName: 'Alatrol', genericName: 'Cetirizine', strength: '10 mg', form: 'Tab', dosage: '০+০+১ (শুধু রাতে)', timing: 'রাতে খাবার পরে', duration: '৭ দিন', instruction: 'রাতে ঘুমের আগে' },
    ],
    tests: ['Upper GI Endoscopy with Biopsy', 'USG of Whole Abdomen (W/A) with Pelvis', 'Serum Amylase'],
    advice: 'ভাজাপোড়া, অতিরিক্ত তেল-ঝাল-মসলাযুক্ত খাবার ও ধূমপান সম্পূর্ণ বর্জন করুন। রাতে খাওয়ার অন্তত ২ ঘণ্টা পর বিছানায় যাবেন।',
    followUp: '১৪ দিন পর পুনরায় দেখা করবেন',
  },
  {
    name: 'HTN (High BP)',
    diagnosis: 'Primary Essential Hypertension (Stage-1) [ICD-10: I10]',
    complaints: 'Morning occipital headache, neck tightness, occasional vertigo and palpitation',
    clinicalFindings: 'BP 150/95 mmHg, Pulse 78 bpm regular, Temp 98.4 °F, Apex beat normal, S1 S2 heard',
    medicines: [
      { id: 'htn-1', brandName: 'Bizoran', genericName: 'Olmesartan + Amlodipine', strength: '20/5 mg', form: 'Tab', dosage: '১+০+০ (সকালে)', timing: 'সকালে খাবার পরে', duration: 'চলবে', instruction: 'প্রতিদিন একই সময়ে খাবেন' },
      { id: 'htn-2', brandName: 'Calbo D', genericName: 'Calcium + Vit D3', strength: '500 mg', form: 'Tab', dosage: '০+০+১ (শুধু রাতে)', timing: 'রাতে খাবার পরে', duration: '১ মাস', instruction: 'হাড় ও পেশীর সুস্থতায়' },
    ],
    tests: ['Lipid Profile (Fasting: Chol, TG, HDL, LDL)', 'Serum Creatinine', 'ECG (12-Lead Standard)', 'Serum Electrolytes (Na+, K+, Cl-)'],
    advice: 'অতিরিক্ত পাতে কাঁচা লবণ খাওয়া সম্পূর্ণ বর্জন করুন। প্রতিদিন অন্তত ৩০-৪০ মিনিট দ্রুত হাঁটুন। ধূমপান ও মানসিক চাপ পরিহার করুন।',
    followUp: '৩ সপ্তাহ পর ব্লাড প্রেশার চার্টসহ আসবেন',
  },
  {
    name: 'Viral Fever',
    diagnosis: 'Acute Viral Syndrome / URTI [ICD-10: J06.9]',
    complaints: 'Moderate to high fever 3 days, dry cough, runny nose, sore throat, generalized fatigue',
    clinicalFindings: 'Pharynx congested, Temp 101.4 °F, Pulse 86 bpm, Chest clear bilaterally',
    medicines: [
      { id: 'vf-1', brandName: 'Napa Extend', genericName: 'Paracetamol', strength: '665 mg', form: 'Tab', dosage: '১+০+১ (সকাল ও রাতে)', timing: 'খাবার পরে', duration: '৫ দিন', instruction: 'জ্বর বা শরীর ব্যথায় সেব্য' },
      { id: 'vf-2', brandName: 'Fexo', genericName: 'Fexofenadine', strength: '120 mg', form: 'Tab', dosage: '০+০+১ (শুধু রাতে)', timing: 'রাতে খাবার পরে', duration: '৭ দিন', instruction: 'সর্দি বা নাক বন্ধের জন্য' },
      { id: 'vf-3', brandName: 'Tusca', genericName: 'Dextromethorphan + Guaiphenesin', strength: 'Syrup', form: 'Syr', dosage: '২ চামচ করে ৩ বার', timing: 'খাবার পরে', duration: '৭ দিন', instruction: 'কাশি উপশমে' },
    ],
    tests: ['CBC with ESR', 'Urine Routine & Microscopic Exam (Urine R/M/E)'],
    advice: 'কুসুম গরম পানি দিয়ে নিয়মিত গড়গড়া করবেন। পর্যাপ্ত বিশুদ্ধ পানি ও পুষ্টিকর খাবার গ্রহণ করুন। ভারী কাজ থেকে বিরত থেকে বিশ্রাম নিন।',
    followUp: '৫ দিন পর রিপোর্টসহ প্রয়োজনে দেখা করবেন',
  },
];

// Standard Bangla Advice Options (Noto Serif Bengali)
const BANGLA_ADVICE_OPTIONS = [
  'প্রচুর বিশুদ্ধ পানি ও তরল খাবার (ওরস্যালাইন, ডাবের পানি, স্যুপ) গ্রহণ করুন (কমপক্ষে ৩ লিটার/দিন)',
  'ভাজাপোড়া, অতিরিক্ত তেল-ঝাল-মসলাযুক্ত খাবার ও ধূমপান সম্পূর্ণ বর্জন করুন',
  'পাতে অতিরিক্ত কাঁচা লবণ খাওয়া সম্পূর্ণ নিষেধ',
  'ধূমপান, জর্দা ও তামাকজাত দ্রব্য সম্পূর্ণ পরিহার করুন',
  'কুসুম গরম পানি দিয়ে দিনে ২-৩ বার নিয়ম করে গড়গড়া করুন',
  'প্রতিদিন অন্তত ৩০-৪০ মিনিট নিয়ম করে দ্রুত হাঁটাহাঁটি করুন',
  'রাতে খাওয়ার অন্তত ২ ঘণ্টা পর ঘুমাবেন এবং পর্যাপ্ত বিশ্রাম নিন',
];

// ICD-10 Quick Presets
const ICD10_PRESETS = [
  { code: 'A90', label: 'Dengue', full: 'Dengue Viral Fever [ICD-10: A90]' },
  { code: 'K21.9', label: 'GERD / PUD', full: 'Peptic Ulcer Disease with GERD [ICD-10: K21.9]' },
  { code: 'I10', label: 'Hypertension', full: 'Primary Essential Hypertension [ICD-10: I10]' },
  { code: 'J06.9', label: 'Viral Fever', full: 'Acute Upper Respiratory Tract Infection [ICD-10: J06.9]' },
  { code: 'E11', label: 'Diabetes', full: 'Type 2 Diabetes Mellitus [ICD-10: E11]' },
  { code: 'M25.5', label: 'Joint Pain', full: 'Arthralgia / Generalized Joint Pain [ICD-10: M25.5]' },
];

// Common Chief Complaints Chips
const CHIEF_COMPLAINT_CHIPS = [
  'High fever (তীব্র জ্বর)',
  'Dry cough (শুকনো কাশি)',
  'Headache (মাথাব্যথা)',
  'Epigastric burning (বুক জ্বালাপোড়া)',
  'Body ache (শরীর ব্যথা)',
  'Weakness (দুর্বলতা)',
  'Throat pain (গলা ব্যথা)',
  'Vertigo (মাথা ঘোরা)',
];

export const PrescriptionBuilder: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Active Patient & Queue
  const [patients, setPatients] = useState<PatientApiRecord[]>([]);
  const [activePatientIndex, setActivePatientIndex] = useState(0);
  const [patientSearchTerm, setPatientSearchTerm] = useState('');
  const [queueFilter, setQueueFilter] = useState<'active' | 'all' | 'completed'>('active');

  const currentPatient = patients[activePatientIndex] || null;

  // Medicine Store & Search State
  const [dbMedicineCount, setDbMedicineCount] = useState(28540);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<MedicineRecord[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Clinical Prescription State
  const [complaints, setComplaints] = useState('High grade fever 3 days, dry cough, generalized body ache');
  const [clinicalFindings, setClinicalFindings] = useState('BP 120/80 mmHg, Pulse 78 bpm, Temp 99.2 °F. Chest clear bilaterally, S1 S2 heard.');
  const [diagnosis, setDiagnosis] = useState('Acute Upper Respiratory Tract Infection (Viral) [ICD-10: J06.9]');
  const [prescribedMeds, setPrescribedMeds] = useState<PrescribedItem[]>([
    {
      id: 'rx-1',
      brandName: 'Napa Extend',
      genericName: 'Paracetamol',
      strength: '665 mg',
      form: 'Tab',
      dosage: '১+০+১ (সকাল ও রাতে)',
      timing: 'খাবার পরে',
      duration: '৫ দিন',
      instruction: 'জ্বর বা শরীর ব্যথায় খাবেন',
    },
    {
      id: 'rx-2',
      brandName: 'Fexo',
      genericName: 'Fexofenadine',
      strength: '120 mg',
      form: 'Tab',
      dosage: '০+০+১ (শুধু রাতে)',
      timing: 'রাতে খাবার পরে',
      duration: '৭ দিন',
      instruction: 'সর্দি বা নাক বন্ধের জন্য',
    },
    {
      id: 'rx-3',
      brandName: 'Sergel',
      genericName: 'Esomeprazole',
      strength: '20 mg',
      form: 'Cap',
      dosage: '১+০+১ (সকাল ও রাতে)',
      timing: 'খাবার আগে',
      duration: '১৪ দিন',
      instruction: 'গ্যাস্ট্রিকের জন্য ভরা পেটে খাবেন না',
    },
  ]);

  // 120+ Diagnostic Tests State
  const [selectedTests, setSelectedTests] = useState<string[]>(['CBC with ESR', 'Serum Creatinine']);
  const [testSearchTerm, setTestSearchTerm] = useState('');
  const [selectedTestCategory, setSelectedTestCategory] = useState<string>('All');
  const [customTestInput, setCustomTestInput] = useState('');

  // Bangla & English Advice State + Saved Templates
  const [selectedAdviceList, setSelectedAdviceList] = useState<string[]>([
    BANGLA_ADVICE_OPTIONS[0],
    BANGLA_ADVICE_OPTIONS[1],
  ]);
  const [customAdviceText, setCustomAdviceText] = useState('কুসুম গরম পানি দিয়ে নিয়মিত গড়গড়া করবেন। পর্যাপ্ত বিশ্রাম নিন।');
  const [savedAdviceTemplates, setSavedAdviceTemplates] = useState<AdviceTemplate[]>([]);
  const [newTemplateInput, setNewTemplateInput] = useState('');
  const [newAdviceInput, setNewAdviceInput] = useState('');
  const [followUp, setFollowUp] = useState('৭ দিন পর রিপোর্টসহ সাক্ষাত করবেন');

  // Past Prescriptions History State
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [pastPrescriptions, setPastPrescriptions] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [viewingHistoricalRx, setViewingHistoricalRx] = useState<any | null>(null);

  // Modals & UI States
  const [isSaving, setIsSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [savedPrescriptionId, setSavedPrescriptionId] = useState<string | null>(null);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [customMedModalOpen, setCustomMedModalOpen] = useState(false);
  const [quickWalkinOpen, setQuickWalkinOpen] = useState(false);

  // Custom Medicine Form State
  const [customMed, setCustomMed] = useState({
    brandName: '',
    genericName: '',
    strength: '500 mg',
    form: 'Tab',
    dosage: '১+০+১',
    timing: 'খাবার পরে',
    duration: '৭ দিন',
    instruction: 'নিয়মিত সেব্য',
  });

  // Quick Walk-in Form State (Family Directory & Dynamic Age)
  const [walkinName, setWalkinName] = useState('');
  const [walkinPhone, setWalkinPhone] = useState('');
  const [walkinAge, setWalkinAge] = useState('35');
  const [walkinBirthYear, setWalkinBirthYear] = useState<number>(new Date().getFullYear() - 35);
  const [walkinGender, setWalkinGender] = useState('Male');
  const [walkinRelation, setWalkinRelation] = useState('Self');
  const [walkinVisitType, setWalkinVisitType] = useState('New');
  const [walkinFamilyMembers, setWalkinFamilyMembers] = useState<PatientProfile[]>([]);
  const [selectedFamilyMemberUid, setSelectedFamilyMemberUid] = useState<string | null>(null);

  // Print Margins from localStorage
  const marginTop = Number(localStorage.getItem('rx_margin_top')) || 25;
  const marginLeft = Number(localStorage.getItem('rx_margin_left')) || 20;
  const marginRight = Number(localStorage.getItem('rx_margin_right')) || 20;
  const marginBottom = Number(localStorage.getItem('rx_margin_bottom')) || 20;
  const isPrePrintedPad = localStorage.getItem('rx_pad_mode') === 'true';

  // Load IndexedDB Medicines on Mount
  useEffect(() => {
    initMedicineStore().then((meds) => {
      setDbMedicineCount(meds.length || 28540);
    });
    // Load reusable advice templates
    getAdviceTemplatesApi().then((templates) => {
      setSavedAdviceTemplates(templates);
    });
  }, []);

  // Close search dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Dynamic Medicine Search
  useEffect(() => {
    if (searchTerm.trim().length > 0) {
      const results = searchMedicinesCached(searchTerm, 12);
      setSearchResults(results);
      setIsDropdownOpen(true);
    } else {
      setSearchResults([]);
      setIsDropdownOpen(false);
    }
  }, [searchTerm]);

  // Load Patient Queue from D1
  const refreshQueue = async (preferId?: string) => {
    try {
      const list = await getSerials();
      if (list && list.length > 0) {
        setPatients(list);
        if (preferId) {
          const idx = list.findIndex((p) => p.id === preferId);
          if (idx !== -1) {
            selectPatient(idx, list);
            return;
          }
        }
        const targetIdx = list.findIndex(
          (p) => p.status === 'Inside Cabin' || p.status === 'Vitals Ready'
        );
        selectPatient(targetIdx !== -1 ? targetIdx : 0, list);
      }
    } catch (err) {
      console.warn('Queue refresh error:', err);
    }
  };

  useEffect(() => {
    refreshQueue();
  }, []);

  // Select Patient & Auto-load Vitals & History
  const selectPatient = (idx: number, patientList?: PatientApiRecord[]) => {
    const list = patientList || patients;
    if (!list || list.length === 0 || !list[idx]) return;
    setActivePatientIndex(idx);
    const p = list[idx];

    if (p.complaints) {
      setComplaints(p.complaints);
    }

    const vitalsParts: string[] = [];
    if (p.bp) vitalsParts.push(`BP: ${p.bp} mmHg`);
    if (p.pulse) vitalsParts.push(`Pulse: ${p.pulse}`);
    if (p.temp) vitalsParts.push(`Temp: ${p.temp}`);
    if (p.weight) vitalsParts.push(`Weight: ${p.weight}`);
    if (p.spo2) vitalsParts.push(`SpO2: ${p.spo2}`);
    if (p.blood_glucose) vitalsParts.push(`RBS: ${p.blood_glucose}`);

    if (vitalsParts.length > 0) {
      setClinicalFindings(`${vitalsParts.join(', ')}. Chest clear bilaterally, S1 S2 heard.`);
    }

    // Auto-fetch prescription history count
    fetchPatientHistory(p);

    const calculatedAge = getCalculatedAge(p.birth_year, p.age);
    setToastMsg(`Selected #${p.serial_no.toString().padStart(2, '0')}: ${p.name} (${calculatedAge})`);
    setTimeout(() => setToastMsg(null), 2500);
  };

  // Fetch Patient History
  const fetchPatientHistory = async (patient: PatientApiRecord) => {
    setLoadingHistory(true);
    try {
      const history = await getPatientPrescriptionHistory({
        patient_uid: patient.patient_uid,
        phone: patient.phone,
        patient_id: patient.id,
      });
      setPastPrescriptions(history);
    } catch (e) {
      console.warn('Failed to load patient history:', e);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Copy past prescription into current workspace with 1 click
  const handleCopyToCurrentRx = (pastRx: any) => {
    if (pastRx.medications && pastRx.medications.length > 0) {
      setPrescribedMeds(
        pastRx.medications.map((m: any, i: number) => ({
          ...m,
          id: `rx-${Date.now()}-${i}`,
        }))
      );
    }
    if (pastRx.tests && pastRx.tests.length > 0) {
      setSelectedTests(pastRx.tests);
    }
    if (pastRx.diagnosis) {
      setDiagnosis(pastRx.diagnosis);
    }
    if (pastRx.complaints) {
      setComplaints(pastRx.complaints);
    }
    if (pastRx.advice) {
      setCustomAdviceText(pastRx.advice);
    }
    if (pastRx.follow_up) {
      setFollowUp(pastRx.follow_up);
    }
    setHistoryDrawerOpen(false);
    setToastMsg('Past prescription copied to current workspace!');
    setTimeout(() => setToastMsg(null), 3000);
  };

  // View / Print Past Prescription
  const handleViewHistoricalRx = (rx: any) => {
    setViewingHistoricalRx(rx);
    setPrintPreviewOpen(true);
  };

  // Handle Walk-in Phone Input & Family Lookup
  const handleWalkinPhoneChange = async (val: string) => {
    setWalkinPhone(val);
    const cleanPhone = val.replace(/[^0-9]/g, '');
    if (cleanPhone.length >= 8) {
      const members = await getFamilyMembersByPhone(cleanPhone);
      setWalkinFamilyMembers(members);
    } else {
      setWalkinFamilyMembers([]);
    }
  };

  // Select existing family member card in walkin modal
  const handleSelectFamilyMember = (m: PatientProfile) => {
    setSelectedFamilyMemberUid(m.patient_uid);
    setWalkinName(m.full_name);
    setWalkinRelation(m.relation || 'Self');
    setWalkinGender(m.gender || 'Male');
    if (m.birth_year) {
      setWalkinBirthYear(m.birth_year);
      const computedAge = new Date().getFullYear() - m.birth_year;
      setWalkinAge(String(computedAge));
    }
  };

  // Handle Walk-in Age Change & Dynamic birth_year calculation
  const handleWalkinAgeChange = (val: string) => {
    setWalkinAge(val);
    const num = parseInt(val.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(num) && num >= 0) {
      setWalkinBirthYear(new Date().getFullYear() - num);
    }
  };

  // Add Medicine from IndexedDB Search
  const handleAddMedicineFromDb = (med: MedicineRecord) => {
    const newItem: PrescribedItem = {
      id: `rx-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      brandName: med.brandName || med.brand || 'Medicine',
      genericName: med.genericName || med.generic || '',
      strength: med.strength || '',
      form: med.form || 'Tab',
      dosage: med.defaultDose || '১+০+১ (সকাল ও রাতে)',
      timing: med.defaultTiming || 'খাবার পরে',
      duration: med.defaultDuration || '৭ দিন',
      instruction: 'নিয়মিত সেব্য',
    };
    setPrescribedMeds((prev) => [...prev, newItem]);
    setSearchTerm('');
    setIsDropdownOpen(false);
    setToastMsg(`Added ${newItem.brandName} ${newItem.strength}`);
    setTimeout(() => setToastMsg(null), 2000);
  };

  // Trigger Custom Medicine Creation
  const handleStartCustomMedicine = (nameToUse?: string) => {
    const brand = nameToUse || searchTerm.trim();
    setCustomMed({
      brandName: brand,
      genericName: '',
      strength: '500 mg',
      form: 'Tab',
      dosage: '১+০+১',
      timing: 'খাবার পরে',
      duration: '৭ দিন',
      instruction: 'নিয়মিত সেব্য',
    });
    setCustomMedModalOpen(true);
    setIsDropdownOpen(false);
  };

  // Prescribe Custom Medicine
  const handleSaveCustomMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMed.brandName.trim()) return;

    const brand = customMed.brandName.trim();
    const strength = customMed.strength.trim() || 'Standard';
    const form = customMed.form;
    const generic = customMed.genericName.trim() || 'Custom Formulation';

    const newItem: PrescribedItem = {
      id: `rx-custom-${Date.now()}`,
      brandName: brand,
      genericName: generic,
      strength,
      form,
      dosage: parseDosageShorthand(customMed.dosage),
      timing: parseTimingShorthand(customMed.timing),
      duration: parseDurationShorthand(customMed.duration),
      instruction: customMed.instruction.trim() || 'নিয়মিত সেব্য',
    };

    setPrescribedMeds((prev) => [...prev, newItem]);
    setCustomMedModalOpen(false);
    setSearchTerm('');

    try {
      await addCustomMedicine({
        brandName: brand,
        brand,
        genericName: generic,
        generic,
        strength,
        form,
        company: 'Custom Prescribed',
      });
      setDbMedicineCount((c) => c + 1);
    } catch (err) {
      console.warn('Failed to cache custom medicine:', err);
    }

    setToastMsg(`Prescribed Custom Medicine: ${brand} (${form} ${strength})`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Handle Search Input Keydown
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (searchResults.length > 0 && searchResults[0].brandName.toLowerCase() === searchTerm.trim().toLowerCase()) {
        handleAddMedicineFromDb(searchResults[0]);
      } else {
        handleStartCustomMedicine(searchTerm);
      }
    }
  };

  // Remove Prescribed Medicine
  const handleRemoveMedicine = (id: string) => {
    setPrescribedMeds((prev) => prev.filter((m) => m.id !== id));
  };

  // Update Dosage
  const handleDosageChange = (id: string, rawVal: string) => {
    const parsed = parseDosageShorthand(rawVal);
    setPrescribedMeds((prev) =>
      prev.map((m) => (m.id === id ? { ...m, dosage: parsed } : m))
    );
  };

  // Update Timing
  const handleTimingChange = (id: string, rawVal: string) => {
    const parsed = parseTimingShorthand(rawVal);
    setPrescribedMeds((prev) =>
      prev.map((m) => (m.id === id ? { ...m, timing: parsed } : m))
    );
  };

  // Update Duration
  const handleDurationChange = (id: string, rawVal: string) => {
    const parsed = parseDurationShorthand(rawVal);
    setPrescribedMeds((prev) =>
      prev.map((m) => (m.id === id ? { ...m, duration: parsed } : m))
    );
  };

  // Update Special Instruction
  const handleInstructionChange = (id: string, val: string) => {
    setPrescribedMeds((prev) =>
      prev.map((m) => (m.id === id ? { ...m, instruction: val } : m))
    );
  };

  // Add Chief Complaint Chip
  const handleAddComplaintChip = (chipText: string) => {
    if (!complaints.trim()) {
      setComplaints(chipText);
    } else if (!complaints.includes(chipText)) {
      setComplaints(`${complaints}, ${chipText}`);
    }
  };

  // Select ICD-10 Preset
  const handleSelectIcdPreset = (preset: typeof ICD10_PRESETS[0]) => {
    setDiagnosis(preset.full);
    setToastMsg(`ICD-10 [${preset.code}] ${preset.label} selected`);
    setTimeout(() => setToastMsg(null), 2000);
  };

  // Apply 1-Click Disease Protocol
  const handleApplyProtocol = (proto: typeof DISEASE_PROTOCOLS[0]) => {
    setDiagnosis(proto.diagnosis);
    setComplaints(proto.complaints);
    setClinicalFindings(proto.clinicalFindings);
    setPrescribedMeds(proto.medicines.map((m) => ({ ...m, id: `rx-${Date.now()}-${m.id}` })));
    setSelectedTests([...proto.tests]);
    setCustomAdviceText(proto.advice);
    setFollowUp(proto.followUp);
    setToastMsg(`Applied "${proto.name}" Protocol`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Toggle Diagnostic Test
  const handleToggleTest = (testName: string) => {
    if (selectedTests.includes(testName)) {
      setSelectedTests((prev) => prev.filter((t) => t !== testName));
    } else {
      setSelectedTests((prev) => [...prev, testName]);
    }
  };

  // Add Custom Test
  const handleAddCustomTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTestInput.trim()) return;
    const test = customTestInput.trim();
    if (!selectedTests.includes(test)) {
      setSelectedTests((prev) => [...prev, test]);
    }
    setCustomTestInput('');
  };

  // Toggle Bangla Advice Checkbox
  const handleToggleAdvice = (adv: string) => {
    if (selectedAdviceList.includes(adv)) {
      setSelectedAdviceList((prev) => prev.filter((a) => a !== adv));
    } else {
      setSelectedAdviceList((prev) => [...prev, adv]);
    }
  };

  // Add Custom Advice directly to current Rx
  const handleAddCustomAdviceToRx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdviceInput.trim()) return;
    const text = newAdviceInput.trim();
    if (!customAdviceText.includes(text)) {
      setCustomAdviceText((prev) => (prev ? `${prev} • ${text}` : text));
      setToastMsg('Added custom advice to prescription');
      setTimeout(() => setToastMsg(null), 2000);
    }
    setNewAdviceInput('');
  };

  // Save Custom Advice as Reusable Template
  const handleSaveAsReusableAdvice = async () => {
    if (!newAdviceInput.trim()) return;
    const text = newAdviceInput.trim();
    const created = await saveAdviceTemplateApi(text);
    if (created) {
      setSavedAdviceTemplates((prev) => [created, ...prev]);
      if (!customAdviceText.includes(text)) {
        setCustomAdviceText((prev) => (prev ? `${prev} • ${text}` : text));
      }
      setToastMsg('Saved as reusable advice preset!');
      setTimeout(() => setToastMsg(null), 2500);
      setNewAdviceInput('');
    }
  };

  // Delete Reusable Advice Template
  const handleDeleteAdviceTemplate = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteAdviceTemplateApi(id);
    setSavedAdviceTemplates((prev) => prev.filter((t) => t.id !== id));
  };

  // Full Compiled Advice Text
  const getCompiledAdvice = () => {
    const list = [...selectedAdviceList];
    if (customAdviceText.trim()) {
      list.push(customAdviceText.trim());
    }
    return list.join(' • ');
  };

  // Create Quick Walk-in Patient with Family Directory & Dynamic Age
  const handleCreateQuickWalkin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkinName.trim() || !walkinPhone.trim()) return;

    const currentYear = new Date().getFullYear();
    const ageNum = parseInt(walkinAge.replace(/[^0-9]/g, ''), 10) || 30;
    const bYear = walkinBirthYear || currentYear - ageNum;

    try {
      const res = await createSerial({
        patient_uid: selectedFamilyMemberUid || undefined,
        name: walkinName.trim(),
        relation: walkinRelation,
        phone: walkinPhone.trim(),
        age: `${ageNum} Yrs`,
        birth_year: bYear,
        gender: walkinGender,
        visit_type: walkinVisitType,
        fee: walkinVisitType === 'Report' ? 0 : walkinVisitType === 'Follow-up' ? 500 : 800,
        paid: true,
      });

      setQuickWalkinOpen(false);
      setWalkinName('');
      setWalkinPhone('');
      setSelectedFamilyMemberUid(null);
      setWalkinFamilyMembers([]);
      setToastMsg(`Registered #${res.serialNo.toString().padStart(2, '0')}: ${res.patient?.name || walkinName}`);
      setTimeout(() => setToastMsg(null), 3500);
      await refreshQueue(res.id);
    } catch (err: any) {
      alert(err.message || 'Failed to create patient');
    }
  };

  // Next Patient in Queue
  const handleNextPatient = () => {
    if (patients.length === 0) return;
    const nextIdx = (activePatientIndex + 1) % patients.length;
    selectPatient(nextIdx);
  };

  // Save Prescription to D1
  const handleSaveRx = async () => {
    const patientId = currentPatient?.id || `RX-${new Date().getFullYear()}-WALKIN-${Date.now()}`;
    const patientName = currentPatient?.name || 'Walk-in Patient';
    const patientPhone = currentPatient?.phone || '01711000000';
    const doctorName = user?.full_name || 'Prof. Dr. Ahmed Shariful Islam';

    setIsSaving(true);
    try {
      const res = await savePrescription({
        patient_id: patientId,
        patient_uid: currentPatient?.patient_uid,
        patient_name: patientName,
        phone: patientPhone,
        doctor_name: doctorName,
        diagnosis,
        complaints,
        clinical_findings: clinicalFindings,
        medications: prescribedMeds,
        tests: selectedTests,
        advice: getCompiledAdvice(),
        follow_up: followUp,
      });

      setSavedPrescriptionId(res.prescription_id);

      if (currentPatient) {
        setPatients((prev) =>
          prev.map((p) => (p.id === currentPatient.id ? { ...p, status: 'Completed' } : p))
        );
      }

      // Re-fetch patient history to include the new prescription
      fetchPatientHistory(currentPatient || ({ id: patientId, phone: patientPhone } as any));

      setToastMsg(`Prescription saved to Cloudflare D1! Record ID: ${res.prescription_id}`);
      setTimeout(() => setToastMsg(null), 5000);
    } catch (err: any) {
      alert(err.message || 'Failed to save prescription');
    } finally {
      setIsSaving(false);
    }
  };

  // WhatsApp Share URL
  const getWhatsAppRxUrl = () => {
    if (!currentPatient) return '#';
    let cleanPhone = currentPatient.phone.replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('880')) cleanPhone = cleanPhone.slice(2);
    else if (cleanPhone.startsWith('88')) cleanPhone = cleanPhone.slice(2);

    const medsText = prescribedMeds
      .map((m, idx) => `${idx + 1}. ${m.brandName} ${m.strength} (${m.dosage} - ${m.timing}) - ${m.duration}`)
      .join('\n');

    const text = encodeURIComponent(
      `*Doctor Serial Rx — E-Prescription*\n` +
      `Patient: ${currentPatient.name} (Serial #${currentPatient.serial_no.toString().padStart(2, '0')})\n` +
      `Age/Sex: ${getCalculatedAge(currentPatient.birth_year, currentPatient.age)}, ${currentPatient.gender}\n` +
      `Diagnosis: ${diagnosis}\n\n` +
      `*℞ Medications:*\n${medsText}\n\n` +
      `*Investigations Ordered:*\n${selectedTests.join(', ')}\n\n` +
      `*Advice:* ${getCompiledAdvice()}\n` +
      `*Follow-up:* ${followUp}\n\n` +
      `Consultant: ${user?.full_name || 'Prof. Dr. Ahmed Shariful Islam'}\n` +
      `Chamber: Central Hospital Dhanmondi (Room 304)\n` +
      `Technical Partner: Mehedi IT Solution (https://mehediit.com | Hotline: 01788326333)`
    );
    return `https://wa.me/88${cleanPhone}?text=${text}`;
  };

  // Filtered 120+ Diagnostic Tests by Category & Search
  const filteredDiagnosticTests = STANDARD_DIAGNOSTIC_TESTS.filter((t) => {
    const matchesCategory = selectedTestCategory === 'All' || t.category === selectedTestCategory;
    const matchesSearch = !testSearchTerm.trim() || t.name.toLowerCase().includes(testSearchTerm.trim().toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-slate-50/70 flex flex-col font-sans">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} drugCount={dbMedicineCount} />

      {/* Main Spacious Content */}
      <main className="lg:pl-64 pt-16 flex-1 flex flex-col">
        <div className="max-w-7xl w-full mx-auto px-6 py-6 lg:px-10 lg:py-8 space-y-6">

          {/* Toast Notification */}
          {toastMsg && (
            <div className="bg-purple-900 text-white px-5 py-3.5 rounded-2xl shadow-xl flex items-center justify-between text-xs font-bold animate-fade-in border border-purple-500/50">
              <span className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[20px] text-purple-300">check_circle</span>
                <span>{toastMsg}</span>
              </span>
              <button onClick={() => setToastMsg(null)} className="text-purple-300 hover:text-white ml-4 font-bold">✕</button>
            </div>
          )}

          {/* Saved Prescription D1 Success Banner */}
          {savedPrescriptionId && (
            <div className="bg-emerald-50 border border-emerald-300 p-5 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
                  <span className="material-symbols-outlined text-[24px]">verified</span>
                </div>
                <div>
                  <h4 className="text-sm font-black text-emerald-950">Prescription Persisted in Cloudflare D1!</h4>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Rx ID: <code className="bg-white px-2 py-0.5 rounded font-mono font-bold text-emerald-900">{savedPrescriptionId}</code> • Status updated to <span className="font-bold">Completed</span>.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => {
                    setViewingHistoricalRx(null);
                    setPrintPreviewOpen(true);
                  }}
                  className="px-4 py-2 bg-emerald-700 text-white text-xs font-bold rounded-xl hover:bg-emerald-800 transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px]">print</span>
                  <span>View / Print PDF</span>
                </button>
                <button
                  onClick={() => setSavedPrescriptionId(null)}
                  className="text-emerald-700 hover:text-emerald-950 text-xs font-bold px-2 py-1 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* SLIM TOP PATIENT BAR */}
          <section className="bg-white rounded-3xl border border-purple-100 shadow-sm p-4 sm:p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            
            {/* Active Patient Details Pill with Dynamic Age Calculation */}
            <div className="flex items-center gap-3.5 flex-wrap">
              <div className="flex items-center gap-2.5 bg-purple-50 px-3.5 py-2 rounded-2xl border border-purple-200">
                <span className="w-8 h-8 rounded-xl bg-primary text-white flex items-center justify-center font-black text-xs shadow-xs">
                  #{currentPatient ? currentPatient.serial_no.toString().padStart(2, '0') : '01'}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-on-surface">
                      {currentPatient ? currentPatient.name : 'Walk-in Patient'}
                    </h3>
                    {currentPatient?.relation && currentPatient.relation !== 'Self' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-100 text-indigo-900">
                        {currentPatient.relation}
                      </span>
                    )}
                    <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-purple-100 text-primary-dark">
                      {currentPatient?.visit_type || 'New Visit'}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold uppercase ${
                      currentPatient?.status === 'Inside Cabin' ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                      currentPatient?.status === 'Vitals Ready' ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' :
                      currentPatient?.status === 'Completed' ? 'bg-slate-100 text-slate-700' :
                      'bg-purple-100 text-purple-900'
                    }`}>
                      {currentPatient?.status || 'Waiting'}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                    {/* Auto-updating dynamic age calculated from birth_year */}
                    <span className="font-bold text-on-surface">
                      {getCalculatedAge(currentPatient?.birth_year, currentPatient?.age)}
                    </span>
                    {currentPatient?.birth_year ? ` (Born ${currentPatient.birth_year})` : ''} • {currentPatient?.gender || 'Male'} • Phone: <span className="font-mono font-bold text-on-surface">{currentPatient?.phone || '01711000000'}</span>
                  </p>
                </div>
              </div>

              {/* Patient History Button with Count Badge */}
              <button
                onClick={() => setHistoryDrawerOpen(true)}
                className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-extrabold text-xs rounded-2xl border border-indigo-200 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="View past prescriptions and medical history"
              >
                <span className="material-symbols-outlined text-[17px] text-indigo-600">history_edu</span>
                <span>Past Rx History</span>
                <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold">
                  {pastPrescriptions.length}
                </span>
              </button>

              {/* Next Patient Button */}
              <button
                onClick={handleNextPatient}
                className="px-4 py-2 bg-purple-100 hover:bg-purple-200 text-primary-dark font-extrabold text-xs rounded-2xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="Advance to next waiting patient"
              >
                <span>Next Patient</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </div>

            {/* Right Tools: Patient Search & Walk-in */}
            <div className="flex items-center gap-2.5 flex-1 max-w-lg justify-end">
              <div className="relative flex-1 max-w-xs">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-purple-400">
                  search
                </span>
                <input
                  type="text"
                  value={patientSearchTerm}
                  onChange={(e) => setPatientSearchTerm(e.target.value)}
                  placeholder="Find patient (phone / name)..."
                  className="w-full pl-9 pr-3 py-2 bg-purple-50/50 text-on-surface text-xs rounded-2xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium"
                />
                {patientSearchTerm && (
                  <button
                    onClick={() => setPatientSearchTerm('')}
                    className="absolute right-2.5 top-2.5 text-on-surface-variant hover:text-red-600 text-xs font-bold"
                  >
                    ✕
                  </button>
                )}
              </div>

              <button
                onClick={() => setQuickWalkinOpen(true)}
                className="px-3.5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-black rounded-2xl transition-colors flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">person_add</span>
                <span>+ Walk-in</span>
              </button>
            </div>

          </section>

          {/* MAIN 2-CARD WORKSPACE (38% Left, 62% Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">

            {/* LEFT CARD: CLINICAL NOTES (38% width -> Col Span 5) */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-purple-100 shadow-sm p-6 space-y-5">
              
              <div className="flex items-center justify-between pb-3 border-b border-purple-100">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-purple-100 text-primary-dark flex items-center justify-center font-bold">
                    <span className="material-symbols-outlined text-[20px]">clinical_notes</span>
                  </span>
                  <h3 className="text-sm font-black text-on-surface">Clinical Examination & Notes</h3>
                </div>
                <span className="text-[11px] font-bold text-primary bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
                  Left Panel
                </span>
              </div>

              {/* SECTION 1: CHIEF COMPLAINTS (C/C) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-on-surface flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-purple-100 text-primary-dark font-mono font-bold text-[11px]">C/C</span>
                    <span>Chief Complaints</span>
                  </label>
                  <span className="text-[10px] text-on-surface-variant">Tap chip to add</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {CHIEF_COMPLAINT_CHIPS.map((chip, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAddComplaintChip(chip)}
                      className="px-2.5 py-1 rounded-xl bg-purple-50/70 hover:bg-purple-100 text-primary-dark text-[11px] font-bold border border-purple-200/70 transition-colors cursor-pointer"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>

                <textarea
                  value={complaints}
                  onChange={(e) => setComplaints(e.target.value)}
                  rows={2}
                  className="w-full p-3 bg-purple-50/30 text-on-surface text-xs rounded-2xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium resize-none min-h-[46px]"
                  placeholder="e.g. High grade fever 3 days, cough, headache..."
                />
              </div>

              {/* SECTION 2: ON EXAMINATION & VITALS (O/E) */}
              <div className="space-y-2 pt-2 border-t border-purple-50">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-on-surface flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-purple-100 text-primary-dark font-mono font-bold text-[11px]">O/E</span>
                    <span>Vitals & Clinical Examination</span>
                  </label>
                  <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">Compounder Synced</span>
                </div>

                <textarea
                  value={clinicalFindings}
                  onChange={(e) => setClinicalFindings(e.target.value)}
                  rows={2}
                  className="w-full p-3 bg-purple-50/30 text-on-surface text-xs rounded-2xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium resize-none min-h-[46px]"
                  placeholder="e.g. BP 120/80 mmHg, Pulse 78 bpm, Temp 99.2 °F..."
                />
              </div>

              {/* SECTION 3: PROVISIONAL DIAGNOSIS (Dx) & ICD-10 */}
              <div className="space-y-2 pt-2 border-t border-purple-50">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-on-surface flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-purple-100 text-primary-dark font-mono font-bold text-[11px]">Dx</span>
                    <span>Provisional Diagnosis / ICD-10</span>
                  </label>
                  <span className="text-[10px] text-on-surface-variant">1-Click ICD Codes</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ICD10_PRESETS.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectIcdPreset(p)}
                      className="px-2.5 py-1 rounded-xl bg-purple-50 hover:bg-primary hover:text-white text-primary-dark text-[11px] font-bold border border-purple-200 transition-all cursor-pointer flex items-center gap-1"
                    >
                      <span className="font-mono text-[10px] bg-white/80 px-1 rounded text-primary">{p.code}</span>
                      <span>{p.label}</span>
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-purple-50/30 text-on-surface text-xs font-bold rounded-2xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-primary-dark min-h-[46px]"
                  placeholder="e.g. Acute Viral Syndrome / Dengue Fever [ICD-10: A90]"
                />
              </div>

              {/* SECTION 4: 120+ PRE-SEEDED DIAGNOSTIC INVESTIGATIONS */}
              <div className="space-y-2.5 pt-2 border-t border-purple-50">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-on-surface flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-[18px]">biotech</span>
                    <span>Diagnostic & Lab Tests ({selectedTests.length} Selected)</span>
                  </label>
                  <span className="text-[10px] text-primary font-bold">120+ Standard BD Tests</span>
                </div>

                {/* Categorized Filter Chips */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-thin">
                  {DIAGNOSTIC_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedTestCategory(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold whitespace-nowrap transition-colors cursor-pointer ${
                        selectedTestCategory === cat
                          ? 'bg-primary text-white shadow-2xs'
                          : 'bg-purple-50 text-primary-dark hover:bg-purple-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Fast Test Search Input */}
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="material-symbols-outlined absolute left-2.5 top-2 text-[16px] text-purple-400">
                      search
                    </span>
                    <input
                      type="text"
                      value={testSearchTerm}
                      onChange={(e) => setTestSearchTerm(e.target.value)}
                      placeholder="Search 120+ tests (e.g. Dengue, CBC, Lipid, ECG, USG)..."
                      className="w-full pl-8 pr-2.5 py-1.5 bg-purple-50/30 text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <form onSubmit={handleAddCustomTest} className="flex gap-1">
                    <input
                      type="text"
                      value={customTestInput}
                      onChange={(e) => setCustomTestInput(e.target.value)}
                      placeholder="+ Custom test..."
                      className="w-28 px-2.5 py-1.5 bg-purple-50/30 text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-hover shrink-0"
                    >
                      +
                    </button>
                  </form>
                </div>

                {/* Selected Tests Pills */}
                {selectedTests.length > 0 && (
                  <div className="flex flex-wrap gap-1 p-2 bg-purple-50/50 rounded-xl border border-purple-100 max-h-[85px] overflow-y-auto">
                    {selectedTests.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-purple-200 text-primary-dark text-[10px] font-bold shadow-2xs"
                      >
                        <span>{t}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleTest(t)}
                          className="hover:text-red-600 font-black ml-0.5"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Scrollable Standard BD Diagnostic Tests List */}
                <div className="space-y-1 max-h-[220px] overflow-y-auto pr-1 divide-y divide-purple-50">
                  {filteredDiagnosticTests.map((test) => {
                    const isSelected = selectedTests.includes(test.name);
                    return (
                      <div
                        key={test.id}
                        onClick={() => handleToggleTest(test.name)}
                        className={`flex items-center justify-between p-2 rounded-xl text-xs cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-purple-100/70 text-primary-dark font-bold'
                            : 'hover:bg-purple-50 text-on-surface'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span>{test.name}</span>
                          {test.popular && (
                            <span className="text-[9px] bg-purple-200 text-purple-900 px-1 rounded font-bold">
                              Popular
                            </span>
                          )}
                        </div>
                        <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ml-2 ${
                          isSelected ? 'bg-primary border-primary text-white' : 'border-purple-200'
                        }`}>
                          {isSelected && <span className="material-symbols-outlined text-[13px]">check</span>}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* RIGHT CARD: RX BUILDER (62% width -> Col Span 7) */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-purple-100 shadow-sm p-6 space-y-6">

              {/* Rx Header & 1-Click Protocols */}
              <div className="space-y-3 pb-3 border-b border-purple-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-3xl font-serif font-black text-primary">℞</span>
                    <div>
                      <h3 className="text-base font-black text-on-surface">Medications / প্রেসক্রিপশন</h3>
                      <p className="text-[11px] text-on-surface-variant">
                        Search 28,500+ BD medicines or prescribe any custom medicine
                      </p>
                    </div>
                  </div>
                  <span className="text-xs bg-purple-100 text-primary-dark font-bold px-3 py-1 rounded-full">
                    {prescribedMeds.length} Prescribed
                  </span>
                </div>

                {/* 1-Click Disease Protocols Bar */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[10px] font-black uppercase text-purple-600 mr-1">Presets:</span>
                  {DISEASE_PROTOCOLS.map((proto, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleApplyProtocol(proto)}
                      className="px-2.5 py-1 rounded-xl bg-purple-50 hover:bg-purple-100 text-primary-dark text-[11px] font-bold border border-purple-200 transition-colors cursor-pointer"
                    >
                      ⚡ {proto.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* MEDICINE SEARCH & NEW/CUSTOM MEDICINE INPUT */}
              <div className="relative">
                <label className="block text-xs font-black text-on-surface mb-1.5">
                  Search BD Medicine Database or Type Unlisted Medicine:
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-3 text-[20px] text-purple-400">
                    search
                  </span>
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Type brand name (e.g. Napa, Seclo, Monas) or any new medicine..."
                    className="w-full pl-11 pr-24 py-3 bg-purple-50/40 text-on-surface text-sm rounded-2xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium min-h-[48px]"
                  />
                  <button
                    onClick={() => handleStartCustomMedicine(searchTerm)}
                    className="absolute right-2 top-2 px-3 py-1.5 bg-purple-100 hover:bg-purple-200 text-primary-dark text-xs font-black rounded-xl transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                    <span>Custom</span>
                  </button>
                </div>

                {/* AUTOCOMPLETE DROPDOWN */}
                {isDropdownOpen && (
                  <div
                    ref={dropdownRef}
                    className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-purple-200 z-50 max-h-[380px] overflow-y-auto overflow-hidden animate-scale-up"
                  >
                    {/* PROMINENT "+ Prescribe as New/Custom Medicine" Option */}
                    <div
                      onClick={() => handleStartCustomMedicine(searchTerm)}
                      className="p-3 bg-purple-50/80 hover:bg-purple-100 border-b border-purple-100 cursor-pointer flex items-center justify-between text-primary-dark font-extrabold text-xs transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-[18px]">add_circle</span>
                        <span>+ Prescribe <strong>"{searchTerm}"</strong> as New / Custom Medicine</span>
                      </span>
                      <span className="text-[10px] bg-white px-2 py-0.5 rounded font-bold border border-purple-200">
                        Press Enter ↵
                      </span>
                    </div>

                    {/* Matching BD Medicines */}
                    <div className="divide-y divide-purple-50">
                      {searchResults.map((med) => (
                        <div
                          key={med.id}
                          onClick={() => handleAddMedicineFromDb(med)}
                          className="p-3 hover:bg-purple-50/80 cursor-pointer transition-colors flex items-center justify-between group"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-on-surface group-hover:text-primary">
                                {med.brandName || med.brand}
                              </span>
                              <span className="text-[10px] font-bold text-primary bg-purple-100 px-2 py-0.5 rounded-md">
                                {med.form}
                              </span>
                              <span className="text-[10px] font-mono text-on-surface-variant bg-slate-100 px-2 py-0.5 rounded-md">
                                {med.strength}
                              </span>
                            </div>
                            <p className="text-[11px] text-on-surface-variant mt-0.5">
                              {med.genericName || med.generic} • <span className="italic">{med.manufacturer || med.company}</span>
                            </p>
                          </div>
                          <span className="px-2.5 py-1 bg-purple-100 group-hover:bg-primary group-hover:text-white text-primary-dark text-[11px] font-bold rounded-xl transition-colors">
                            + Add to Rx
                          </span>
                        </div>
                      ))}
                    </div>

                    {searchResults.length === 0 && (
                      <div className="p-4 text-center text-xs text-on-surface-variant">
                        No database match for "{searchTerm}". Click above to prescribe as new custom medicine.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 1-LINE SHORTHAND QUICK GUIDE ROW */}
              <div className="flex items-center gap-2 bg-gradient-to-r from-purple-50 to-indigo-50/60 p-2.5 rounded-2xl border border-purple-100 text-xs text-on-surface-variant overflow-x-auto">
                <span className="font-black text-primary-dark shrink-0 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px] text-primary">keyboard</span>
                  <span>Shorthand:</span>
                </span>
                <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-purple-200 text-primary-dark font-bold">1+0+1</span>
                <span>(১+০+১)</span>
                <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-purple-200 text-primary-dark font-bold">1+1+1</span>
                <span>(১+১+১)</span>
                <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-purple-200 text-primary-dark font-bold">af</span>
                <span>(খাবার পরে)</span>
                <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-purple-200 text-primary-dark font-bold">bf</span>
                <span>(খাবার আগে)</span>
                <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-purple-200 text-primary-dark font-bold">7d</span>
                <span>(৭ দিন)</span>
              </div>

              {/* SPACIOUS NUMBERED RX MEDICINE CARDS */}
              <div className="space-y-3.5">
                {prescribedMeds.map((med, idx) => (
                  <div
                    key={med.id}
                    className="p-4 bg-purple-50/30 rounded-2xl border border-purple-200/80 hover:border-primary/50 transition-all space-y-3 shadow-2xs"
                  >
                    {/* Top Row: Number, Brand, Form, Strength, Generic, Delete */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="w-6 h-6 rounded-lg bg-primary text-white flex items-center justify-center font-black text-xs">
                          {idx + 1}
                        </span>
                        <h4 className="text-sm font-black text-on-surface">
                          {med.brandName}
                        </h4>
                        <span className="text-[10px] font-bold text-primary bg-purple-100 px-2 py-0.5 rounded-md">
                          {med.form}
                        </span>
                        <span className="text-[10px] font-mono text-on-surface-variant bg-white px-2 py-0.5 rounded-md border border-purple-100">
                          {med.strength}
                        </span>
                        {med.genericName && (
                          <span className="text-[11px] text-on-surface-variant italic">
                            ({med.genericName})
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => handleRemoveMedicine(med.id)}
                        className="text-on-surface-variant hover:text-red-600 p-1 rounded-lg transition-colors cursor-pointer"
                        title="Delete Medicine"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>

                    {/* Bottom Row: Editable Dosage, Timing, Duration, Instruction */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-on-surface-variant mb-0.5">Dosage (মাত্রা)</label>
                        <input
                          type="text"
                          value={med.dosage}
                          onChange={(e) => handleDosageChange(med.id, e.target.value)}
                          placeholder="1+0+1"
                          className="w-full px-2.5 py-1.5 bg-white text-xs font-bold text-primary-dark rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary min-h-[38px] font-bengali"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-on-surface-variant mb-0.5">Meal Timing</label>
                        <input
                          type="text"
                          value={med.timing}
                          onChange={(e) => handleTimingChange(med.id, e.target.value)}
                          placeholder="af / bf"
                          className="w-full px-2.5 py-1.5 bg-white text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary min-h-[38px] font-bengali"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-on-surface-variant mb-0.5">Duration (মেয়াদ)</label>
                        <input
                          type="text"
                          value={med.duration}
                          onChange={(e) => handleDurationChange(med.id, e.target.value)}
                          placeholder="7d / ৭ দিন"
                          className="w-full px-2.5 py-1.5 bg-white text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary min-h-[38px] font-bengali"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-on-surface-variant mb-0.5">Special Instruction</label>
                        <input
                          type="text"
                          value={med.instruction}
                          onChange={(e) => handleInstructionChange(med.id, e.target.value)}
                          placeholder="e.g. ভরা পেটে"
                          className="w-full px-2.5 py-1.5 bg-white text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary min-h-[38px] font-bengali"
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {prescribedMeds.length === 0 && (
                  <div className="p-8 text-center border-2 border-dashed border-purple-200 rounded-3xl text-on-surface-variant text-xs space-y-2">
                    <span className="material-symbols-outlined text-[36px] text-purple-300">medication</span>
                    <p className="font-bold">No medicines prescribed yet.</p>
                    <p className="text-[11px]">Type above or pick a 1-Click Protocol to populate.</p>
                  </div>
                )}
              </div>

              {/* BANGLA ADVICE (উপদেশ) & SAVED REUSABLE TEMPLATES */}
              <div className="space-y-3 pt-4 border-t border-purple-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-on-surface flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-[18px]">health_and_safety</span>
                    <span>Bangla Advice / রোগীর উপদেশসমূহ</span>
                  </label>
                  <span className="text-[10px] text-primary font-bold">{selectedAdviceList.length} Selected</span>
                </div>

                {/* Standard Advice Checklist in Noto Serif Bengali */}
                <div className="grid grid-cols-1 gap-1.5 max-h-[160px] overflow-y-auto pr-1">
                  {BANGLA_ADVICE_OPTIONS.map((adv, idx) => {
                    const isSelected = selectedAdviceList.includes(adv);
                    return (
                      <div
                        key={idx}
                        onClick={() => handleToggleAdvice(adv)}
                        className={`flex items-center justify-between p-2 rounded-xl text-xs cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-purple-100/70 text-primary-dark font-bold'
                            : 'hover:bg-purple-50 text-on-surface'
                        }`}
                      >
                        <span className="font-bengali text-[12px]">{adv}</span>
                        <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ml-2 ${
                          isSelected ? 'bg-primary border-primary text-white' : 'border-purple-200'
                        }`}>
                          {isSelected && <span className="material-symbols-outlined text-[13px]">check</span>}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Doctor's Saved Reusable Advice Templates */}
                {savedAdviceTemplates.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <span className="text-[10px] font-bold text-on-surface-variant uppercase">
                      Doctor's Saved Advice Presets (D1 Synced):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {savedAdviceTemplates.map((tpl) => (
                        <div
                          key={tpl.id}
                          onClick={() => {
                            if (!customAdviceText.includes(tpl.text)) {
                              setCustomAdviceText((prev) => (prev ? `${prev} • ${tpl.text}` : tpl.text));
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-50 hover:bg-purple-100 text-primary-dark text-[11px] font-bold border border-purple-200 cursor-pointer transition-colors shadow-2xs"
                        >
                          <span className="font-bengali">{tpl.text}</span>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteAdviceTemplate(tpl.id, e)}
                            className="text-on-surface-variant hover:text-red-600 font-bold ml-1"
                            title="Delete template"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Custom Advice Input & Save as Reusable Preset */}
                <div className="space-y-2 pt-2 border-t border-purple-50">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newAdviceInput}
                      onChange={(e) => setNewAdviceInput(e.target.value)}
                      placeholder="Type custom advice (English or বাংলা)..."
                      className="flex-1 px-3 py-2 bg-purple-50/40 text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary min-h-[40px] font-bengali"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomAdviceToRx}
                      className="px-3.5 py-2 bg-purple-100 hover:bg-purple-200 text-primary-dark text-xs font-bold rounded-xl transition-colors shrink-0"
                    >
                      + Add to Rx
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAsReusableAdvice}
                      className="px-3.5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-colors shrink-0 flex items-center gap-1"
                      title="Save into D1 as a permanent reusable button"
                    >
                      <span className="material-symbols-outlined text-[15px]">bookmark</span>
                      <span>Save Preset</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-on-surface mb-1">Active Prescription Advice Note</label>
                      <input
                        type="text"
                        value={customAdviceText}
                        onChange={(e) => setCustomAdviceText(e.target.value)}
                        placeholder="e.g. কুসুম গরম পানিতে গড়গড়া করবেন..."
                        className="w-full px-3 py-2 bg-purple-50/40 text-xs rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary min-h-[40px] font-bengali"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-on-surface mb-1">Follow-up Date (পরবর্তী সাক্ষাত)</label>
                      <input
                        type="text"
                        value={followUp}
                        onChange={(e) => setFollowUp(e.target.value)}
                        placeholder="৭ দিন পর রিপোর্টসহ সাক্ষাত করবেন"
                        className="w-full px-3 py-2 bg-purple-50/40 text-xs font-bold text-primary-dark rounded-xl border border-purple-200 focus:outline-none focus:ring-1 focus:ring-primary min-h-[40px] font-bengali"
                      />
                    </div>
                  </div>
                </div>

              </div>

            </div>

          </div>

        </div>

        {/* STICKY BOTTOM ACTION BAR */}
        <div className="sticky bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-purple-100 shadow-lg py-4 px-6 lg:px-10 mt-auto">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => {
                  if (confirm('Clear current prescription?')) {
                    setPrescribedMeds([]);
                    setSelectedTests([]);
                  }
                }}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-on-surface-variant text-xs font-bold rounded-2xl transition-colors cursor-pointer"
              >
                Clear Rx
              </button>
              <button
                onClick={() => navigate('/calibrator')}
                className="px-3.5 py-2 bg-purple-100 text-primary-dark text-xs font-extrabold rounded-2xl hover:bg-purple-200 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">aspect_ratio</span>
                <span>Margin Setup</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              {/* WhatsApp Share Button */}
              {currentPatient && (
                <a
                  href={getWhatsAppRxUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-2xl hover:bg-emerald-700 shadow-xs flex items-center gap-1.5 transition-colors"
                  title="Send Prescription to Patient WhatsApp"
                >
                  <span className="material-symbols-outlined text-[18px]">chat</span>
                  <span>WhatsApp Rx</span>
                </a>
              )}

              {/* Print Preview & Direct Print */}
              <button
                onClick={() => {
                  setViewingHistoricalRx(null);
                  setPrintPreviewOpen(true);
                }}
                className="px-4 py-2.5 bg-white border border-primary text-primary-dark text-xs font-extrabold rounded-2xl hover:bg-purple-50 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span className="material-symbols-outlined text-[18px]">print</span>
                <span>Print Prescription</span>
              </button>

              {/* Save / Complete Prescription Button */}
              <button
                onClick={handleSaveRx}
                disabled={isSaving}
                className="px-6 py-2.5 bg-primary text-white text-xs font-black rounded-2xl hover:bg-primary-hover shadow-md shadow-primary/25 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[18px]">save</span>
                <span>{isSaving ? 'Saving in D1...' : 'Save Prescription'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* PAST PRESCRIPTIONS (HISTORY) DRAWER */}
        {historyDrawerOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex justify-end">
            <div className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col p-6 space-y-4 animate-slide-left overflow-hidden">
              <div className="flex items-center justify-between pb-3 border-b border-purple-100">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-primary text-[24px]">history_edu</span>
                  <div>
                    <h3 className="text-base font-black text-on-surface">Past Prescription History</h3>
                    <p className="text-xs text-on-surface-variant font-medium">
                      Patient: <span className="font-bold text-primary-dark">{currentPatient?.name}</span> • Phone: {currentPatient?.phone}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setHistoryDrawerOpen(false)}
                  className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-purple-100 text-on-surface flex items-center justify-center font-bold"
                >
                  ✕
                </button>
              </div>

              {loadingHistory && (
                <div className="flex items-center justify-center py-12 text-xs font-bold text-primary">
                  <span className="animate-spin mr-2">⏳</span> Loading past records...
                </div>
              )}

              {!loadingHistory && pastPrescriptions.length === 0 && (
                <div className="p-8 text-center border-2 border-dashed border-purple-200 rounded-3xl text-on-surface-variant text-xs space-y-2">
                  <span className="material-symbols-outlined text-[40px] text-purple-300">folder_open</span>
                  <p className="font-bold">No previous prescriptions found for this patient.</p>
                  <p className="text-[11px]">When prescriptions are saved, they automatically catalog here.</p>
                </div>
              )}

              {!loadingHistory && pastPrescriptions.length > 0 && (
                <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                  {pastPrescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="p-4 bg-purple-50/40 rounded-2xl border border-purple-200/80 space-y-3 shadow-2xs hover:border-primary/50 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-primary bg-purple-100 px-2 py-0.5 rounded-md">
                            {new Date(rx.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                          <h4 className="text-sm font-black text-on-surface mt-1">
                            {rx.diagnosis || 'Clinical Consultation'}
                          </h4>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleCopyToCurrentRx(rx)}
                            className="px-3 py-1.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-hover transition-colors shadow-2xs flex items-center gap-1 cursor-pointer"
                            title="Copy past medicines, tests & advice into current prescription"
                          >
                            <span className="material-symbols-outlined text-[15px]">content_copy</span>
                            <span>Copy to Current Rx</span>
                          </button>
                          <button
                            onClick={() => handleViewHistoricalRx(rx)}
                            className="px-3 py-1.5 bg-white border border-purple-200 text-primary-dark text-xs font-bold rounded-xl hover:bg-purple-100 transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[15px]">print</span>
                            <span>View / Print</span>
                          </button>
                        </div>
                      </div>

                      {rx.complaints && (
                        <p className="text-xs text-on-surface-variant font-bengali">
                          <strong>C/C:</strong> {rx.complaints}
                        </p>
                      )}

                      {rx.medications && rx.medications.length > 0 && (
                        <div className="bg-white p-2.5 rounded-xl border border-purple-100 text-xs space-y-1">
                          <span className="text-[10px] font-black text-primary uppercase">Prescribed Medicines ({rx.medications.length}):</span>
                          {rx.medications.map((m: any, idx: number) => (
                            <div key={idx} className="flex justify-between text-[11px] text-gray-700 font-bengali">
                              <span>{idx + 1}. {m.brandName} {m.strength} ({m.dosage} - {m.timing})</span>
                              <span className="font-bold text-primary-dark">{m.duration}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {rx.tests && rx.tests.length > 0 && (
                        <p className="text-[11px] text-on-surface-variant">
                          <strong>Tests:</strong> {rx.tests.join(', ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CUSTOM MEDICINE MODAL */}
        {customMedModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white max-w-md w-full rounded-3xl p-6 shadow-2xl border border-purple-100 space-y-4 animate-scale-up">
              <div className="flex items-center justify-between pb-3 border-b border-purple-100">
                <h3 className="text-sm font-black text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">add_circle</span>
                  <span>Prescribe New / Custom Medicine</span>
                </h3>
                <button onClick={() => setCustomMedModalOpen(false)} className="text-on-surface-variant hover:text-on-surface font-bold">✕</button>
              </div>

              <form onSubmit={handleSaveCustomMedicine} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-on-surface mb-1">Brand Name *</label>
                  <input
                    type="text"
                    required
                    value={customMed.brandName}
                    onChange={(e) => setCustomMed({ ...customMed, brandName: e.target.value })}
                    placeholder="e.g. MyBrand / Napa Special"
                    className="w-full px-3.5 py-2.5 bg-purple-50/40 rounded-xl border border-purple-200 font-bold min-h-[42px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Dosage Form</label>
                    <select
                      value={customMed.form}
                      onChange={(e) => setCustomMed({ ...customMed, form: e.target.value })}
                      className="w-full px-3 py-2.5 bg-purple-50/40 rounded-xl border border-purple-200 font-bold min-h-[42px]"
                    >
                      <option value="Tab">Tablet (Tab.)</option>
                      <option value="Cap">Capsule (Cap.)</option>
                      <option value="Syp">Syrup (Syp.)</option>
                      <option value="Inj">Injection (Inj.)</option>
                      <option value="Drop">Drop (Drop)</option>
                      <option value="Cream">Cream / Ointment</option>
                      <option value="Inhaler">Inhaler</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Strength</label>
                    <input
                      type="text"
                      value={customMed.strength}
                      onChange={(e) => setCustomMed({ ...customMed, strength: e.target.value })}
                      placeholder="e.g. 500 mg, 20 mg"
                      className="w-full px-3 py-2.5 bg-purple-50/40 rounded-xl border border-purple-200 min-h-[42px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-on-surface mb-1">Generic Name (Optional)</label>
                  <input
                    type="text"
                    value={customMed.genericName}
                    onChange={(e) => setCustomMed({ ...customMed, genericName: e.target.value })}
                    placeholder="e.g. Paracetamol, Omeprazole"
                    className="w-full px-3 py-2 bg-purple-50/40 rounded-xl border border-purple-200"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Dosage Shorthand</label>
                    <input
                      type="text"
                      value={customMed.dosage}
                      onChange={(e) => setCustomMed({ ...customMed, dosage: e.target.value })}
                      placeholder="1+0+1"
                      className="w-full px-3 py-2 bg-purple-50/40 rounded-xl border border-purple-200 font-bold text-primary-dark text-center font-bengali"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Meal Timing</label>
                    <input
                      type="text"
                      value={customMed.timing}
                      onChange={(e) => setCustomMed({ ...customMed, timing: e.target.value })}
                      placeholder="af / bf"
                      className="w-full px-3 py-2 bg-purple-50/40 rounded-xl border border-purple-200 text-center font-bengali"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Duration</label>
                    <input
                      type="text"
                      value={customMed.duration}
                      onChange={(e) => setCustomMed({ ...customMed, duration: e.target.value })}
                      placeholder="7d / ৭ দিন"
                      className="w-full px-3 py-2 bg-purple-50/40 rounded-xl border border-purple-200 text-center font-bengali"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Special Instruction</label>
                    <input
                      type="text"
                      value={customMed.instruction}
                      onChange={(e) => setCustomMed({ ...customMed, instruction: e.target.value })}
                      placeholder="e.g. ভরা পেটে খাবেন"
                      className="w-full px-3 py-2 bg-purple-50/40 rounded-xl border border-purple-200 font-bengali"
                    />
                  </div>
                </div>

                <div className="pt-3 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCustomMedModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 text-on-surface-variant font-bold rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-primary text-white font-extrabold rounded-xl hover:bg-primary-hover shadow-xs cursor-pointer"
                  >
                    Add to Prescription
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* QUICK WALK-IN PATIENT MODAL WITH FAMILY PATIENT DIRECTORY */}
        {quickWalkinOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white max-w-lg w-full rounded-3xl p-6 shadow-2xl border border-purple-100 space-y-4 animate-scale-up max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-purple-100">
                <h3 className="text-sm font-black text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">person_add</span>
                  <span>Register Walk-in Patient (Family Directory)</span>
                </h3>
                <button onClick={() => setQuickWalkinOpen(false)} className="text-on-surface-variant hover:text-on-surface font-bold">✕</button>
              </div>

              <form onSubmit={handleCreateQuickWalkin} className="space-y-3.5 text-xs">
                {/* Mobile Phone Lookup */}
                <div>
                  <label className="block font-bold text-on-surface mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={walkinPhone}
                    onChange={(e) => handleWalkinPhoneChange(e.target.value)}
                    placeholder="e.g. 01711000000"
                    className="w-full px-3.5 py-2.5 bg-purple-50/40 rounded-xl border border-purple-200 font-mono font-bold min-h-[42px]"
                  />
                </div>

                {/* Existing Family Members under this phone */}
                {walkinFamilyMembers.length > 0 && (
                  <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 space-y-2">
                    <span className="text-[10px] font-black uppercase text-primary-dark block">
                      Found {walkinFamilyMembers.length} Family Member(s) under this phone:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {walkinFamilyMembers.map((m) => (
                        <button
                          key={m.patient_uid}
                          type="button"
                          onClick={() => handleSelectFamilyMember(m)}
                          className={`px-3 py-1.5 rounded-xl text-left border text-xs font-bold transition-all cursor-pointer ${
                            selectedFamilyMemberUid === m.patient_uid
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
                          setSelectedFamilyMemberUid(null);
                          setWalkinName('');
                          setWalkinRelation('Child');
                        }}
                        className="px-3 py-1.5 rounded-xl border border-dashed border-purple-300 text-primary font-bold text-xs hover:bg-white"
                      >
                        + Add New Member
                      </button>
                    </div>
                  </div>
                )}

                {/* Patient Full Name */}
                <div>
                  <label className="block font-bold text-on-surface mb-1">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={walkinName}
                    onChange={(e) => setWalkinName(e.target.value)}
                    placeholder="e.g. Nazmul Haque"
                    className="w-full px-3.5 py-2.5 bg-purple-50/40 rounded-xl border border-purple-200 font-bold min-h-[42px]"
                  />
                </div>

                {/* Relation & Gender */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Family Relation</label>
                    <select
                      value={walkinRelation}
                      onChange={(e) => setWalkinRelation(e.target.value)}
                      className="w-full px-2.5 py-2.5 bg-purple-50/40 rounded-xl border border-purple-200 font-bold min-h-[42px]"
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
                      value={walkinGender}
                      onChange={(e) => setWalkinGender(e.target.value)}
                      className="w-full px-2.5 py-2.5 bg-purple-50/40 rounded-xl border border-purple-200 font-bold min-h-[42px]"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                {/* Age & Auto-computed Birth Year */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Age (Years)</label>
                    <input
                      type="text"
                      value={walkinAge}
                      onChange={(e) => handleWalkinAgeChange(e.target.value)}
                      placeholder="35"
                      className="w-full px-2.5 py-2 bg-purple-50/40 rounded-xl border border-purple-200 text-center font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Birth Year</label>
                    <input
                      type="number"
                      value={walkinBirthYear}
                      onChange={(e) => {
                        const yr = parseInt(e.target.value, 10);
                        setWalkinBirthYear(yr);
                        if (yr > 1900) setWalkinAge(String(new Date().getFullYear() - yr));
                      }}
                      className="w-full px-2 py-2 bg-purple-50/40 rounded-xl border border-purple-200 text-center font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-on-surface mb-1">Visit Type</label>
                    <select
                      value={walkinVisitType}
                      onChange={(e) => setWalkinVisitType(e.target.value)}
                      className="w-full px-2 py-2 bg-purple-50/40 rounded-xl border border-purple-200 font-bold"
                    >
                      <option value="New">New (৳800)</option>
                      <option value="Follow-up">Follow-up (৳500)</option>
                      <option value="Report">Report (Free)</option>
                    </select>
                  </div>
                </div>

                <div className="pt-3 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setQuickWalkinOpen(false)}
                    className="px-4 py-2 bg-slate-100 text-on-surface-variant font-bold rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-primary text-white font-extrabold rounded-xl hover:bg-primary-hover shadow-xs cursor-pointer"
                  >
                    Issue Serial & Select
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* A4 PRINT PREVIEW MODAL */}
        {printPreviewOpen && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <div className="bg-white max-w-4xl w-full rounded-3xl p-6 shadow-2xl border border-purple-200 max-h-[92vh] overflow-y-auto space-y-4 animate-scale-up">
              <div className="flex items-center justify-between pb-3 border-b border-purple-100">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[22px]">print</span>
                  <h3 className="text-sm font-black text-on-surface">
                    {viewingHistoricalRx ? `Historical Prescription (${new Date(viewingHistoricalRx.created_at).toLocaleDateString()})` : 'A4 Prescription Print Preview'}
                  </h3>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-purple-100 text-primary-dark font-extrabold">
                    {isPrePrintedPad ? 'Pre-Printed Pad Mode' : 'Full Branded PDF Mode'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-primary text-white text-xs font-black rounded-xl hover:bg-primary-hover shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">print</span>
                    <span>Send to Printer</span>
                  </button>
                  <button
                    onClick={() => {
                      setPrintPreviewOpen(false);
                      setViewingHistoricalRx(null);
                    }}
                    className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-purple-100 text-on-surface flex items-center justify-center font-bold"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Rendered A4 Sheet Preview */}
              <div
                style={{
                  paddingTop: `${marginTop}mm`,
                  paddingLeft: `${marginLeft}mm`,
                  paddingRight: `${marginRight}mm`,
                  paddingBottom: `${marginBottom}mm`,
                }}
                className="bg-white border border-purple-200 shadow-md rounded-2xl min-h-[600px] text-black font-sans space-y-4"
              >
                {!isPrePrintedPad && (
                  <header className="pb-3 border-b-2 border-purple-700 flex justify-between items-start">
                    <div>
                      <h1 className="text-lg font-bold font-serif text-purple-900">{user?.full_name || 'Prof. Dr. Ahmed Shariful Islam'}</h1>
                      <p className="text-xs font-semibold text-gray-800">{user?.degrees || 'MBBS, FCPS (Medicine), FRCP (Edinburgh)'}</p>
                      <p className="text-[11px] text-gray-600">Senior Consultant Physician • BM&DC Reg: {user?.bmdc_no || 'A-42109'}</p>
                    </div>
                    <div className="text-right text-[11px] text-gray-700">
                      <h2 className="text-xs font-bold text-gray-900">Central Hospital Limited</h2>
                      <p>House 02, Road 05, Dhanmondi, Dhaka</p>
                      <p className="font-bold text-purple-900">Hotline: 01788326333</p>
                    </div>
                  </header>
                )}

                {/* Patient Demographics Bar */}
                <div className="grid grid-cols-4 gap-2 p-2 bg-purple-50/60 rounded-xl border border-purple-100 text-xs">
                  <div><strong>Patient:</strong> {viewingHistoricalRx ? viewingHistoricalRx.patient_name : (currentPatient?.name || 'Walk-in Patient')}</div>
                  <div><strong>Age/Sex:</strong> {getCalculatedAge(currentPatient?.birth_year, currentPatient?.age)}, {currentPatient?.gender || 'Male'}</div>
                  <div><strong>Serial:</strong> #{currentPatient?.serial_no || '01'}</div>
                  <div><strong>Date:</strong> {viewingHistoricalRx ? new Date(viewingHistoricalRx.created_at).toLocaleDateString() : new Date().toLocaleDateString()}</div>
                </div>

                {/* Clinical Notes & Diagnosis */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex gap-2">
                    <span className="font-black text-purple-900">Dx:</span>
                    <strong className="text-gray-900">{viewingHistoricalRx ? viewingHistoricalRx.diagnosis : diagnosis}</strong>
                  </div>
                  {(viewingHistoricalRx ? viewingHistoricalRx.complaints : complaints) && (
                    <div className="flex gap-2 text-[11px]">
                      <span className="font-bold text-purple-900">C/C:</span>
                      <span className="text-gray-700 font-bengali">{viewingHistoricalRx ? viewingHistoricalRx.complaints : complaints}</span>
                    </div>
                  )}
                  {(viewingHistoricalRx ? viewingHistoricalRx.clinical_findings : clinicalFindings) && (
                    <div className="flex gap-2 text-[11px]">
                      <span className="font-bold text-purple-900">O/E:</span>
                      <span className="text-gray-700">{viewingHistoricalRx ? viewingHistoricalRx.clinical_findings : clinicalFindings}</span>
                    </div>
                  )}
                </div>

                {/* Medications */}
                <div className="space-y-2 pt-2 border-t border-purple-100">
                  <span className="text-2xl font-serif font-black text-purple-900">℞</span>
                  <div className="space-y-2 pl-3">
                    {(viewingHistoricalRx ? viewingHistoricalRx.medications : prescribedMeds).map((m: any, idx: number) => (
                      <div key={idx} className="pb-1.5 border-b border-gray-100 text-xs">
                        <div className="flex justify-between font-bold">
                          <span>{idx + 1}. {m.brandName} {m.strength} ({m.form})</span>
                          <span className="text-purple-900">{m.duration}</span>
                        </div>
                        <p className="text-[11px] text-gray-700 font-bengali pl-4 mt-0.5">
                          {m.dosage} — {m.timing} {m.instruction && `(${m.instruction})`}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tests & Advice */}
                <div className="space-y-2 pt-2 border-t border-purple-100 text-xs">
                  {((viewingHistoricalRx ? viewingHistoricalRx.tests : selectedTests) || []).length > 0 && (
                    <div>
                      <strong className="text-purple-900 text-[11px] block">Investigations:</strong>
                      <p className="text-[11px] text-gray-700">{(viewingHistoricalRx ? viewingHistoricalRx.tests : selectedTests).join(', ')}</p>
                    </div>
                  )}

                  <div>
                    <strong className="text-purple-900 text-[11px] block">Advice (উপদেশ):</strong>
                    <p className="text-[11px] text-gray-800 font-bengali leading-relaxed">{viewingHistoricalRx ? viewingHistoricalRx.advice : getCompiledAdvice()}</p>
                  </div>

                  {(viewingHistoricalRx ? viewingHistoricalRx.follow_up : followUp) && (
                    <div className="text-[11px]">
                      <strong className="text-purple-900 font-bengali">পরবর্তী সাক্ষাত: </strong>
                      <span className="font-bengali font-bold">{viewingHistoricalRx ? viewingHistoricalRx.follow_up : followUp}</span>
                    </div>
                  )}
                </div>

                {/* Footer Signature */}
                <div className="pt-8 flex justify-between items-end text-[10px] text-gray-600">
                  <div>
                    Doctor Serial Rx • Technical Partner:{' '}
                    <a
                      href="https://mehediit.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-purple-900 hover:underline"
                    >
                      Mehedi IT Solution
                    </a>{' '}
                    (mehediit.com | Hotline: 01788326333)
                  </div>
                  <div className="text-center">
                    <div className="w-36 border-t border-gray-400 mb-1"></div>
                    <span>Doctor's Signature</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
};

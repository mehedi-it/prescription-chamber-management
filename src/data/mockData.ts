export interface MedicineItem {
  id: string;
  brandName: string;
  genericName: string;
  strength: string;
  form: 'Tab' | 'Cap' | 'Syr' | 'Inj' | 'Drop' | 'Susp';
  manufacturer: string;
  defaultDose?: string;
  defaultInstruction?: string;
  inStock?: boolean;
}

export interface PrescriptionMedicine {
  id: string;
  brandName: string;
  genericName: string;
  strength: string;
  form: string;
  dosage: string; // e.g. "১ + ০ + ১"
  timing: string; // e.g. "খাবার পর"
  duration: string; // e.g. "৭ দিন"
  instruction: string; // e.g. "ভরা পেটে খাবেন"
}

export interface PatientRecord {
  id: string;
  serialNo: number;
  name: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  visitType: 'New' | 'Report Follow-up' | 'Routine Checkup';
  status: 'Waiting' | 'In Cabin' | 'Consulted' | 'Missed';
  timeSlot: string;
  fee: number;
  paid: boolean;
  vitals: {
    bp: string;
    pulse: string;
    temp: string;
    weight: string;
    bloodGlucose?: string;
    spO2?: string;
  };
  complaints: string[];
  diagnosis?: string[];
  chiefNotes?: string;
}

export const BD_SAMPLE_DRUGS: MedicineItem[] = [
  { id: 'm1', brandName: 'Napa Extend', genericName: 'Paracetamol', strength: '665 mg', form: 'Tab', manufacturer: 'Beximco Pharma', defaultDose: '১+০+১', defaultInstruction: 'খাবার পর', inStock: true },
  { id: 'm2', brandName: 'Seclo', genericName: 'Omeprazole', strength: '20 mg', form: 'Cap', manufacturer: 'Square Pharmaceuticals', defaultDose: '১+০+১', defaultInstruction: 'খাবার ২০ মিনিট পূর্বে', inStock: true },
  { id: 'm3', brandName: 'Monas', genericName: 'Montelukast', strength: '10 mg', form: 'Tab', manufacturer: 'Acme Laboratories', defaultDose: '০+০+১', defaultInstruction: 'রাতে খাবার পর', inStock: true },
  { id: 'm4', brandName: 'Sergel', genericName: 'Esomeprazole', strength: '20 mg', form: 'Cap', manufacturer: 'Healthcare Pharma', defaultDose: '১+০+১', defaultInstruction: 'খাবার ৩০ মিনিট আগে', inStock: true },
  { id: 'm5', brandName: 'Fexo', genericName: 'Fexofenadine', strength: '120 mg', form: 'Tab', manufacturer: 'Square Pharmaceuticals', defaultDose: '০+০+১', defaultInstruction: 'রাতে খাবার পর', inStock: true },
  { id: 'm6', brandName: 'Azithrocin', genericName: 'Azithromycin', strength: '500 mg', form: 'Tab', manufacturer: 'Beximco Pharma', defaultDose: '১+০+০', defaultInstruction: 'খাবার ১ ঘন্টা পূর্বে অথবা ২ ঘন্টা পরে', inStock: true },
  { id: 'm7', brandName: 'Bizoran', genericName: 'Olmesartan + Amlodipine', strength: '5/20 mg', form: 'Tab', manufacturer: 'Square Pharmaceuticals', defaultDose: '১+০+০', defaultInstruction: 'সকালে খাবার পর', inStock: true },
  { id: 'm8', brandName: 'Compath', genericName: 'Metformin + Sitagliptin', strength: '50/500 mg', form: 'Tab', manufacturer: 'Incepta Pharma', defaultDose: '১+০+১', defaultInstruction: 'খাবার সাথে বা পর', inStock: true },
  { id: 'm9', brandName: 'Tofen', genericName: 'Ketotifen', strength: '1 mg', form: 'Syr', manufacturer: 'Beximco Pharma', defaultDose: '১ চামচ করে ২ বার', defaultInstruction: 'খাবার পর', inStock: true },
  { id: 'm10', brandName: 'Calbo D', genericName: 'Calcium Carbonate + Vit D3', strength: '500 mg/200 IU', form: 'Tab', manufacturer: 'Square Pharmaceuticals', defaultDose: '০+০+১', defaultInstruction: 'দুপুরে বা রাতে খাবার পর', inStock: true },
  { id: 'm11', brandName: 'Alatrol', genericName: 'Cetirizine', strength: '10 mg', form: 'Tab', manufacturer: 'Square Pharmaceuticals', defaultDose: '০+০+১', defaultInstruction: 'রাতে শোবার আগে', inStock: true },
  { id: 'm12', brandName: 'Ciprocin', genericName: 'Ciprofloxacin', strength: '500 mg', form: 'Tab', manufacturer: 'Square Pharmaceuticals', defaultDose: '১+০+১', defaultInstruction: 'খাবার পর', inStock: true },
];

export const COMMON_INVESTIGATIONS = [
  'CBC with ESR',
  'Blood Sugar (Fasting & 2h ABBF)',
  'HbA1c',
  'Serum Creatinine',
  'Lipid Profile (Fasting)',
  'SGPT / ALT',
  'Urine R/M/E',
  'USG of Whole Abdomen',
  'CXR P/A View',
  'ECG (12 Leads)',
  'Serum Electrolytes',
  'Serum Uric Acid',
  'Thyroid Profile (TSH, FT4)',
];

export const RX_TEMPLATES = [
  {
    name: 'Acute URTI / Viral Fever',
    diagnosis: 'Acute Upper Respiratory Tract Infection',
    complaints: ['Fever for 3 days', 'Dry cough', 'Sore throat & body ache'],
    medicines: [
      { id: 't1', brandName: 'Napa Extend', genericName: 'Paracetamol', strength: '665 mg', form: 'Tab', dosage: '১ + ১ + ১', timing: 'খাবার পর', duration: '৫ দিন', instruction: 'জ্বর বা শরীর ব্যথা থাকলে' },
      { id: 't2', brandName: 'Fexo', genericName: 'Fexofenadine', strength: '120 mg', form: 'Tab', dosage: '০ + ০ + ১', timing: 'রাতে খাবার পর', duration: '৭ দিন', instruction: 'নাক বন্ধ বা এলার্জিতে' },
      { id: 't3', brandName: 'Tofen', genericName: 'Ketotifen', strength: '1 mg/5ml', form: 'Syr', dosage: '২ চামচ করে ২ বার', timing: 'খাবার পর', duration: '৭ দিন', instruction: 'কুসুম গরম পানি দিয়ে খাবেন' },
    ],
    tests: ['CBC with ESR'],
    advice: ['কুসুম গরম পানি দিয়ে গড়গড়া করবেন', 'পর্যাপ্ত বিশ্রাম ও তরল খাবার গ্রহণ করুন', 'ধূমপান ও ঠান্ডা পানি পরিহার করুন'],
  },
  {
    name: 'Type-2 Diabetes & HTN',
    diagnosis: 'Type 2 Diabetes Mellitus with Essential Hypertension',
    complaints: ['General fatigue & weakness', 'Frequent urination at night', 'Occasional morning headache'],
    medicines: [
      { id: 't4', brandName: 'Bizoran', genericName: 'Olmesartan + Amlodipine', strength: '5/20 mg', form: 'Tab', dosage: '১ + ০ + ০', timing: 'সকালে খাবার পর', duration: 'চলবে', instruction: 'নিয়মিত ব্লাড প্রেশার মাপবেন' },
      { id: 't5', brandName: 'Compath', genericName: 'Metformin + Sitagliptin', strength: '50/500 mg', form: 'Tab', dosage: '১ + ০ + ১', timing: 'খাবার সাথে', duration: 'চলবে', instruction: 'মিষ্টি জাতীয় খাবার বর্জন' },
      { id: 't6', brandName: 'Calbo D', genericName: 'Calcium + Vit D3', strength: '500 mg', form: 'Tab', dosage: '০ + ০ + ১', timing: 'রাতে খাবার পর', duration: '১ মাস', instruction: 'হাড়ের শক্তির জন্য' },
    ],
    tests: ['HbA1c', 'Fasting Blood Sugar', 'Serum Creatinine', 'Lipid Profile', 'ECG (12 Leads)'],
    advice: ['প্রতিদিন অন্তত ৩০ মিনিট দ্রুত হাঁটুন', 'চিনি, মিষ্টি, অতিরিক্ত লবণ সম্পূর্ণ পরিহার করুন', '৩ সপ্তাহ পর প্রেসার ও সুগার চার্টসহ দেখা করবেন'],
  },
  {
    name: 'Peptic Ulcer / GERD',
    diagnosis: 'Gastroesophageal Reflux Disease (GERD)',
    complaints: ['Heartburn & epigastric burning', 'Sour belching after oily meal', 'Nausea in morning'],
    medicines: [
      { id: 't7', brandName: 'Sergel', genericName: 'Esomeprazole', strength: '20 mg', form: 'Cap', dosage: '১ + ০ + ১', timing: 'খাবার ৩০ মিনিট আগে', duration: '১৪ দিন', instruction: 'ভরা পেটে খাওয়া নিষেধ' },
      { id: 't8', brandName: 'Gaviscon', genericName: 'Sodium Alginate', strength: 'Suspension', form: 'Susp', dosage: '২ চামচ করে ৩ বার', timing: 'খাবার পর', duration: '৭ দিন', instruction: 'বুক জ্বালাপোড়ায়' },
    ],
    tests: ['USG of Whole Abdomen', 'Endoscopy of UGI tract (if symptoms persist)'],
    advice: ['ভাজাপোড়া, অতিরিক্ত তেল-মসলাযুক্ত খাবার বর্জন করুন', 'রাতে খাওয়ার অন্তত ২ ঘণ্টা পর ঘুমাতে যাবেন'],
  },
];

export const INITIAL_PATIENTS: PatientRecord[] = [
  {
    id: 'BD-88291',
    serialNo: 14,
    name: 'Prof. Rafiqul Alam',
    age: '58 Yrs',
    gender: 'Male',
    phone: '01711987654',
    visitType: 'Routine Checkup',
    status: 'In Cabin',
    timeSlot: '06:45 PM',
    fee: 1000,
    paid: true,
    vitals: {
      bp: '135/85',
      pulse: '74 bpm',
      temp: '98.4 °F',
      weight: '72 kg',
      bloodGlucose: '7.8 mmol/L',
      spO2: '98%',
    },
    complaints: ['Occasional chest tightness on exertion', 'Fatigue in afternoons'],
    diagnosis: ['Mild Essential Hypertension', 'Hyperlipidemia'],
    chiefNotes: 'Review after 1 month with lipid profile',
  },
  {
    id: 'BD-88292',
    serialNo: 15,
    name: 'Nasrin Sultana',
    age: '34 Yrs',
    gender: 'Female',
    phone: '01819554433',
    visitType: 'New',
    status: 'Waiting',
    timeSlot: '07:00 PM',
    fee: 1200,
    paid: true,
    vitals: {
      bp: '115/75',
      pulse: '82 bpm',
      temp: '99.1 °F',
      weight: '56 kg',
      bloodGlucose: '5.6 mmol/L',
      spO2: '99%',
    },
    complaints: ['Persistent dry cough for 10 days', 'Sore throat'],
  },
  {
    id: 'BD-88293',
    serialNo: 16,
    name: 'Tanvir Hossain',
    age: '24 Yrs',
    gender: 'Male',
    phone: '01922334455',
    visitType: 'New',
    status: 'Waiting',
    timeSlot: '07:15 PM',
    fee: 1000,
    paid: false,
    vitals: {
      bp: '120/80',
      pulse: '78 bpm',
      temp: '98.6 °F',
      weight: '64 kg',
    },
    complaints: ['Acidity, heartburn and sour burping'],
  },
  {
    id: 'BD-88294',
    serialNo: 17,
    name: 'Begum Rokeya',
    age: '62 Yrs',
    gender: 'Female',
    phone: '01715443322',
    visitType: 'Report Follow-up',
    status: 'Waiting',
    timeSlot: '07:30 PM',
    fee: 500,
    paid: true,
    vitals: {
      bp: '140/90',
      pulse: '80 bpm',
      temp: '98.6 °F',
      weight: '68 kg',
      bloodGlucose: '9.2 mmol/L',
    },
    complaints: ['Follow-up with HbA1c & Creatinine report'],
  },
  {
    id: 'BD-88290',
    serialNo: 13,
    name: 'Shakib Rahman',
    age: '32 Yrs',
    gender: 'Male',
    phone: '01678123456',
    visitType: 'New',
    status: 'Consulted',
    timeSlot: '06:30 PM',
    fee: 1000,
    paid: true,
    vitals: {
      bp: '120/80',
      pulse: '76 bpm',
      temp: '98.6 °F',
      weight: '68 kg',
    },
    complaints: ['Viral fever and severe headache'],
    diagnosis: ['Acute Viral Syndrome'],
  },
];


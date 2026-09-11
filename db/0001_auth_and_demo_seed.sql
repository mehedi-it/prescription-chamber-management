-- ============================================================================
-- Doctor Serial Rx — D1 Database Migration & Demo Data Seed
-- Author: Mehedi IT Solution (mehediit.com | Hotline: 01788326333)
-- Database: doctorserialrx-db (2f0bf500-3e9a-4542-9906-8e4f07a71179)
-- ============================================================================

-- 1. Users Table for Role-Based Authentication
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  username TEXT,
  password TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL, -- 'doctor' | 'compounder' | 'admin' | 'tv'
  title TEXT,
  degrees TEXT,
  bmdc_no TEXT,
  chamber_name TEXT DEFAULT 'Central Hospital Chamber (Room 304)',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Seed Demo Users (Visible on /login with 1-Click Access)
INSERT OR REPLACE INTO users (id, email, username, password, full_name, role, title, degrees, bmdc_no, chamber_name) VALUES
  ('usr-doc-01', 'doctor@mehediit.com', 'dr.shariful', 'demo1234', 'Prof. Dr. Ahmed Shariful Islam', 'doctor', 'Chief Consultant Physician', 'MBBS, FCPS (Medicine), FRCP (Edinburgh)', 'A-42109', 'Central Hospital Chamber (Room 304)'),
  ('usr-cmp-01', 'compounder@mehediit.com', 'asst.rashel', 'demo1234', 'Md. Rashel Mia', 'compounder', 'Chamber Medical Assistant', 'Diploma in Medical Technology', 'N/A', 'Central Hospital Chamber (Room 304)'),
  ('usr-adm-01', 'admin@mehediit.com', 'admin.mehedi', 'demo1234', 'Mehedi IT Chamber Admin', 'admin', 'System & Multi-Chamber Manager', 'B.Sc in Software Engineering', 'N/A', 'Central Hospital Chamber (Room 304)'),
  ('usr-tv-01', 'tv@mehediit.com', 'waiting.tv', 'demo1234', 'Waiting Room Smart TV Display', 'tv', '16:9 Live Chamber Queue Display', 'Digital Signage Kiosk', 'N/A', 'Central Hospital Chamber (Room 304)');

-- 2. Chamber Settings Table
CREATE TABLE IF NOT EXISTS chamber_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT OR REPLACE INTO chamber_settings (key, value) VALUES
  ('chamber_name', 'Central Hospital Chamber (Room 304)'),
  ('doctor_name', 'Prof. Dr. Ahmed Shariful Islam'),
  ('doctor_degrees', 'MBBS, FCPS (Medicine), FRCP (Edinburgh)'),
  ('doctor_bmdc', 'A-42109'),
  ('hotline', '01788326333'),
  ('branding', 'Mehedi IT Solution | mehediit.com');

-- 3. Patients Table
CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  serial_no INTEGER NOT NULL,
  name TEXT NOT NULL,
  age TEXT,
  birth_year TEXT,
  gender TEXT DEFAULT 'Male',
  phone TEXT NOT NULL,
  visit_type TEXT DEFAULT 'New', -- 'New' | 'Follow-up' | 'Report'
  status TEXT DEFAULT 'Waiting', -- 'Waiting' | 'Vitals Ready' | 'Inside Cabin' | 'Completed' | 'Missed'
  time_slot TEXT,
  fee INTEGER DEFAULT 800,
  paid INTEGER DEFAULT 1,
  payment_method TEXT DEFAULT 'Cash', -- 'Cash' | 'bKash' | 'Nagad'
  trx_id TEXT,
  chamber_name TEXT DEFAULT 'Central Hospital Chamber (Room 304)',
  complaints TEXT,
  bp TEXT,
  pulse TEXT,
  temp TEXT,
  weight TEXT,
  spo2 TEXT,
  blood_glucose TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Seed Demo Patients / Serials
INSERT OR REPLACE INTO patients (
  id, serial_no, name, age, birth_year, gender, phone, 
  visit_type, status, time_slot, fee, paid, payment_method, trx_id, 
  chamber_name, complaints, bp, pulse, temp, weight, spo2, blood_glucose
) VALUES
  ('RX-2026-0001', 1, 'Rahim Uddin', '36', '1990', 'Male', '01711000000', 'New', 'Completed', '05:00 PM', 800, 1, 'Cash', '', 'Central Hospital Chamber (Room 304)', 'High grade fever 3 days, body ache, retro-orbital pain', '118/76', '82 bpm', '99.4 °F', '68 kg', '99%', '6.2 mmol/L'),
  ('RX-2026-0002', 2, 'Fatema Begum', '52', '1990', 'Female', '01711000000', 'Follow-up', 'Completed', '05:20 PM', 500, 1, 'bKash', 'BK98214AX', 'Central Hospital Chamber (Room 304)', 'Morning occipital headache, occasional vertigo', '145/90', '78 bpm', '98.4 °F', '62 kg', '98%', '7.8 mmol/L'),
  ('RX-2026-0003', 3, 'Kamal Hossain', '42', '1984', 'Male', '01912334455', 'New', 'Inside Cabin', '05:40 PM', 800, 1, 'Cash', '', 'Central Hospital Chamber (Room 304)', 'Severe epigastric burning, acid reflux after meals', '125/82', '76 bpm', '98.6 °F', '72 kg', '98%', '5.8 mmol/L'),
  ('RX-2026-0004', 4, 'Taslima Akter', '28', '1998', 'Female', '01715667788', 'Follow-up', 'Vitals Ready', '06:00 PM', 500, 1, 'Nagad', 'NG34129ZZ', 'Central Hospital Chamber (Room 304)', 'General weakness, mild cough, throat irritation', '110/70', '80 bpm', '98.8 °F', '54 kg', '99%', '5.4 mmol/L'),
  ('RX-2026-0005', 5, 'Mohammad Ali', '60', '1966', 'Male', '01611001122', 'New', 'Waiting', '06:20 PM', 800, 1, 'Cash', '', 'Central Hospital Chamber (Room 304)', 'Joint pain, morning knee stiffness, sleep disturbance', '135/85', '74 bpm', '98.4 °F', '75 kg', '97%', '8.2 mmol/L'),
  ('RX-2026-0006', 6, 'Nusrat Jahan', '24', '2002', 'Female', '01811445566', 'Report', 'Waiting', '06:40 PM', 0, 1, 'Cash', '', 'Central Hospital Chamber (Room 304)', 'Follow-up with CBC and Dengue NS1 lab report', '115/75', '84 bpm', '98.6 °F', '50 kg', '99%', '');

-- 4. Prescriptions Table
CREATE TABLE IF NOT EXISTS prescriptions (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL,
  doctor_name TEXT DEFAULT 'Prof. Dr. Ahmed Shariful Islam',
  diagnosis TEXT,
  complaints TEXT,
  clinical_findings TEXT,
  medications_json TEXT,
  tests_json TEXT,
  advice TEXT,
  follow_up TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- Seed 2 Realistic Clinical Demo Prescriptions
INSERT OR REPLACE INTO prescriptions (
  id, patient_id, doctor_name, diagnosis, complaints, 
  clinical_findings, medications_json, tests_json, advice, follow_up
) VALUES
  (
    'RX-DOC-1001',
    'RX-2026-0001',
    'Prof. Dr. Ahmed Shariful Islam',
    'Dengue Viral Fever (Warning Phase Triage)',
    'High grade fever 3 days, retro-orbital pain, generalized severe body ache, mild nausea',
    'Flushed facies, BP 118/76 mmHg, Pulse 82 bpm, Temp 99.4 °F, SpO2 99%, No petechiae/bleeding manifestations',
    '[{"id":"dp-1","brandName":"Napa Extend","genericName":"Paracetamol","strength":"665 mg","form":"Tab","dosage":"১+০+১ (সকাল ও রাতে)","timing":"খাবার পরে","duration":"৩ দিন","instruction":"জ্বর ১০০°F এর বেশি থাকলে খাবেন। কোনো ব্যথানাশক (NSAIDs) সম্পূর্ণ নিষেধ।"},{"id":"dp-2","brandName":"Sergel","genericName":"Esomeprazole","strength":"20 mg","form":"Cap","dosage":"১+০+১ (সকাল ও রাতে)","timing":"খাবার ২০ মিনিট পূর্বে","duration":"১৪ দিন","instruction":"গ্যাস্ট্রিক প্রতিরোধের জন্য"},{"id":"dp-3","brandName":"Oral Saline (ORS)","genericName":"Electrolyte Salts","strength":"500 ml","form":"Sachet","dosage":"১ প্যাকেট করে দিনে ৩-৪ বার","timing":"খাবার পরে","duration":"৫ দিন","instruction":"প্রতিবার ৫০০ মি.লি. বিশুদ্ধ পানিতে গুলিয়ে খাবেন"}]',
    '["CBC with Platelet Count (Daily monitoring)","Dengue NS1 Antigen","SGPT / ALT","Serum Creatinine"]',
    'প্রচুর তরল খাবার (ওরস্যালাইন, ডাবের পানি, স্যুপ) গ্রহণ করুন (কমপক্ষে ৩ লিটার/দিন)। তীব্র পেটে ব্যথা বা নাক-দাঁত দিয়ে রক্তপাত হলে তাৎক্ষণিক হাসপাতালে ভর্তি হবেন।',
    'প্রতিদিন সিবিসি (প্লেটলেট) রিপোর্টসহ চেম্বারে আসবেন'
  ),
  (
    'RX-DOC-1002',
    'RX-2026-0002',
    'Prof. Dr. Ahmed Shariful Islam',
    'Primary Essential Hypertension (Stage-1)',
    'Morning occipital headache, neck tightness, occasional vertigo',
    'BP 145/90 mmHg, Pulse 78 bpm regular, Temp 98.4 °F, S1 S2 heard, No peripheral edema',
    '[{"id":"htn-1","brandName":"Bizoran","genericName":"Olmesartan + Amlodipine","strength":"20/5 mg","form":"Tab","dosage":"১+০+০ (সকালে)","timing":"সকালে খাবার পরে","duration":"চলবে","instruction":"প্রতিদিন একই সময়ে খাবেন"},{"id":"htn-2","brandName":"Calbo D","genericName":"Calcium + Vit D3","strength":"500 mg","form":"Tab","dosage":"০+০+১ (শুধু রাতে)","timing":"রাতে খাবার পরে","duration":"১ মাস","instruction":"হাড় ও পেশীর সুস্থতায়"}]',
    '["Serum Lipid Profile (Fasting)","Serum Creatinine","Serum Electrolytes","ECG (12 Leads)","Urine R/M/E"]',
    'অতিরিক্ত পাতে কাঁচা লবণ খাওয়া সম্পূর্ণ বর্জন করুন। প্রতিদিন অন্তত ৩০ মিনিট দ্রুত হাঁটুন। ধূমপান ও মানসিক চাপ পরিহার করুন।',
    '৩ সপ্তাহ পর ব্লাড প্রেশার চার্ট ও ল্যাব রিপোর্টসহ আসবেন'
  );

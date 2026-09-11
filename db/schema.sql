-- Doctor Serial Rx Database Schema
-- Dedicated Cloudflare D1 Database for Chamber & E-Prescription Management

CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  patient_uid TEXT,
  serial_no INTEGER NOT NULL,
  name TEXT NOT NULL,
  relation TEXT DEFAULT 'Self',
  age TEXT,
  birth_year INTEGER,
  gender TEXT,
  phone TEXT NOT NULL,
  address TEXT,
  visit_type TEXT DEFAULT 'New',
  status TEXT DEFAULT 'Waiting',
  time_slot TEXT,
  fee INTEGER DEFAULT 1000,
  paid INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS patient_profiles (
  patient_uid TEXT PRIMARY KEY,
  phone TEXT NOT NULL,
  full_name TEXT NOT NULL,
  relation TEXT DEFAULT 'Self',
  gender TEXT DEFAULT 'Male',
  birth_year INTEGER,
  address TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_patient_profiles_phone ON patient_profiles(phone);

CREATE TABLE IF NOT EXISTS advice_templates (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  language TEXT DEFAULT 'bn',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS custom_medicines (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  generic TEXT,
  strength TEXT,
  form TEXT,
  company TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vitals (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL,
  bp TEXT,
  pulse TEXT,
  temp TEXT,
  weight TEXT,
  blood_glucose TEXT,
  spo2 TEXT,
  recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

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

CREATE TABLE IF NOT EXISTS chamber_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Seed initial chamber settings
INSERT OR IGNORE INTO chamber_settings (key, value) VALUES
  ('chamber_name', 'Central Hospital Chamber (Room 304)'),
  ('doctor_name', 'Prof. Dr. Ahmed Shariful Islam'),
  ('doctor_degrees', 'MBBS, FCPS (Medicine), FRCP (Edinburgh)'),
  ('doctor_bmdc', 'A-42109'),
  ('hotline', '01788326333'),
  ('branding', 'Mehedi IT Solution | mehediit.com');


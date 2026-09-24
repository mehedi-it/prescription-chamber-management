// src/utils/api.ts
// API client for Doctor Serial Rx connecting to Cloudflare D1 backend

export interface PatientApiRecord {
  id: string;
  patient_uid?: string;
  serial_no: number;
  name: string;
  relation?: string;
  age?: string;
  birth_year?: number | string;
  gender: string;
  phone: string;
  address?: string;
  visit_type: string;
  status: string; // 'Waiting' | 'Vitals Ready' | 'Inside Cabin' | 'Completed' | 'Missed'
  time_slot?: string;
  fee: number;
  paid: number | boolean;
  payment_method?: string;
  trx_id?: string;
  chamber_name?: string;
  complaints?: string;
  bp?: string;
  pulse?: string;
  temp?: string;
  weight?: string;
  spo2?: string;
  blood_glucose?: string;
  created_at?: string;
}

export interface PatientProfile {
  patient_uid: string;
  phone: string;
  full_name: string;
  relation: string; // 'Self' | 'Wife' | 'Husband' | 'Son' | 'Daughter' | 'Father' | 'Mother' | 'Other'
  gender: string;
  birth_year: number;
  address?: string;
  created_at?: string;
}

export interface AdviceTemplate {
  id: string;
  text: string;
  category?: string;
  language?: string;
  created_at?: string;
}

const API_BASE = '/api';

// Dynamic age helper calculation based on birth_year
export function getCalculatedAge(birthYear?: number | string | null, fallbackAge?: string): string {
  if (birthYear) {
    const y = typeof birthYear === 'string' ? parseInt(birthYear, 10) : birthYear;
    if (!isNaN(y) && y > 1900 && y <= new Date().getFullYear()) {
      const age = new Date().getFullYear() - y;
      return `${age} Yrs`;
    }
  }
  if (fallbackAge) {
    const num = parseInt(fallbackAge.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(num)) return `${num} Yrs`;
    return fallbackAge;
  }
  return 'Adult';
}

export function computeBirthYearFromAge(ageNum: number | string): number {
  const currentYear = new Date().getFullYear();
  const a = typeof ageNum === 'string' ? parseInt(ageNum.replace(/[^0-9]/g, ''), 10) : ageNum;
  if (!isNaN(a) && a >= 0 && a < 130) {
    return currentYear - a;
  }
  return currentYear - 30; // default 30 yrs
}

export async function getSerials(status?: string, search?: string): Promise<PatientApiRecord[]> {
  try {
    const params = new URLSearchParams();
    if (status && status !== 'All') params.set('status', status);
    if (search) params.set('search', search);

    const res = await fetch(`${API_BASE}/serials?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to load serials');
    const data = await res.json();
    return data.patients || [];
  } catch (err) {
    console.warn('API getSerials error:', err);
    return [];
  }
}

export async function createSerial(payload: {
  patient_uid?: string;
  name: string;
  relation?: string;
  phone: string;
  age?: string;
  birth_year?: number | string;
  gender?: string;
  visit_type?: string;
  payment_method?: string;
  trx_id?: string;
  complaints?: string;
  fee?: number;
  paid?: boolean;
}): Promise<{ success: boolean; serialNo: number; id: string; patient?: PatientApiRecord }> {
  const res = await fetch(`${API_BASE}/serials`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to create serial');
  }
  return res.json();
}

export async function updateVitals(
  id: string,
  vitals: {
    bp?: string;
    pulse?: string;
    temp?: string;
    weight?: string;
    spo2?: string;
    blood_glucose?: string;
    complaints?: string;
  }
): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/serials/${encodeURIComponent(id)}/vitals`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(vitals),
    });
    return res.ok;
  } catch (err) {
    console.error('API updateVitals error:', err);
    return false;
  }
}

export async function updateSerialStatus(
  id: string,
  statusOrOptions: string | { status?: string; paid?: boolean; payment_method?: string },
  paid?: boolean,
  paymentMethod?: string
): Promise<boolean> {
  let bodyPayload: { status?: string; paid?: boolean; payment_method?: string } = {};
  if (typeof statusOrOptions === 'string') {
    bodyPayload = { status: statusOrOptions, paid, payment_method: paymentMethod };
  } else {
    bodyPayload = statusOrOptions;
  }
  try {
    const res = await fetch(`${API_BASE}/serials/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyPayload),
    });
    return res.ok;
  } catch (err) {
    console.error('API updateSerialStatus error:', err);
    return false;
  }
}

export async function savePrescription(payload: {
  patient_id: string;
  patient_uid?: string;
  patient_name?: string;
  phone?: string;
  doctor_name?: string;
  diagnosis?: string;
  complaints?: string;
  clinical_findings?: string;
  medications?: any[];
  tests?: any[];
  advice?: string;
  follow_up?: string;
}): Promise<{ success: boolean; prescription_id: string }> {
  const token = localStorage.getItem('doctor_token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}/prescriptions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to save prescription');
  }
  return res.json();
}

export async function getPrescriptions(query: {
  phone?: string;
  birth_year?: string;
  patient_id?: string;
  patient_uid?: string;
  search?: string;
}): Promise<any[]> {
  try {
    const params = new URLSearchParams();
    if (query.phone) params.set('phone', query.phone);
    if (query.birth_year) params.set('birth_year', query.birth_year);
    if (query.patient_id) params.set('patient_id', query.patient_id);
    if (query.patient_uid) params.set('patient_uid', query.patient_uid);
    if (query.search) params.set('search', query.search);

    const res = await fetch(`${API_BASE}/prescriptions?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch prescriptions');
    const data = await res.json();
    return data.prescriptions || [];
  } catch (err) {
    console.warn('API getPrescriptions error:', err);
    return [];
  }
}

export async function getPrescriptionById(id: string): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE}/prescriptions/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.prescription || null;
  } catch (err) {
    console.warn('API getPrescriptionById error:', err);
    return null;
  }
}

// ----------------------------------------------------------------------------
// ZERO-DUPLICATE FAMILY PATIENT DIRECTORY APIs
// ----------------------------------------------------------------------------

export async function getFamilyMembersByPhone(phone: string): Promise<PatientProfile[]> {
  const cleanPhone = phone.trim().replace(/[^0-9]/g, '');
  if (cleanPhone.length < 8) return [];
  try {
    const res = await fetch(`${API_BASE}/patients/by-phone?phone=${encodeURIComponent(cleanPhone)}`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.family_members || [];
  } catch (err) {
    console.warn('getFamilyMembersByPhone error:', err);
    return [];
  }
}

export async function savePatientProfile(profile: {
  patient_uid?: string;
  phone: string;
  full_name: string;
  relation: string;
  gender: string;
  birth_year: number;
  address?: string;
}): Promise<PatientProfile | null> {
  try {
    const res = await fetch(`${API_BASE}/patients/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.profile || null;
  } catch (err) {
    console.warn('savePatientProfile error:', err);
    return null;
  }
}

// ----------------------------------------------------------------------------
// PRESCRIPTION HISTORY API
// ----------------------------------------------------------------------------

export async function getPatientPrescriptionHistory(params: {
  patient_uid?: string;
  phone?: string;
  patient_id?: string;
}): Promise<any[]> {
  try {
    const searchParams = new URLSearchParams();
    if (params.patient_uid) searchParams.set('patient_uid', params.patient_uid);
    if (params.phone) searchParams.set('phone', params.phone);
    if (params.patient_id) searchParams.set('patient_id', params.patient_id);

    const res = await fetch(`${API_BASE}/prescriptions/history?${searchParams.toString()}`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.history || [];
  } catch (err) {
    console.warn('getPatientPrescriptionHistory error:', err);
    return [];
  }
}

// ----------------------------------------------------------------------------
// REUSABLE ADVICE TEMPLATES API
// ----------------------------------------------------------------------------

export async function getAdviceTemplatesApi(): Promise<AdviceTemplate[]> {
  try {
    const res = await fetch(`${API_BASE}/advice-templates`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.templates || [];
  } catch (err) {
    console.warn('getAdviceTemplatesApi error:', err);
    return [];
  }
}

export async function saveAdviceTemplateApi(text: string, category = 'general'): Promise<AdviceTemplate | null> {
  try {
    const res = await fetch(`${API_BASE}/advice-templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, category }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.template || null;
  } catch (err) {
    console.warn('saveAdviceTemplateApi error:', err);
    return null;
  }
}

export async function deleteAdviceTemplateApi(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/advice-templates/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return res.ok;
  } catch (err) {
    console.warn('deleteAdviceTemplateApi error:', err);
    return false;
  }
}

// ----------------------------------------------------------------------------
// CUSTOM MEDICINE APIs
// ----------------------------------------------------------------------------

export async function saveCustomMedicineApi(med: {
  id?: string;
  brand: string;
  generic?: string;
  strength?: string;
  form?: string;
  company?: string;
}): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/medicines/custom`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(med),
    });
    return await res.json();
  } catch (err) {
    console.warn('saveCustomMedicineApi error:', err);
    return null;
  }
}

export async function getCustomMedicinesApi(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/medicines/custom`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.medicines || [];
  } catch (err) {
    console.warn('getCustomMedicinesApi error:', err);
    return [];
  }
}

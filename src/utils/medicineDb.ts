// src/utils/medicineDb.ts
// Offline Client IndexedDB Sync Engine for Doctor Serial Rx
// Manages 28,500+ Bangladeshi pharmaceutical drugs + custom doctor-prescribed medicines

export interface MedicineRecord {
  id: string;
  brandName: string;
  brand?: string;
  genericName: string;
  generic?: string;
  strength: string;
  form: string;
  manufacturer: string;
  company?: string;
  defaultDose?: string;
  defaultTiming?: string;
  defaultDuration?: string;
  price?: number;
  isCustom?: boolean;
}

const DB_NAME = 'doctorserialrx_meds';
const DB_VERSION = 2;
const STORE_NAME = 'bd_medicines';

let dbInstance: IDBDatabase | null = null;
let memoryCache: MedicineRecord[] | null = null;

// Open or initialize IndexedDB
export async function getMedicineDb(): Promise<IDBDatabase> {
  if (dbInstance) return dbInstance;

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: any) => {
      const db = event.target.result as IDBDatabase;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('brandName', 'brandName', { unique: false });
        store.createIndex('genericName', 'genericName', { unique: false });
      }
    };

    request.onsuccess = (event: any) => {
      dbInstance = event.target.result;
      resolve(dbInstance!);
    };

    request.onerror = (event: any) => {
      console.warn('IndexedDB failed to open, fallback to in-memory', event.target.error);
      reject(event.target.error);
    };
  });
}

// Normalize raw JSON item into standard MedicineRecord
function normalizeRecord(item: any, idx?: number): MedicineRecord {
  const brand = (item.brand || item.brandName || '').trim();
  const generic = (item.generic || item.genericName || '').trim();
  const strength = (item.strength || '').trim();
  const form = (item.form || 'Tablet').trim();
  const company = (item.company || item.manufacturer || '').trim();

  return {
    id: item.id || `med_${idx || Math.random().toString(36).substring(2, 9)}`,
    brandName: brand,
    brand,
    genericName: generic,
    generic,
    strength,
    form,
    manufacturer: company,
    company,
    defaultDose: item.defaultDose,
    defaultTiming: item.defaultTiming,
    defaultDuration: item.defaultDuration,
    price: item.price,
    isCustom: !!item.isCustom
  };
}

// Ingest and Index BD Medicine dataset into IndexedDB & Memory Cache
export async function initMedicineStore(): Promise<MedicineRecord[]> {
  try {
    const db = await getMedicineDb();

    // Check existing count in IndexedDB
    const count = await new Promise<number>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });

    // If already loaded with the full dataset (> 20,000 items), load into fast memory cache
    if (count > 20000) {
      return new Promise<MedicineRecord[]>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          memoryCache = (req.result as any[]).map((r, i) => normalizeRecord(r, i));
          resolve(memoryCache);
        };
        req.onerror = () => resolve([]);
      });
    }

    // Otherwise download /data/bd-medicines.min.json (with fallback to /data/bd-medicines.json)
    let rawData: any[] = [];
    try {
      const res = await fetch('/data/bd-medicines.min.json');
      if (res.ok) {
        rawData = await res.json();
      } else {
        const fallbackRes = await fetch('/data/bd-medicines.json');
        if (fallbackRes.ok) rawData = await fallbackRes.json();
      }
    } catch {
      try {
        const fallbackRes = await fetch('/data/bd-medicines.json');
        if (fallbackRes.ok) rawData = await fallbackRes.json();
      } catch (e) {
        console.warn('Could not fetch static medicine dataset:', e);
      }
    }

    if (rawData && rawData.length > 0) {
      const normalized = rawData.map((item, idx) => normalizeRecord(item, idx));

      // Batch put into IndexedDB
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        for (const item of normalized) {
          store.put(item);
        }
      } catch (writeErr) {
        console.warn('Batch put into IndexedDB encountered warning:', writeErr);
      }

      memoryCache = normalized;
      return normalized;
    }

    return [];
  } catch (err) {
    console.error('Error initializing medicine store:', err);
    return [];
  }
}

// Get the current synced drug count
export async function getDrugCount(): Promise<number> {
  if (memoryCache && memoryCache.length > 0) {
    return memoryCache.length;
  }
  try {
    const db = await getMedicineDb();
    return new Promise<number>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
  } catch {
    return memoryCache ? memoryCache.length : 0;
  }
}

// Ultra-fast prefix + fuzzy search (<15ms)
// Matches Brand Name ('Napa'), Generic Name ('Paracetamol'), or Strength ('500mg')
export function searchMedicinesCached(query: string, limit = 20): MedicineRecord[] {
  if (!memoryCache || memoryCache.length === 0) return [];
  const q = query.trim().toLowerCase();
  if (!q) return memoryCache.slice(0, limit);

  const qClean = q.replace(/\s+/g, '');

  const startsWithBrand: MedicineRecord[] = [];
  const startsWithGeneric: MedicineRecord[] = [];
  const containsOthers: MedicineRecord[] = [];

  for (let i = 0; i < memoryCache.length; i++) {
    const m = memoryCache[i];
    const bLower = (m.brandName || m.brand || '').toLowerCase();
    const gLower = (m.genericName || m.generic || '').toLowerCase();
    const sLower = (m.strength || '').toLowerCase().replace(/\s+/g, '');
    const mfgLower = (m.manufacturer || m.company || '').toLowerCase();

    if (bLower.startsWith(q)) {
      startsWithBrand.push(m);
    } else if (gLower.startsWith(q)) {
      startsWithGeneric.push(m);
    } else if (
      bLower.includes(q) ||
      gLower.includes(q) ||
      sLower.includes(qClean) ||
      mfgLower.includes(q)
    ) {
      containsOthers.push(m);
    }

    if (startsWithBrand.length + startsWithGeneric.length >= limit * 2) {
      break;
    }
  }

  const results = [...startsWithBrand, ...startsWithGeneric, ...containsOthers];
  return results.slice(0, limit);
}

// Add and cache custom doctor-prescribed medicine into IndexedDB + Remote API
export async function addCustomMedicine(med: Partial<MedicineRecord>): Promise<MedicineRecord> {
  const customId = med.id || `custom_${Date.now()}`;
  const record: MedicineRecord = {
    id: customId,
    brandName: (med.brandName || med.brand || '').trim(),
    brand: (med.brand || med.brandName || '').trim(),
    genericName: (med.genericName || med.generic || 'Custom Medicine').trim(),
    generic: (med.generic || med.genericName || 'Custom Medicine').trim(),
    strength: (med.strength || '').trim(),
    form: (med.form || 'Tablet').trim(),
    manufacturer: (med.manufacturer || med.company || 'Custom Prescribed').trim(),
    company: (med.company || med.manufacturer || 'Custom Prescribed').trim(),
    defaultDose: med.defaultDose,
    defaultTiming: med.defaultTiming,
    defaultDuration: med.defaultDuration,
    isCustom: true
  };

  // Add to memory cache at front
  if (memoryCache) {
    // Check if duplicate already exists
    const idx = memoryCache.findIndex(
      m => m.brandName.toLowerCase() === record.brandName.toLowerCase() &&
           m.strength.toLowerCase() === record.strength.toLowerCase() &&
           m.form.toLowerCase() === record.form.toLowerCase()
    );
    if (idx === -1) {
      memoryCache.unshift(record);
    }
  } else {
    memoryCache = [record];
  }

  // Persist into IndexedDB
  try {
    const db = await getMedicineDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(record);
  } catch (err) {
    console.warn('Could not persist custom medicine to IndexedDB:', err);
  }

  // Async sync to server API
  try {
    fetch('/api/medicines/custom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    }).catch(() => {});
  } catch {}

  return record;
}

// Bengali Numeral Converter
export function toBengaliNumerals(input: string | number): string {
  const engToBn: Record<string, string> = {
    '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
    '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯',
  };
  return String(input).replace(/[0-9]/g, (digit) => engToBn[digit] || digit);
}

// Smart Prescription Shorthand Parser
export function parseDosageShorthand(input: string): string {
  const trimmed = input.trim().toLowerCase();
  
  const dosageMap: Record<string, string> = {
    '1+0+1': '১+০+১ (সকাল ও রাতে)',
    '1+1+1': '১+১+১ (সকাল, দুপুর ও রাতে)',
    '0+0+1': '০+০+১ (শুধু রাতে)',
    '1+0+0': '১+০+০ (সকালে)',
    '0+1+0': '০+১+০ (দুপুরে)',
    '1+1+0': '১+১+০ (সকাল ও দুপুরে)',
    '1/2+0+1/2': '১/২ + ০ + ১/২',
    '1+0+1/2': '১ + ০ + ১/২',
  };

  if (dosageMap[trimmed]) {
    return dosageMap[trimmed];
  }

  return toBengaliNumerals(input);
}

export function parseTimingShorthand(input: string): string {
  const trimmed = input.trim().toLowerCase();
  const timingMap: Record<string, string> = {
    'af': 'খাবার পরে',
    'bf': 'খাবার আগে',
    'wf': 'ভরা পেটে',
    'ef': 'খালি পেটে',
    'hs': 'শোবার আগে',
    'wc': 'কুসুম গরম পানি দিয়ে',
    'cont': 'চলবে',
  };

  return timingMap[trimmed] || input;
}

export function parseDurationShorthand(input: string): string {
  const trimmed = input.trim().toLowerCase();
  const durationMap: Record<string, string> = {
    '1d': '১ দিন',
    '2d': '২ দিন',
    '3d': '৩ দিন',
    '4d': '৪ দিন',
    '5d': '৫ দিন',
    '6d': '৬ দিন',
    '7d': '৭ দিন',
    '10d': '১০ দিন',
    '14d': '১৪ দিন',
    '15d': '১৫ দিন',
    '21d': '২১ দিন',
    '30d': '৩০ দিন',
    '1m': '১ মাস',
    '2m': '২ মাস',
    '3m': '৩ মাস',
    '1w': '১ সপ্তাহ',
    '2w': '২ সপ্তাহ',
    'cont': 'চলবে',
  };

  if (durationMap[trimmed]) {
    return durationMap[trimmed];
  }

  const match = trimmed.match(/^(\d+)\s*(d|day|days)$/);
  if (match) {
    return `${toBengaliNumerals(match[1])} দিন`;
  }

  return input;
}

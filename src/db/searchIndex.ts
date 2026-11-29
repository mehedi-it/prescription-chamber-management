import { localDb, type LocalMedicine, type LocalPatient } from './localDb';

const medicineIndex = new Map<string, { searchText: string; item: LocalMedicine }>();
const patientIndex = new Map<string, { searchText: string; item: LocalPatient }>();

export async function rebuildSearchIndexes(): Promise<void> {
  const [medicines, patients] = await Promise.all([
    localDb.medicines.toArray(),
    localDb.patients.toArray(),
  ]);

  medicineIndex.clear();
  for (const m of medicines) {
    medicineIndex.set(m.id, {
      searchText: `${m.brand_name} ${m.generic_name} ${m.strength || ''} ${m.manufacturer || ''}`.toLowerCase(),
      item: m,
    });
  }

  patientIndex.clear();
  for (const p of patients) {
    patientIndex.set(p.id, {
      searchText: `${p.full_name} ${p.phone}`.toLowerCase(),
      item: p,
    });
  }
}

export function searchMedicinesSync(query: string, limit = 30): LocalMedicine[] {
  const q = query.trim().toLowerCase();
  const out: LocalMedicine[] = [];
  for (const entry of medicineIndex.values()) {
    if (!q || entry.searchText.includes(q)) {
      out.push(entry.item);
      if (out.length >= limit) break;
    }
  }
  return out;
}

export function searchPatientsSync(query: string, limit = 25): LocalPatient[] {
  const q = query.trim().toLowerCase();
  const out: LocalPatient[] = [];
  for (const entry of patientIndex.values()) {
    if (!q || entry.searchText.includes(q)) {
      out.push(entry.item);
      if (out.length >= limit) break;
    }
  }
  return out;
}

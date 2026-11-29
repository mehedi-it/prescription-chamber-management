import Dexie, { type Table } from 'dexie';

export interface LocalRecord {
  id: string;
  updated_at?: string;
  [key: string]: unknown;
}

export interface LocalMedicine {
  id: string;
  brand_name: string;
  generic_name: string;
  strength?: string;
  dosage_form?: string;
  manufacturer?: string;
}

export interface LocalPatient {
  id: string;
  full_name: string;
  phone: string;
  age?: number;
  gender?: string;
  updated_at?: string;
}

export interface SyncQueueRow {
  id: string;
  table: string;
  op: 'upsert' | 'delete';
  recordId: string;
  payload: string;
  clientUpdatedAt: string;
  status: 'pending' | 'synced';
  syncedAt?: string;
}

export interface MetaStateRow {
  key: string;
  value: string;
  updatedAt: string;
}

export class DoctorSerialDB extends Dexie {
  users!: Table<LocalRecord, string>;
  doctors!: Table<LocalRecord, string>;
  patients!: Table<LocalPatient, string>;
  appointments!: Table<LocalRecord, string>;
  prescriptions!: Table<LocalRecord, string>;
  prescription_items!: Table<LocalRecord, string>;
  medicines!: Table<LocalMedicine, string>;
  diagnostic_tests!: Table<LocalRecord, string>;
  sync_queue!: Table<SyncQueueRow, string>;
  meta_state!: Table<MetaStateRow, string>;

  constructor() {
    super('doctor_serial_rx_db');
    this.version(1).stores({
      users: 'id, username, role',
      doctors: 'id, full_name, bmdc_no',
      patients: 'id, phone, full_name, updated_at',
      appointments: 'id, patient_id, appointment_date, status, serial_no',
      prescriptions: 'id, patient_id, doctor_id, created_at',
      prescription_items: 'id, prescription_id, medicine_name',
      medicines: 'id, brand_name, generic_name, manufacturer',
      diagnostic_tests: 'id, name, category',
      sync_queue: 'id, table, recordId, status, clientUpdatedAt, syncedAt',
      meta_state: 'key',
    });
  }
}

export const localDb = new DoctorSerialDB();

export async function initializeLocalDatabase(): Promise<void> {
  const userCount = await localDb.users.count();
  if (userCount === 0) {
    await localDb.users.bulkPut([
      { id: 'usr-doc-01', email: 'doctor@mehediit.com', username: 'doctor', full_name: 'Dr. A. Shariful Islam', role: 'doctor' },
      { id: 'usr-comp-01', email: 'compounder@mehediit.com', username: 'compounder', full_name: 'Md. Rafiqul Alam', role: 'compounder' },
      { id: 'usr-admin-01', email: 'admin@mehediit.com', username: 'admin', full_name: 'Chamber Admin', role: 'admin' },
      { id: 'usr-tv-01', email: 'tv@mehediit.com', username: 'tv', full_name: 'Waiting Room TV', role: 'tv' },
    ]);
  }
}

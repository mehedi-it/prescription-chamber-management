import { localDb, type SyncQueueRow } from '../db/localDb';

export type SyncStatus = 'synced' | 'offline' | 'syncing';

export async function enqueueSync(
  table: string,
  recordId: string,
  op: 'upsert' | 'delete',
  payload: unknown
): Promise<void> {
  const row: SyncQueueRow = {
    id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    table,
    op,
    recordId,
    payload: JSON.stringify(payload),
    clientUpdatedAt: new Date().toISOString(),
    status: 'pending',
  };
  await localDb.sync_queue.put(row);
}

export async function getPendingSyncCount(): Promise<number> {
  return localDb.sync_queue.where('status').equals('pending').count();
}

export async function runSyncNow(): Promise<{ synced: number; error?: string }> {
  if (!navigator.onLine) {
    return { synced: 0, error: 'Offline' };
  }

  const pending = await localDb.sync_queue.where('status').equals('pending').toArray();
  if (pending.length === 0) {
    return { synced: 0 };
  }

  const latestMap = new Map<string, SyncQueueRow>();
  for (const item of pending) {
    latestMap.set(`${item.table}:${item.recordId}`, item);
  }
  const deduplicated = Array.from(latestMap.values());

  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: deduplicated }),
    });
    if (!res.ok) throw new Error(`Sync HTTP ${res.status}`);

    const now = new Date().toISOString();
    await localDb.sync_queue.bulkPut(
      pending.map((item) => ({ ...item, status: 'synced' as const, syncedAt: now }))
    );

    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const staleIds = await localDb.sync_queue
      .filter((item) => item.status === 'synced' && Boolean(item.syncedAt && item.syncedAt < cutoff))
      .primaryKeys();
    if (staleIds.length > 0) {
      await localDb.sync_queue.bulkDelete(staleIds);
    }

    return { synced: deduplicated.length };
  } catch (err) {
    return { synced: 0, error: err instanceof Error ? err.message : 'Sync failed' };
  }
}

export async function exportFullBackupJson(): Promise<string> {
  const [users, doctors, patients, appointments, prescriptions, prescription_items, medicines, diagnostic_tests] =
    await Promise.all([
      localDb.users.toArray(),
      localDb.doctors.toArray(),
      localDb.patients.toArray(),
      localDb.appointments.toArray(),
      localDb.prescriptions.toArray(),
      localDb.prescription_items.toArray(),
      localDb.medicines.toArray(),
      localDb.diagnostic_tests.toArray(),
    ]);

  return JSON.stringify(
    {
      app: 'Doctor Serial Rx by Mehedi IT Solution',
      exportedAt: new Date().toISOString(),
      version: 1,
      data: { users, doctors, patients, appointments, prescriptions, prescription_items, medicines, diagnostic_tests },
    },
    null,
    2
  );
}

export async function restoreFullBackupJson(jsonText: string): Promise<number> {
  const parsed = JSON.parse(jsonText) as { data?: Record<string, unknown[]> };
  const data = parsed.data;
  if (!data || typeof data !== 'object') throw new Error('Invalid backup file format');

  let count = 0;
  await localDb.transaction(
    'rw',
    [
      localDb.users,
      localDb.doctors,
      localDb.patients,
      localDb.appointments,
      localDb.prescriptions,
      localDb.prescription_items,
      localDb.medicines,
      localDb.diagnostic_tests,
    ],
    async () => {
      const keys: Array<keyof typeof localDb> = [
        'users',
        'doctors',
        'patients',
        'appointments',
        'prescriptions',
        'prescription_items',
        'medicines',
        'diagnostic_tests',
      ];
      for (const k of keys) {
        const rows = data[k as string];
        if (Array.isArray(rows) && rows.length > 0) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (localDb[k] as any).bulkPut(rows);
          count += rows.length;
        }
      }
    }
  );
  return count;
}

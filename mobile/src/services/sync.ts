import type { BentoData } from '@/types/store';
import { loadSyncState, saveSyncState, type SyncState } from './storage';

export async function syncNow(data: BentoData, online: boolean): Promise<SyncState> {
  const state = await loadSyncState();
  const next: SyncState = {
    ...state,
    online,
    pendingChanges: online ? 0 : state.pendingChanges + 1,
    lastSyncedAt: online ? new Date().toISOString() : state.lastSyncedAt,
  };
  // Placeholder for remote API sync. Offline-first: data is always saved locally.
  // When remoteEndpoint is configured, push/pull should happen here.
  void data;
  await saveSyncState(next);
  return next;
}

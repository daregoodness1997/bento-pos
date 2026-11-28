import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { defaultSyncState, loadData, loadSyncState, saveData, type SyncState } from '@/services/storage';
import { syncNow } from '@/services/sync';
import { createSeedData } from '@/store/seed';
import type { AppUser, BentoData, Role } from '@/types/store';

type StoreContextValue = {
  data: BentoData;
  ready: boolean;
  sync: SyncState;
  currentUser: AppUser | null;
  signIn: (email: string, password: string) => boolean;
  signOut: () => void;
  bootstrapOwner: (input: { name: string; email: string; password: string; pin: string }) => Promise<boolean>;
  completeSetup: () => Promise<void>;
  updateData: (updater: (current: BentoData) => BentoData) => Promise<void>;
  setOnline: (online: boolean) => Promise<void>;
};

const StoreContext = createContext<StoreContextValue | null>(null);
const uid = () => Math.random().toString(36).slice(2, 10);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<BentoData>(createSeedData());
  const [ready, setReady] = useState(false);
  const [sync, setSync] = useState<SyncState>(defaultSyncState());

  useEffect(() => {
    (async () => {
      const [loaded, syncState] = await Promise.all([loadData(), loadSyncState()]);
      setData(loaded);
      setSync(syncState);
      setReady(true);
    })();
  }, []);

  const persist = useCallback(async (next: BentoData, online = sync.online) => {
    setData(next);
    await saveData(next);
    const nextSync = await syncNow(next, online);
    setSync(nextSync);
  }, [sync.online]);

  const updateData = useCallback(async (updater: (current: BentoData) => BentoData) => {
    const next = updater(data);
    await persist(next);
  }, [data, persist]);

  const signIn = useCallback((email: string, password: string) => {
    const user = data.users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (!user) return false;
    void persist({ ...data, sessionUserId: user.id, locked: false });
    return true;
  }, [data, persist]);

  const signOut = useCallback(() => { void persist({ ...data, sessionUserId: null, locked: false }); }, [data, persist]);

  const bootstrapOwner = useCallback(async (input: { name: string; email: string; password: string; pin: string }) => {
    if (data.users.length > 0) return false;
    const now = new Date().toISOString();
    const owner: AppUser = {
      id: uid(), name: input.name.trim(), email: input.email.trim().toLowerCase(), password: input.password,
      role: 'Owner' as Role, pin: input.pin, initials: input.name.trim().split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || 'OW', createdAt: now,
    };
    await persist({ ...data, users: [owner], sessionUserId: owner.id, locked: false, settings: { ...data.settings, setupComplete: false } });
    return true;
  }, [data, persist]);

  const setOnline = useCallback(async (online: boolean) => {
    const nextSync = await syncNow(data, online);
    setSync(nextSync);
  }, [data]);

  const completeSetup = useCallback(async () => {
    await persist({ ...data, settings: { ...data.settings, setupComplete: true } });
  }, [data, persist]);

  const currentUser = useMemo(() => data.users.find((u) => u.id === data.sessionUserId) ?? null, [data.users, data.sessionUserId]);

  const value = useMemo(() => ({ data, ready, sync, currentUser, signIn, signOut, bootstrapOwner, completeSetup, updateData, setOnline }), [data, ready, sync, currentUser, signIn, signOut, bootstrapOwner, completeSetup, updateData, setOnline]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}

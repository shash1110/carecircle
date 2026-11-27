import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppData, AppNotification, EmergencyEvent } from '../types';
import { activeAdapter } from '../services/storage';
import { uid } from '../lib/utils';

type ListKey = {
  [K in keyof AppData]: AppData[K] extends { id: string }[] ? K : never;
}[keyof AppData];

type Item<K extends ListKey> = AppData[K] extends (infer U)[] ? U : never;

interface DataCtx {
  data: AppData;
  update: (fn: (d: AppData) => AppData) => void;
  add: <K extends ListKey>(key: K, item: Omit<Item<K>, 'id'> & { id?: string }) => string;
  edit: <K extends ListKey>(key: K, id: string, patch: Partial<Item<K>>) => void;
  remove: <K extends ListKey>(key: K, id: string) => void;
  notify: (n: Omit<AppNotification, 'id' | 'time' | 'read'>) => void;
  logEmergency: (e: Omit<EmergencyEvent, 'id' | 'time'>) => void;
  resetDemo: () => void;
}

const Ctx = createContext<DataCtx | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => activeAdapter.load());

  useEffect(() => {
    activeAdapter.save(data);
  }, [data]);

  // Keep multiple open tabs in sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'carecircle:data') setData(activeAdapter.load());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const update = useCallback((fn: (d: AppData) => AppData) => setData((d) => fn(d)), []);

  const add = useCallback(<K extends ListKey>(key: K, item: Omit<Item<K>, 'id'> & { id?: string }) => {
    const id = item.id ?? uid();
    setData((d) => ({ ...d, [key]: [{ ...item, id }, ...(d[key] as unknown[])] }));
    return id;
  }, []);

  const edit = useCallback(<K extends ListKey>(key: K, id: string, patch: Partial<Item<K>>) => {
    setData((d) => ({
      ...d,
      [key]: (d[key] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }));
  }, []);

  const remove = useCallback(<K extends ListKey>(key: K, id: string) => {
    setData((d) => ({ ...d, [key]: (d[key] as { id: string }[]).filter((x) => x.id !== id) }));
  }, []);

  const notify = useCallback((n: Omit<AppNotification, 'id' | 'time' | 'read'>) => {
    setData((d) => ({
      ...d,
      notifications: [{ ...n, id: uid(), time: new Date().toISOString(), read: false }, ...d.notifications],
    }));
  }, []);

  const logEmergency = useCallback((e: Omit<EmergencyEvent, 'id' | 'time'>) => {
    setData((d) => ({
      ...d,
      emergencyLog: [{ ...e, id: uid(), time: new Date().toISOString() }, ...d.emergencyLog],
    }));
  }, []);

  const resetDemo = useCallback(() => setData(activeAdapter.reset()), []);

  const value = useMemo(
    () => ({ data, update, add, edit, remove, notify, logEmergency, resetDemo }),
    [data, update, add, edit, remove, notify, logEmergency, resetDemo],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useData must be used inside DataProvider');
  return c;
}

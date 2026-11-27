import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Role } from '../types';
import { loadJSON, saveJSON } from '../services/storage';
import { translate, type Lang } from '../i18n/translations';

export type FontScale = 'normal' | 'large' | 'xlarge';

interface Settings {
  signedIn: boolean;
  role: Role;
  theme: 'light' | 'dark';
  fontScale: FontScale;
  largeButtons: boolean;
  language: Lang;
}

const DEFAULTS: Settings = {
  signedIn: false,
  role: 'family',
  theme: 'light',
  fontScale: 'normal',
  largeButtons: false,
  language: 'en',
};

interface SettingsCtx extends Settings {
  set: (patch: Partial<Settings>) => void;
  t: (key: string) => string;
  userName: string;
}

const Ctx = createContext<SettingsCtx | null>(null);
const KEY = 'carecircle:settings';

export const ROLE_USER: Record<Role, string> = {
  family: 'Ananya Iyer',
  elder: 'Raghavan Iyer',
  coordinator: 'Deepa Raman',
};

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Settings>(() => loadJSON(KEY, DEFAULTS));

  useEffect(() => {
    saveJSON(KEY, s);
    const root = document.documentElement;
    root.classList.toggle('dark', s.theme === 'dark');
    root.classList.toggle('large-buttons', s.largeButtons || s.role === 'elder');
    root.dataset.font = s.fontScale;
    root.lang = s.language;
  }, [s]);

  const value = useMemo<SettingsCtx>(
    () => ({
      ...s,
      set: (patch) => setS((p) => ({ ...p, ...patch })),
      t: (key) => translate(s.language, key),
      userName: ROLE_USER[s.role],
    }),
    [s],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useSettings must be used inside SettingsProvider');
  return c;
}

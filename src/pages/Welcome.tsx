import { useState } from 'react';
import { HeartHandshake, UserRound, Headset, ArrowRight, ShieldCheck, Pill, CalendarDays, Siren } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSettings } from '../store/SettingsContext';
import { Logo } from '../components/Logo';
import { Spinner } from '../components/ui';
import { cx } from '../lib/utils';
import type { Role } from '../types';
import { LANGUAGES } from '../i18n/translations';

const ROLES: { id: Role; title: string; who: string; desc: string; icon: typeof UserRound }[] = [
  { id: 'family', title: 'Family Member', who: 'Ananya Iyer · Daughter, Bengaluru', desc: 'Monitor care, medicines, visits and wellbeing remotely.', icon: HeartHandshake },
  { id: 'elder', title: 'Elderly Parent', who: 'Raghavan Iyer · 72, Chennai', desc: 'Simple large-button view with one-tap SOS and calls.', icon: UserRound },
  { id: 'coordinator', title: 'Care Coordinator', who: 'Deepa Raman · CareCircle staff', desc: 'Operations view: families, caregivers, requests, incidents.', icon: Headset },
];

export default function Welcome() {
  const { set, language, t } = useSettings();
  const [role, setRole] = useState<Role>('family');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const enter = () => {
    setLoading(true);
    setTimeout(() => {
      set({ role, signedIn: true });
      nav('/');
    }, 450);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-teal-50 dark:from-[#0b1820] dark:via-[#0b1820] dark:to-[#0f2a2a]">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-2">
        <div>
          <Logo />
          <h1 className="mt-8 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Care for your parents,<br />
            <span className="bg-gradient-to-r from-brand-600 to-teal-500 bg-clip-text text-transparent">from wherever you are.</span>
          </h1>
          <p className="mt-4 max-w-md text-lg text-ink-700 dark:text-slate-300">“{t('tagline')}”</p>
          <div className="mt-8 grid max-w-md grid-cols-2 gap-3 text-sm">
            {[
              [Pill, 'Medicine tracking'],
              [CalendarDays, 'Appointments & visits'],
              [Siren, 'One-tap SOS & calls'],
              [ShieldCheck, 'Privacy controls'],
            ].map(([I, l]) => {
              const Icon = I as typeof Pill;
              return (
                <div key={l as string} className="flex items-center gap-2 rounded-xl bg-white/70 px-3 py-2.5 font-medium shadow-card dark:bg-white/5">
                  <Icon size={18} className="text-teal-600" /> {l as string}
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-6 sm:p-8">
          <div className="mb-1 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Choose a demo profile</h2>
            <select value={language} onChange={(e) => set({ language: e.target.value as typeof language })} className="input !w-auto !py-1.5 text-xs" aria-label="Language">
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.native}</option>)}
            </select>
          </div>
          <p className="muted mb-5 text-sm">No account needed – switch roles any time from the top bar.</p>
          <div className="space-y-3" role="radiogroup">
            {ROLES.map((r) => (
              <button
                key={r.id}
                role="radio"
                aria-checked={role === r.id}
                onClick={() => setRole(r.id)}
                className={cx(
                  'flex w-full items-center gap-4 rounded-2xl border-2 p-4 text-left transition',
                  role === r.id ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-900/30' : 'border-slate-200 hover:border-slate-300 dark:border-white/10',
                )}
              >
                <span className={cx('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl', role === r.id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-ink-700 dark:bg-white/10 dark:text-slate-200')}>
                  <r.icon size={24} />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold">{r.title}</span>
                  <span className="block text-xs font-medium text-teal-700 dark:text-teal-300">{r.who}</span>
                  <span className="muted block text-sm">{r.desc}</span>
                </span>
              </button>
            ))}
          </div>
          <button onClick={enter} disabled={loading} className="btn-primary mt-6 w-full !py-3.5 !text-base">
            {loading ? <Spinner /> : <>Enter CareCircle <ArrowRight size={18} /></>}
          </button>
          <p className="muted mt-4 text-center text-xs">All data is fictional demo data stored only in your browser.</p>
        </div>
      </div>
    </div>
  );
}

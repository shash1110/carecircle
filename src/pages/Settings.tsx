import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings as SettingsIcon, Sun, Moon, Type, Languages, ShieldCheck, Database, LogOut, Download, RotateCcw, UserRound, MousePointerClick, Repeat, Smartphone } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useSettings, type FontScale } from '../store/SettingsContext';
import { useToast } from '../store/ToastContext';
import { Avatar, Card, CardHeader, ConfirmDialog, Field, Input, Notice, PageHeader, Toggle } from '../components/ui';
import { RoleSwitcher, ROLE_LABEL } from '../components/Layout';
import { LANGUAGES } from '../i18n/translations';
import { cx, downloadFile, isValidPhone, today } from '../lib/utils';
import type { PrivacySettings } from '../types';

export default function Settings() {
  const s = useSettings();
  const { data, update, resetDemo } = useData();
  const toast = useToast();
  const nav = useNavigate();
  const [reset, setReset] = useState(false);
  const [profile, setProfile] = useState({ name: data.elder.name, age: String(data.elder.age), location: data.elder.location, phone: data.elder.phone, address: data.elder.address });
  const [pErr, setPErr] = useState<Record<string, string>>({});

  const saveProfile = () => {
    const e: Record<string, string> = {};
    if (!profile.name.trim()) e.name = 'Name required';
    const age = Number(profile.age);
    if (!Number.isInteger(age) || age < 40 || age > 120) e.age = 'Enter an age between 40 and 120';
    if (!isValidPhone(profile.phone)) e.phone = 'Valid phone required';
    setPErr(e);
    if (Object.keys(e).length) return;
    update((d) => ({ ...d, elder: { ...d.elder, name: profile.name.trim(), age, location: profile.location.trim(), phone: profile.phone.trim(), address: profile.address.trim() } }));
    toast('Profile saved');
  };

  const setPrivacy = (k: keyof PrivacySettings, v: boolean) => {
    update((d) => ({ ...d, privacy: { ...d.privacy, [k]: v } }));
    toast('Privacy preference saved');
  };

  const fonts: { id: FontScale; label: string }[] = [
    { id: 'normal', label: 'Standard' },
    { id: 'large', label: 'Large' },
    { id: 'xlarge', label: 'Extra large' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Profile & Settings" subtitle="Appearance, accessibility, language, privacy and demo data." icon={<SettingsIcon size={22} />} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Account" icon={<UserRound size={18} />} />
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <Avatar name={s.userName} size="lg" />
              <div>
                <p className="font-bold">{s.userName}</p>
                <p className="muted text-sm">{ROLE_LABEL[s.role]} · demo account</p>
              </div>
            </div>
            <div>
              <p className="label flex items-center gap-2"><Repeat size={15} /> Switch demo role</p>
              <RoleSwitcher />
            </div>
            <button className="btn-secondary w-full text-red-600" onClick={() => { s.set({ signedIn: false }); nav('/'); }}><LogOut size={16} /> Log out</button>
          </div>
        </Card>

        <Card>
          <CardHeader title="Elder profile" subtitle="Shown across the family and coordinator views" icon={<UserRound size={18} />} />
          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
            <Field label="Name" error={pErr.name}><Input value={profile.name} invalid={!!pErr.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></Field>
            <Field label="Age" error={pErr.age}><Input type="number" value={profile.age} invalid={!!pErr.age} onChange={(e) => setProfile({ ...profile, age: e.target.value })} /></Field>
            <Field label="City"><Input value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} /></Field>
            <Field label="Phone" error={pErr.phone}><Input value={profile.phone} invalid={!!pErr.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label="Home address"><Input value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} /></Field></div>
            <button className="btn-primary sm:col-span-2" onClick={saveProfile}>Save profile</button>
          </div>
        </Card>

        <Card>
          <CardHeader title="Appearance & accessibility" icon={<Type size={18} />} />
          <div className="space-y-5 p-5">
            <div>
              <p className="label">Theme</p>
              <div className="grid grid-cols-2 gap-2">
                {(['light', 'dark'] as const).map((t) => (
                  <button key={t} onClick={() => s.set({ theme: t })} aria-pressed={s.theme === t} className={cx('flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-semibold capitalize', s.theme === t ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200' : 'border-slate-200 dark:border-white/10')}>
                    {t === 'light' ? <Sun size={18} /> : <Moon size={18} />} {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="label">Text size</p>
              <div className="grid grid-cols-3 gap-2">
                {fonts.map((f, i) => (
                  <button key={f.id} onClick={() => s.set({ fontScale: f.id })} aria-pressed={s.fontScale === f.id} className={cx('rounded-xl border-2 py-3 font-semibold', s.fontScale === f.id ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200' : 'border-slate-200 dark:border-white/10')}>
                    <span style={{ fontSize: 13 + i * 3 }}>Aa</span>
                    <span className="block text-xs">{f.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <Toggle
              checked={s.largeButtons || s.role === 'elder'}
              onChange={(v) => s.set({ largeButtons: v })}
              label="Large-button mode"
              description={s.role === 'elder' ? 'Always on in the Elderly Parent view.' : 'Bigger buttons and inputs, easier to tap.'}
            />
            <p className="muted flex items-center gap-2 text-xs"><MousePointerClick size={14} /> Changes apply instantly and are remembered on this device.</p>
          </div>
        </Card>

        <Card>
          <CardHeader title="Language" icon={<Languages size={18} />} />
          <div className="grid grid-cols-3 gap-2 p-5">
            {LANGUAGES.map((l) => (
              <button key={l.code} onClick={() => { s.set({ language: l.code }); toast(`Language: ${l.label}`); }} aria-pressed={s.language === l.code} className={cx('rounded-xl border-2 py-3 text-center', s.language === l.code ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-slate-200 dark:border-white/10')}>
                <span className="block text-lg font-bold">{l.native}</span>
                <span className="muted text-xs">{l.label}</span>
              </button>
            ))}
          </div>
          <p className="muted px-5 pb-5 text-xs">Tamil and Hindi cover navigation, the Elderly Parent screens and SOS. Other text falls back to English in this demo.</p>
        </Card>

        <Card>
          <CardHeader title="Privacy & consent" subtitle="Control who can see medical and wellbeing information" icon={<ShieldCheck size={18} />} />
          <div className="divide-y divide-slate-100 px-5 dark:divide-white/5">
            <Toggle checked={data.privacy.shareMedicalWithCoordinator} onChange={(v) => setPrivacy('shareMedicalWithCoordinator', v)} label="Share medical profile with care coordinator" description="Needed for appointment and emergency coordination." />
            <Toggle checked={data.privacy.shareMedicalWithCaregivers} onChange={(v) => setPrivacy('shareMedicalWithCaregivers', v)} label="Share medical profile with assigned caregivers" description="Allergies, conditions and medicines." />
            <Toggle checked={data.privacy.shareWellbeingWithFamily} onChange={(v) => setPrivacy('shareWellbeingWithFamily', v)} label="Share daily check-ins with family" />
            <Toggle checked={data.privacy.allowUsageAnalytics} onChange={(v) => setPrivacy('allowUsageAnalytics', v)} label="Anonymous usage analytics" description="Off by default. This demo collects nothing." />
          </div>
          <div className="p-5 pt-2"><Notice>In this demo, all data stays in your browser’s local storage. Nothing is sent to a server.</Notice></div>
        </Card>

        <Card>
          <CardHeader title="Data" icon={<Database size={18} />} />
          <div className="space-y-3 p-5">
            <button className="btn-secondary w-full" onClick={() => { downloadFile(`carecircle-data-${today()}.json`, JSON.stringify(data, null, 2), 'application/json'); toast('Data exported'); }}><Download size={16} /> Export all data (JSON)</button>
            <button className="btn-secondary w-full" onClick={() => nav('/reports')}><Download size={16} /> Weekly care report</button>
            <button className="btn-danger w-full" onClick={() => setReset(true)}><RotateCcw size={16} /> Reset demo data</button>
            <p className="muted flex items-start gap-2 text-xs"><Smartphone size={14} className="mt-0.5 shrink-0" /> Install CareCircle: use “Add to Home Screen” (mobile) or the install icon in the address bar (Chrome/Edge desktop).</p>
          </div>
        </Card>
      </div>

      <ConfirmDialog open={reset} onClose={() => setReset(false)} title="Reset demo data?" confirmLabel="Reset" message="All changes you made (contacts, medicines, visits, messages, etc.) will be replaced with the original demo data. Appearance settings are kept." onConfirm={() => { resetDemo(); toast('Demo data restored'); nav('/'); }} />
    </div>
  );
}

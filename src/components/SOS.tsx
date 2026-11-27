import { createContext, useContext, useState, type ReactNode } from 'react';
import { Phone, Siren, ShieldAlert, PhoneCall, CheckCircle2, X, Star, Hospital, ListChecks } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useSettings } from '../store/SettingsContext';
import { EMERGENCY_INSTRUCTIONS, EMERGENCY_NUMBERS } from '../data/demoData';
import { Avatar, Badge, Notice } from './ui';
import { cx, telHref } from '../lib/utils';

const Ctx = createContext<{ openSOS: () => void }>({ openSOS: () => {} });
export const useSOS = () => useContext(Ctx);

export function SOSProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Ctx.Provider value={{ openSOS: () => setOpen(true) }}>
      {children}
      {open && <SOSScreen onClose={() => setOpen(false)} />}
    </Ctx.Provider>
  );
}

function SOSScreen({ onClose }: { onClose: () => void }) {
  const { data, logEmergency, notify } = useData();
  const { userName, t } = useSettings();
  const [stage, setStage] = useState<'confirm' | 'active'>('confirm');
  const contacts = [...data.emergencyContacts].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  const primary = contacts.find((c) => c.isPrimary) ?? contacts[0];
  const doctor = data.doctors.find((d) => d.isFamilyDoctor);

  const activate = () => {
    logEmergency({ type: 'SOS Triggered', detail: `SOS screen opened for ${data.elder.name}.`, by: userName });
    notify({ category: 'Emergency', title: 'SOS triggered', message: `${userName} opened the SOS screen. Call contacts directly – no automatic alerts are sent.` });
    setStage('active');
  };
  const logCall = (who: string) => logEmergency({ type: 'Call Initiated', detail: `Call started via phone dialler to ${who}.`, by: userName });
  const close = (resolved: boolean) => {
    if (stage === 'active') logEmergency({ type: resolved ? 'Incident Resolved' : 'SOS Cancelled', detail: resolved ? 'Marked safe by user.' : 'SOS screen closed.', by: userName });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-stretch justify-center bg-red-950/70 backdrop-blur-sm sm:items-center sm:p-4" role="alertdialog" aria-modal="true" aria-labelledby="sos-title">
      <div className="flex w-full flex-col overflow-hidden bg-white dark:bg-[#11232d] sm:max-h-[94vh] sm:max-w-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between bg-red-600 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Siren size={24} />
            <h2 id="sos-title" className="text-lg font-extrabold">{stage === 'confirm' ? t('common.emergency') + ' SOS' : 'Emergency mode'}</h2>
          </div>
          <button onClick={() => close(false)} className="rounded-xl p-2 hover:bg-white/15" aria-label="Close SOS">
            <X size={22} />
          </button>
        </div>

        {stage === 'confirm' ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-10 text-center">
            <span className="flex h-24 w-24 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/15">
              <ShieldAlert size={48} />
            </span>
            <div>
              <p className="text-2xl font-extrabold">{t('sos.title')}</p>
              <p className="muted mt-2 text-sm">This opens your emergency contacts and helpline numbers so you can call for help.</p>
            </div>
            <div className="flex w-full max-w-sm flex-col gap-3">
              <button onClick={activate} className="btn-danger sos-pulse !rounded-2xl !py-5 !text-lg">
                <Siren size={22} /> {t('sos.confirm')}
              </button>
              <button onClick={() => close(false)} className="btn-secondary !py-4 !text-base">{t('sos.cancel')}</button>
            </div>
          </div>
        ) : (
          <div className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <Notice tone="amber">
              <strong>CareCircle does not automatically send SMS, share GPS location or dispatch an ambulance.</strong> Tap a button below to call using your phone’s dialler. This event has been recorded in the emergency activity log.
            </Notice>

            {primary ? (
              <a
                href={telHref(primary.phone)}
                onClick={() => logCall(primary.name)}
                className="flex items-center gap-4 rounded-2xl bg-red-600 p-4 text-white shadow-lift transition hover:bg-red-700"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20"><PhoneCall size={28} /></span>
                <span className="flex-1">
                  <span className="block text-xs font-semibold uppercase tracking-wide opacity-90">Call primary contact</span>
                  <span className="block text-xl font-extrabold">{primary.name}</span>
                  <span className="block text-sm opacity-90">{primary.relationship} · {primary.phone}</span>
                </span>
              </a>
            ) : (
              <Notice tone="red">No emergency contacts saved. Call 112 below and add contacts afterwards.</Notice>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {EMERGENCY_NUMBERS.slice(0, 3).map((n) => (
                <a key={n.number} href={`tel:${n.number}`} onClick={() => logCall(`${n.label} (${n.number})`)} className="flex flex-col items-center justify-center rounded-2xl border-2 border-red-200 bg-red-50 p-3 text-center text-red-700 transition hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
                  <span className="text-2xl font-extrabold">{n.number}</span>
                  <span className="text-xs font-semibold">{n.label}</span>
                </a>
              ))}
            </div>

            <section>
              <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-ink-500">Emergency contacts</h3>
              <div className="space-y-2">
                {contacts.map((c) => (
                  <div key={c.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 dark:border-white/10">
                    <Avatar name={c.name} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 font-semibold">
                        {c.name} {c.isPrimary && <Star size={14} className="fill-amber-400 text-amber-400" />}
                      </p>
                      <p className="muted truncate text-xs">{c.relationship} · {c.phone}</p>
                    </div>
                    <a href={telHref(c.phone)} onClick={() => logCall(c.name)} className="btn-teal">
                      <Phone size={16} /> Call
                    </a>
                  </div>
                ))}
                {doctor && (
                  <div className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 dark:border-white/10">
                    <Avatar name={doctor.name} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{doctor.name}</p>
                      <p className="muted truncate text-xs">Family doctor · {doctor.phone}</p>
                    </div>
                    <a href={telHref(doctor.phone)} onClick={() => logCall(doctor.name)} className="btn-secondary">
                      <Phone size={16} /> Call
                    </a>
                  </div>
                )}
              </div>
            </section>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-white/5">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-bold"><ListChecks size={16} /> What to do now</h3>
                <ol className="list-decimal space-y-1.5 pl-4 text-sm text-ink-700 dark:text-slate-300">
                  {EMERGENCY_INSTRUCTIONS.map((i) => <li key={i}>{i}</li>)}
                </ol>
              </div>
              <div className="space-y-3">
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-white/5">
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-bold"><Hospital size={16} /> For paramedics</h3>
                  <dl className="space-y-1 text-sm">
                    <div className="flex justify-between gap-2"><dt className="muted">Patient</dt><dd className="font-semibold">{data.elder.name}, {data.elder.age}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="muted">Blood group</dt><dd className="font-semibold">{data.elder.bloodGroup}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="muted">Allergies</dt><dd className="text-right font-semibold">{data.elder.allergies.join(', ') || 'None'}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="muted">Hospital</dt><dd className="text-right font-semibold">{data.elder.hospitalPreference}</dd></div>
                  </dl>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-white/5">
                  <h3 className="mb-2 text-sm font-bold">Other helplines</h3>
                  {EMERGENCY_NUMBERS.slice(3).map((n) => (
                    <a key={n.number} href={`tel:${n.number}`} className="flex items-center justify-between py-1 text-sm hover:underline">
                      <span>{n.label}</span>
                      <Badge tone="red">{n.number}</Badge>
                    </a>
                  ))}
                </div>
              </div>
            </section>

            <div className="flex flex-col gap-2 pb-safe sm:flex-row">
              <button onClick={() => close(true)} className={cx('btn-teal flex-1 !py-3.5')}>
                <CheckCircle2 size={18} /> I am safe now
              </button>
              <button onClick={() => close(false)} className="btn-secondary flex-1 !py-3.5">Close</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Reusable SOS trigger button */
export function SOSButton({ variant = 'pill', className }: { variant?: 'pill' | 'fab' | 'hero' | 'panel'; className?: string }) {
  const { openSOS } = useSOS();
  const { t } = useSettings();
  if (variant === 'fab')
    return (
      <button onClick={openSOS} aria-label="SOS emergency" className={cx('sos-pulse flex h-16 w-16 flex-col items-center justify-center rounded-full bg-red-600 text-white shadow-lift ring-4 ring-white dark:ring-[#0b1820]', className)}>
        <Siren size={22} />
        <span className="text-[11px] font-extrabold leading-none">SOS</span>
      </button>
    );
  if (variant === 'hero')
    return (
      <button onClick={openSOS} className={cx('sos-pulse flex w-full flex-col items-center justify-center gap-1 rounded-3xl bg-gradient-to-br from-red-500 to-red-700 py-8 text-white shadow-lift active:scale-[0.99]', className)}>
        <Siren size={44} />
        <span className="text-3xl font-extrabold tracking-wide">SOS</span>
        <span className="text-base font-medium opacity-95">{t('elder.sosHint')}</span>
      </button>
    );
  if (variant === 'panel')
    return (
      <button onClick={openSOS} className={cx('flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3 font-bold text-white transition hover:bg-red-700', className)}>
        <Siren size={18} /> SOS Emergency
      </button>
    );
  return (
    <button onClick={openSOS} className={cx('inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-red-700', className)}>
      <Siren size={16} /> SOS
    </button>
  );
}

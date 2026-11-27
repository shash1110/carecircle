import { Link, useNavigate } from 'react-router-dom';
import { Phone, Stethoscope, Pill, Check, UserRoundCheck, CalendarDays, Smile, Meh, Frown, CheckCircle2 } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useSettings } from '../store/SettingsContext';
import { useToast } from '../store/ToastContext';
import { SOSButton } from '../components/SOS';
import { Card, DemoTag } from '../components/ui';
import { DoseBadge } from '../components/shared';
import { dosesForDate, todayCheckin, upcomingAppointments } from '../lib/selectors';
import { cx, fmtDate, fmtDay, fmtTime, telHref, today } from '../lib/utils';
import type { Level3 } from '../types';

export default function ElderDashboard() {
  const { data, update, notify } = useData();
  const { t } = useSettings();
  const toast = useToast();
  const nav = useNavigate();
  const doses = dosesForDate(data, today());
  const pending = doses.filter((d) => d.status === 'Pending');
  const family = data.family.find((f) => f.isAccountHolder) ?? data.family[0];
  const doctor = data.doctors.find((d) => d.isFamilyDoctor);
  const checkin = todayCheckin(data);
  const nextVisit = upcomingAppointments(data, { includeVisits: true }).find((a) => a.type === 'Caregiver Visit');
  const nextAppt = upcomingAppointments(data)[0];
  const first = data.elder.name.split(' ')[0];

  const markTaken = (key: string, name: string) => {
    update((d) => ({ ...d, medLog: { ...d.medLog, [key]: 'Taken' } }));
    notify({ category: 'Medication', title: `${name} taken`, message: `${data.elder.name} marked ${name} as taken.` });
    toast(`${name} marked as taken`);
  };

  const feelings: { v: Level3; icon: typeof Smile; cls: string }[] = [
    { v: 'Good', icon: Smile, cls: 'bg-sage-50 text-sage-600 border-sage-400/40 dark:bg-sage-600/15' },
    { v: 'Average', icon: Meh, cls: 'bg-amber-50 text-amber-600 border-amber-300 dark:bg-amber-500/10' },
    { v: 'Not Well', icon: Frown, cls: 'bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10' },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">{t('elder.hello')}, {first}</h1>
          <p className="muted text-lg">{t('elder.todayIs')} {fmtDate(today(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        <DemoTag />
      </div>

      <SOSButton variant="hero" />

      <div className="grid grid-cols-2 gap-4">
        {family && (
          <a href={telHref(family.phone)} className="card flex flex-col items-center gap-2 p-5 text-center transition hover:shadow-lift active:scale-[0.99]">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-500 text-white"><Phone size={30} /></span>
            <span className="text-lg font-bold">{t('elder.callFamily')}</span>
            <span className="muted text-sm">{family.name.split(' ')[0]} ({family.relationship})</span>
          </a>
        )}
        {doctor && (
          <a href={telHref(doctor.phone)} className="card flex flex-col items-center gap-2 p-5 text-center transition hover:shadow-lift active:scale-[0.99]">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-500 text-white"><Stethoscope size={30} /></span>
            <span className="text-lg font-bold">{t('elder.callDoctor')}</span>
            <span className="muted text-sm">{doctor.name}</span>
          </a>
        )}
      </div>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-bold"><Pill className="text-brand-600" /> {t('elder.myMedicines')}</h2>
          <Link to="/medications" className="btn-ghost btn-sm">{t('common.viewAll')}</Link>
        </div>
        {pending.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl bg-sage-50 p-4 text-sage-600 dark:bg-sage-600/15">
            <CheckCircle2 size={28} /> <span className="text-lg font-semibold">{t('elder.allDone')}</span>
          </div>
        ) : null}
        <ul className="space-y-3">
          {doses.map((d) => (
            <li key={d.key} className={cx('flex flex-col gap-3 rounded-2xl border p-4 min-[480px]:flex-row min-[480px]:items-center', d.status === 'Taken' ? 'border-sage-400/30 bg-sage-50/60 dark:bg-sage-600/10' : 'border-slate-200 dark:border-white/10')}>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold">{d.med.name} <span className="font-medium text-ink-500">{d.med.dosage}</span></p>
                <p className="text-base text-ink-700 dark:text-slate-300">{fmtTime(d.time)} · {d.med.instructions}</p>
              </div>
              {d.status === 'Pending' ? (
                <button onClick={() => markTaken(d.key, d.med.name)} className="btn-teal w-full !px-5 !py-3.5 !text-base min-[480px]:w-auto">
                  <Check size={20} /> {t('elder.markTaken')}
                </button>
              ) : (
                <DoseBadge status={d.status} />
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 text-xl font-bold">{t('elder.howFeeling')}</h2>
        {checkin ? (
          <div className="flex items-center gap-3 rounded-2xl bg-teal-50 p-4 text-teal-700 dark:bg-teal-900/30 dark:text-teal-200">
            <CheckCircle2 size={26} />
            <div>
              <p className="text-lg font-semibold">{t('elder.checkinDone')}</p>
              <Link to="/wellbeing" className="text-sm underline">Update today’s check-in</Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {feelings.map((f) => (
              <button key={f.v} onClick={() => nav(`/wellbeing?feeling=${encodeURIComponent(f.v)}`)} className={cx('flex flex-col items-center gap-2 rounded-2xl border-2 p-4 text-center font-bold transition active:scale-95', f.cls)}>
                <f.icon size={40} />
                <span className="text-base">{t(`level.${f.v}`)}</span>
              </button>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <p className="muted mb-1 flex items-center gap-2 text-sm font-semibold"><UserRoundCheck size={18} /> {t('elder.nextVisit')}</p>
          {nextVisit ? (
            <>
              <p className="text-lg font-bold">{nextVisit.withWhom}</p>
              <p className="text-base">{fmtDay(nextVisit.date)}, {fmtTime(nextVisit.time)}</p>
            </>
          ) : <p className="text-base">No visit scheduled</p>}
        </Card>
        <Card className="p-5">
          <p className="muted mb-1 flex items-center gap-2 text-sm font-semibold"><CalendarDays size={18} /> Next appointment</p>
          {nextAppt ? (
            <>
              <p className="text-lg font-bold">{nextAppt.title}</p>
              <p className="text-base">{fmtDay(nextAppt.date)}, {fmtTime(nextAppt.time)}</p>
            </>
          ) : <p className="text-base">Nothing scheduled</p>}
        </Card>
      </div>
    </div>
  );
}

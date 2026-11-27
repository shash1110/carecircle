import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HeartPulse, Smile, Meh, Frown, Moon, Utensils, Footprints, Sparkles, AlertTriangle, Phone, CheckCircle2 } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useSettings } from '../store/SettingsContext';
import { useToast } from '../store/ToastContext';
import { Card, CardHeader, DemoTag, Field, Notice, PageHeader, Spinner, Textarea } from '../components/ui';
import { WellbeingTrend } from '../components/Charts';
import { sortedWellbeing, todayCheckin, wellbeingAlerts, wellbeingScore } from '../lib/selectors';
import { cx, fmtDate, fmtDay, telHref, today } from '../lib/utils';
import type { Level3, WellbeingEntry } from '../types';

const LEVELS: { v: Level3; icon: typeof Smile; on: string }[] = [
  { v: 'Good', icon: Smile, on: 'border-sage-500 bg-sage-50 text-sage-600 dark:bg-sage-600/20' },
  { v: 'Average', icon: Meh, on: 'border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  { v: 'Not Well', icon: Frown, on: 'border-red-400 bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300' },
];

const QUESTIONS: { key: keyof Pick<WellbeingEntry, 'feeling' | 'mood' | 'sleep' | 'appetite' | 'mobility'>; label: string; icon: typeof Smile }[] = [
  { key: 'feeling', label: 'How are you feeling today?', icon: HeartPulse },
  { key: 'mood', label: 'Mood', icon: Sparkles },
  { key: 'sleep', label: 'Sleep quality last night', icon: Moon },
  { key: 'appetite', label: 'Appetite', icon: Utensils },
  { key: 'mobility', label: 'Walking & moving around', icon: Footprints },
];

const cellCls = (l: Level3) => (l === 'Good' ? 'bg-sage-400' : l === 'Average' ? 'bg-amber-300' : 'bg-red-400');

export default function Wellbeing() {
  const { data, add, edit, notify } = useData();
  const { t, role } = useSettings();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const existing = todayCheckin(data);
  const [f, setF] = useState<Omit<WellbeingEntry, 'id' | 'date'>>(() => existing ?? { feeling: 'Good', mood: 'Good', sleep: 'Good', appetite: 'Good', mobility: 'Good', notes: '' });
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(!existing || role === 'elder');

  useEffect(() => {
    const p = params.get('feeling') as Level3 | null;
    if (p && ['Good', 'Average', 'Not Well'].includes(p)) {
      setF((x) => ({ ...x, feeling: p, mood: p }));
      setEditing(true);
      params.delete('feeling');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  const history = sortedWellbeing(data);
  const last14 = history.slice(-14);
  const alerts = wellbeingAlerts(data);
  const coordinatorPhone = '+91 90000 50000';
  const family = data.family.find((x) => x.isAccountHolder);

  const save = () => {
    setSaving(true);
    setTimeout(() => {
      if (existing) edit('wellbeing', existing.id, f);
      else add('wellbeing', { ...f, date: today() });
      notify({ category: 'Wellbeing', title: 'Daily check-in completed', message: `${data.elder.name.split(' ')[0]} is feeling ${f.feeling.toLowerCase()} today (sleep: ${f.sleep.toLowerCase()}, appetite: ${f.appetite.toLowerCase()}).` });
      toast(t('elder.checkinDone'));
      setSaving(false);
      setEditing(false);
    }, 400);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Wellbeing & Daily Check-ins" subtitle="A simple daily check-in. Trends help families notice when to reach out." icon={<HeartPulse size={22} />} actions={<DemoTag />} />

      {alerts.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle size={18} /> Something to check on</p>
          <ul className="ml-6 mt-1 list-disc text-sm">{alerts.map((a) => <li key={a}>{a}</li>)}</ul>
          <p className="mt-2 text-sm">We suggest a quick call with your family member or care coordinator. CareCircle does not make medical diagnoses – if you feel unwell, contact your doctor.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {family && <a href={telHref(family.phone)} className="btn-secondary btn-sm"><Phone size={14} /> Call {family.name.split(' ')[0]}</a>}
            <a href={telHref(coordinatorPhone)} className="btn-secondary btn-sm"><Phone size={14} /> Call care coordinator</a>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title={existing && !editing ? 'Today’s check-in' : t('elder.howFeeling')} subtitle={fmtDate(today(), { weekday: 'long', day: 'numeric', month: 'long' })} icon={<CheckCircle2 size={18} />} />
          {existing && !editing ? (
            <div className="p-5">
              <ul className="space-y-2">
                {QUESTIONS.map((q) => (
                  <li key={q.key} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-white/5">
                    <span className="flex items-center gap-2 text-sm"><q.icon size={16} className="text-ink-500" /> {q.label}</span>
                    <span className={cx('rounded-full px-2.5 py-0.5 text-xs font-bold text-white', cellCls(existing[q.key]))}>{t(`level.${existing[q.key]}`)}</span>
                  </li>
                ))}
              </ul>
              {existing.notes && <p className="mt-3 text-sm">“{existing.notes}”</p>}
              <button className="btn-secondary mt-4 w-full" onClick={() => { setF(existing); setEditing(true); }}>Update check-in</button>
            </div>
          ) : (
            <div className="space-y-5 p-5">
              {QUESTIONS.map((q) => (
                <fieldset key={q.key}>
                  <legend className="mb-2 flex items-center gap-2 text-sm font-semibold"><q.icon size={16} className="text-teal-600" /> {q.label}</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {LEVELS.map((l) => (
                      <button key={l.v} type="button" aria-pressed={f[q.key] === l.v} onClick={() => setF({ ...f, [q.key]: l.v })} className={cx('flex flex-col items-center gap-1 rounded-xl border-2 px-2 py-3 text-xs font-bold transition', f[q.key] === l.v ? l.on : 'border-slate-200 text-ink-500 hover:border-slate-300 dark:border-white/10')}>
                        <l.icon size={26} />
                        {t(`level.${l.v}`)}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
              <Field label="Anything else? (optional)"><Textarea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="e.g. Went for a walk, knee a bit stiff" maxLength={300} /></Field>
              <div className="flex gap-2">
                {existing && <button className="btn-secondary flex-1" onClick={() => setEditing(false)}>Cancel</button>}
                <button className="btn-teal flex-1 !py-3.5" onClick={save} disabled={saving}>{saving ? <Spinner /> : <><CheckCircle2 size={18} /> Save check-in</>}</button>
              </div>
            </div>
          )}
        </Card>

        <div className="space-y-5 lg:col-span-3">
          <Card>
            <CardHeader title="Wellbeing trend" subtitle="Daily score (0–100) combining all five answers" icon={<HeartPulse size={18} />} />
            <div className="px-3 pb-4 pt-2"><WellbeingTrend data={last14.map((w) => ({ label: fmtDate(w.date, { day: 'numeric', month: 'short' }), score: wellbeingScore(w) }))} height={240} /></div>
          </Card>
          <Card>
            <CardHeader title="Last 14 days at a glance" icon={<Sparkles size={18} />} />
            <div className="overflow-x-auto p-5 pt-3">
              <table className="text-xs">
                <thead>
                  <tr>
                    <th />
                    {last14.map((w) => <th key={w.id} className="px-0.5 pb-1 font-medium text-ink-500">{fmtDate(w.date, { day: 'numeric' })}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {QUESTIONS.map((q) => (
                    <tr key={q.key}>
                      <td className="whitespace-nowrap pr-3 font-medium capitalize">{q.key}</td>
                      {last14.map((w) => <td key={w.id} className="p-0.5"><span title={`${fmtDay(w.date)}: ${w[q.key]}`} className={cx('block h-6 w-6 rounded-md', cellCls(w[q.key]))} /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-3 flex gap-4 text-xs">
                <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-sage-400" /> Good</span>
                <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-amber-300" /> Average</span>
                <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-red-400" /> Not feeling well</span>
              </div>
            </div>
          </Card>
          <Notice>Wellbeing check-ins are self-reported and are not a medical assessment. Patterns are flagged only to suggest a conversation.</Notice>
        </div>
      </div>

      <Card>
        <CardHeader title="Check-in notes" icon={<HeartPulse size={18} />} />
        <ul className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
          {[...history].reverse().filter((w) => w.notes).slice(0, 6).map((w) => (
            <li key={w.id} className="flex gap-3 py-2.5 text-sm">
              <span className="muted w-24 shrink-0 text-xs">{fmtDay(w.date)}</span>
              <span>{w.notes}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

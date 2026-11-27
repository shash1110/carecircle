import { useState } from 'react';
import { Pill, Plus, Pencil, Trash2, Check, X, RotateCcw, ChevronLeft, ChevronRight, CalendarRange, BellRing } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Badge, Card, CardHeader, ConfirmDialog, DemoTag, EmptyState, Field, Input, Modal, Notice, PageHeader, Select, Tabs, Textarea, Stat } from '../components/ui';
import { DoseBadge } from '../components/shared';
import { AdherenceBars } from '../components/Charts';
import { adherenceForDays, dosesForDate, isMedActive } from '../lib/selectors';
import { addDays, cx, fmtDate, fmtDay, fmtTime, today } from '../lib/utils';
import type { DoseStatus, MedFood, Medication } from '../types';

type Tab = 'schedule' | 'list' | 'history';
type Draft = Omit<Medication, 'id'>;
const FREQ: Record<Medication['frequency'], string[]> = {
  'Once daily': ['09:00'],
  'Twice daily': ['08:30', '20:30'],
  'Three times daily': ['08:00', '14:00', '20:00'],
  'As needed': [],
};

export default function Medications() {
  const { data, update, add, edit, remove, notify } = useData();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('schedule');
  const [date, setDate] = useState(today());
  const [modal, setModal] = useState<{ id?: string; f: Draft } | null>(null);
  const [err, setErr] = useState<Record<string, string>>({});
  const [del, setDel] = useState<Medication | null>(null);

  const doses = dosesForDate(data, date);
  const overdue = dosesForDate(data, today()).filter((d) => d.overdue);
  const adh14 = adherenceForDays(data, 14);
  const adh7 = adherenceForDays(data, 7);
  const missed7 = adh7.rows.reduce((s, r) => s + r.missed, 0);

  const setStatus = (key: string, status: DoseStatus, name: string) => {
    update((d) => {
      const medLog = { ...d.medLog };
      if (status === 'Pending') delete medLog[key];
      else medLog[key] = status;
      return { ...d, medLog };
    });
    if (status === 'Missed') notify({ category: 'Medication', title: 'Dose marked missed', message: `${name} (${fmtDay(date)}) was marked as missed.` });
    toast(status === 'Pending' ? `${name} reset to pending` : `${name} marked ${status.toLowerCase()}`, status === 'Missed' ? 'info' : 'success');
  };

  const openNew = () => {
    setErr({});
    setModal({ f: { name: '', dosage: '', frequency: 'Once daily', times: ['09:00'], startDate: today(), endDate: addDays(today(), 30), instructions: 'After food', notes: '' } });
  };

  const save = () => {
    if (!modal) return;
    const f = modal.f;
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = 'Medicine name is required';
    if (!f.dosage.trim()) e.dosage = 'Dosage is required (e.g. 500 mg)';
    if (f.frequency !== 'As needed' && f.times.some((t) => !t)) e.times = 'Fill in every scheduled time';
    if (!f.startDate) e.startDate = 'Start date required';
    if (f.endDate && f.endDate < f.startDate) e.endDate = 'End date must be after start date';
    setErr(e);
    if (Object.keys(e).length) return;
    const clean = { ...f, name: f.name.trim(), dosage: f.dosage.trim(), times: [...f.times].sort() };
    if (modal.id) edit('medications', modal.id, clean);
    else {
      add('medications', clean);
      notify({ category: 'Medication', title: 'New medicine added', message: `${clean.name} ${clean.dosage} – ${clean.frequency}.` });
    }
    toast(modal.id ? 'Medicine updated' : 'Medicine added');
    setModal(null);
  };

  const setF = (p: Partial<Draft>) => modal && setModal({ ...modal, f: { ...modal.f, ...p } });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Medicine Reminders"
        subtitle={`Daily schedule and adherence for ${data.elder.name}.`}
        icon={<Pill size={22} />}
        actions={<button className="btn-primary" onClick={openNew}><Plus size={18} /> Add medicine</button>}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Today" value={`${dosesForDate(data, today()).filter((d) => d.status === 'Taken').length}/${dosesForDate(data, today()).length} taken`} icon={<Check size={18} />} tone="green" />
        <Stat label="7-day adherence" value={`${adh7.pct}%`} icon={<CalendarRange size={18} />} />
        <Stat label="Missed (7 days)" value={missed7} icon={<X size={18} />} tone={missed7 ? 'red' : 'green'} />
        <Stat label="Active medicines" value={data.medications.filter((m) => isMedActive(m, today())).length} icon={<Pill size={18} />} tone="teal" />
      </div>

      {overdue.length > 0 && (
        <Notice tone="amber" icon={<BellRing size={16} />}>
          <strong>Reminder:</strong> {overdue.map((d) => `${d.med.name} (${fmtTime(d.time)})`).join(', ')} {overdue.length === 1 ? 'is' : 'are'} overdue today.
        </Notice>
      )}

      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'schedule', label: 'Daily schedule' }, { id: 'list', label: 'All medicines', count: data.medications.length }, { id: 'history', label: 'Adherence history' }]} />

      {tab === 'schedule' && (
        <Card>
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3 dark:border-white/10">
            <button className="btn-ghost !p-2" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day"><ChevronLeft size={20} /></button>
            <div className="text-center">
              <p className="font-bold">{fmtDay(date)}</p>
              <p className="muted text-xs">{fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            </div>
            <button className="btn-ghost !p-2" onClick={() => setDate(addDays(date, 1))} disabled={date >= today()} aria-label="Next day"><ChevronRight size={20} /></button>
          </div>
          {doses.length === 0 ? (
            <EmptyState icon={<Pill size={26} />} title="No medicines scheduled" message="Add a medicine to build the daily schedule." action={<button className="btn-primary" onClick={openNew}><Plus size={16} /> Add medicine</button>} />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-white/5">
              {doses.map((d) => (
                <li key={d.key} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="flex flex-1 items-center gap-3">
                    <span className={cx('flex h-12 w-14 shrink-0 flex-col items-center justify-center rounded-xl text-xs font-bold', d.status === 'Taken' ? 'bg-sage-50 text-sage-600 dark:bg-sage-600/15' : d.status === 'Missed' ? 'bg-red-50 text-red-600 dark:bg-red-500/15' : 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200')}>
                      {fmtTime(d.time).split(' ')[0]}
                      <span className="text-[10px] font-semibold opacity-75">{fmtTime(d.time).split(' ')[1]}</span>
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold">{d.med.name} <span className="font-medium text-ink-500">{d.med.dosage}</span></p>
                      <p className="muted text-sm">{d.med.instructions}{d.med.notes ? ` · ${d.med.notes}` : ''}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <DoseBadge status={d.status} overdue={d.overdue} />
                    {d.status !== 'Taken' && <button className="btn-teal btn-sm" onClick={() => setStatus(d.key, 'Taken', d.med.name)}><Check size={14} /> Taken</button>}
                    {d.status !== 'Missed' && <button className="btn-secondary btn-sm" onClick={() => setStatus(d.key, 'Missed', d.med.name)}><X size={14} /> Missed</button>}
                    {d.status !== 'Pending' && <button className="btn-ghost btn-sm" onClick={() => setStatus(d.key, 'Pending', d.med.name)} aria-label="Reset to pending"><RotateCcw size={14} /></button>}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-slate-100 px-5 py-3 dark:border-white/10">
            <p className="muted text-xs">Reminders appear inside CareCircle while the app is open. Push notifications when the app is closed are not enabled in this demo (they require a notification server).</p>
          </div>
        </Card>
      )}

      {tab === 'list' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.medications.map((m) => {
            const active = isMedActive(m, today());
            return (
              <Card key={m.id} className="flex flex-col p-5">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-bold">{m.name}</p>
                    <p className="font-semibold text-teal-700 dark:text-teal-300">{m.dosage}</p>
                  </div>
                  <Badge tone={active ? 'green' : 'slate'}>{active ? 'Active' : 'Inactive'}</Badge>
                </div>
                <dl className="space-y-1 text-sm">
                  <div className="flex justify-between"><dt className="muted">Frequency</dt><dd className="font-medium">{m.frequency}</dd></div>
                  <div className="flex justify-between"><dt className="muted">Times</dt><dd className="font-medium">{m.times.map(fmtTime).join(', ') || 'When needed'}</dd></div>
                  <div className="flex justify-between"><dt className="muted">Instructions</dt><dd className="font-medium">{m.instructions}</dd></div>
                  <div className="flex justify-between"><dt className="muted">Course</dt><dd className="font-medium">{fmtDate(m.startDate, { day: 'numeric', month: 'short' })} – {m.endDate ? fmtDate(m.endDate, { day: 'numeric', month: 'short', year: '2-digit' }) : 'ongoing'}</dd></div>
                </dl>
                {m.notes && <p className="muted mt-2 text-xs">{m.notes}</p>}
                <div className="mt-auto flex gap-2 pt-4">
                  <button className="btn-secondary btn-sm flex-1" onClick={() => { setErr({}); setModal({ id: m.id, f: { ...m, notes: m.notes ?? '' } }); }}><Pencil size={14} /> Edit</button>
                  <button className="btn-ghost btn-sm text-red-600" onClick={() => setDel(m)}><Trash2 size={14} /> Delete</button>
                </div>
              </Card>
            );
          })}
          {!data.medications.length && <Card className="md:col-span-2 xl:col-span-3"><EmptyState title="No medicines yet" action={<button className="btn-primary" onClick={openNew}><Plus size={16} /> Add medicine</button>} /></Card>}
          <div className="md:col-span-2 xl:col-span-3"><DemoTag label="Sample medicines – not medical advice" /></div>
        </div>
      )}

      {tab === 'history' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader title="Daily adherence – last 14 days" subtitle={`${adh14.pct}% of scheduled doses taken`} icon={<CalendarRange size={18} />} />
            <div className="px-3 pb-4 pt-2"><AdherenceBars data={adh14.rows.map((r) => ({ label: fmtDate(r.date, { day: 'numeric' }), pct: r.pct }))} height={240} /></div>
          </Card>
          <Card>
            <CardHeader title="Day by day" icon={<Pill size={18} />} />
            <div className="scrollbar-thin max-h-80 overflow-y-auto px-5 pb-4">
              <table className="w-full text-sm">
                <thead><tr className="muted text-left text-xs"><th className="py-2">Date</th><th>Taken</th><th>Missed</th><th>%</th></tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {[...adh14.rows].reverse().map((r) => (
                    <tr key={r.date}>
                      <td className="py-2 font-medium">{fmtDay(r.date)}</td>
                      <td className="text-sage-600">{r.taken}</td>
                      <td className={r.missed ? 'font-bold text-red-600' : 'muted'}>{r.missed}</td>
                      <td>{r.pct ?? '–'}{r.pct !== null && '%'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? 'Edit medicine' : 'Add medicine'} size="lg" footer={<><button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary" onClick={save}>Save medicine</button></>}>
        {modal && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Medicine name" required error={err.name}><Input value={modal.f.name} invalid={!!err.name} onChange={(e) => setF({ name: e.target.value })} placeholder="e.g. Metformin" /></Field>
              <Field label="Dosage" required error={err.dosage}><Input value={modal.f.dosage} invalid={!!err.dosage} onChange={(e) => setF({ dosage: e.target.value })} placeholder="e.g. 500 mg, 1 tablet" /></Field>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Frequency">
                <Select value={modal.f.frequency} onChange={(e) => { const fr = e.target.value as Medication['frequency']; setF({ frequency: fr, times: FREQ[fr] }); }}>
                  {Object.keys(FREQ).map((k) => <option key={k}>{k}</option>)}
                </Select>
              </Field>
              <Field label="Instructions">
                <Select value={modal.f.instructions} onChange={(e) => setF({ instructions: e.target.value as MedFood })}>
                  {['Before food', 'After food', 'With food', 'Any time'].map((k) => <option key={k}>{k}</option>)}
                </Select>
              </Field>
            </div>
            {modal.f.frequency !== 'As needed' && (
              <Field label="Scheduled time(s)" required error={err.times}>
                <div className="flex flex-wrap gap-2">
                  {modal.f.times.map((t, i) => (
                    <Input key={i} type="time" className="!w-36" value={t} onChange={(e) => setF({ times: modal.f.times.map((x, j) => (j === i ? e.target.value : x)) })} aria-label={`Dose ${i + 1} time`} />
                  ))}
                </div>
              </Field>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Start date" required error={err.startDate}><Input type="date" value={modal.f.startDate} onChange={(e) => setF({ startDate: e.target.value })} /></Field>
              <Field label="End date" error={err.endDate}><Input type="date" value={modal.f.endDate} invalid={!!err.endDate} onChange={(e) => setF({ endDate: e.target.value })} /></Field>
            </div>
            <Field label="Notes"><Textarea value={modal.f.notes} onChange={(e) => setF({ notes: e.target.value })} placeholder="Purpose, prescribing doctor…" /></Field>
            <Notice>Enter medicines exactly as prescribed. CareCircle tracks schedules – it does not recommend medicines or doses.</Notice>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Delete medicine?" message={<>Delete <strong>{del?.name}</strong> and remove it from future schedules? Past adherence records stay in history.</>} onConfirm={() => { if (del) { remove('medications', del.id); toast('Medicine deleted'); } }} />
    </div>
  );
}

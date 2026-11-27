import { useState } from 'react';
import { CalendarDays, Plus, ChevronLeft, ChevronRight, List, LayoutGrid, Pencil, XCircle, Search, CheckCircle2 } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Card, ConfirmDialog, EmptyState, Input, PageHeader, Select, Tabs } from '../components/ui';
import { AppointmentForm, blankAppt, type ApptDraft } from '../components/AppointmentForm';
import { APPT_META, AppointmentRow } from '../components/shared';
import { cx, fmtDate, fmtTime, toISODate, today } from '../lib/utils';
import type { Appointment, AppointmentType } from '../types';

type View = 'calendar' | 'list';
const TYPES: AppointmentType[] = ['Doctor', 'Diagnostic', 'Physiotherapy', 'Caregiver Visit', 'Follow-up'];

export default function Appointments() {
  const { data, edit } = useData();
  const toast = useToast();
  const [view, setView] = useState<View>(() => (window.innerWidth >= 1024 ? 'calendar' : 'list'));
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selected, setSelected] = useState(today());
  const [form, setForm] = useState<{ open: boolean; init: ApptDraft; id?: string }>({ open: false, init: blankAppt() });
  const [cancel, setCancel] = useState<Appointment | null>(null);
  const [type, setType] = useState<'all' | AppointmentType>('all');
  const [when, setWhen] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [q, setQ] = useState('');

  const filtered = data.appointments
    .filter((a) => type === 'all' || a.type === type)
    .filter((a) => `${a.title} ${a.withWhom} ${a.location}`.toLowerCase().includes(q.toLowerCase()));

  const listItems = filtered
    .filter((a) => when === 'all' || (when === 'upcoming' ? a.date >= today() && a.status === 'Scheduled' : a.date < today() || a.status !== 'Scheduled'))
    .sort((a, b) => (when === 'past' ? -1 : 1) * (a.date + a.time).localeCompare(b.date + b.time));

  // Calendar grid (Monday first)
  const first = new Date(month);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - offset);
  const cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const byDate = (iso: string) => filtered.filter((a) => a.date === iso).sort((a, b) => a.time.localeCompare(b.time));
  const dayItems = byDate(selected);

  const actions = (a: Appointment) => (
    <div className="flex shrink-0 gap-1">
      {a.status === 'Scheduled' && a.date <= today() && (
        <button className="btn-ghost !p-2 text-sage-600" aria-label="Mark completed" title="Mark completed" onClick={() => { edit('appointments', a.id, { status: 'Completed' }); toast('Marked as completed'); }}><CheckCircle2 size={16} /></button>
      )}
      <button className="btn-ghost !p-2" aria-label="Edit" title="Edit / reschedule" onClick={() => setForm({ open: true, init: { ...a }, id: a.id })}><Pencil size={16} /></button>
      {a.status === 'Scheduled' && <button className="btn-ghost !p-2 text-red-600" aria-label="Cancel appointment" title="Cancel" onClick={() => setCancel(a)}><XCircle size={16} /></button>}
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Appointments"
        subtitle="Doctor visits, tests, physiotherapy, follow-ups and caregiver visits in one place."
        icon={<CalendarDays size={22} />}
        actions={<button className="btn-primary" onClick={() => setForm({ open: true, init: blankAppt({ date: selected >= today() ? selected : today() }) })}><Plus size={18} /> New appointment</button>}
      />

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="flex gap-1 rounded-xl bg-white p-1 shadow-card dark:bg-white/5">
          <button className={cx('btn-sm btn', view === 'calendar' ? 'bg-brand-600 text-white' : 'text-ink-700 dark:text-slate-300')} onClick={() => setView('calendar')}><LayoutGrid size={15} /> Calendar</button>
          <button className={cx('btn-sm btn', view === 'list' ? 'bg-brand-600 text-white' : 'text-ink-700 dark:text-slate-300')} onClick={() => setView('list')}><List size={15} /> List</button>
        </div>
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
          <Input placeholder="Search appointments" value={q} onChange={(e) => setQ(e.target.value)} className="!pl-9" aria-label="Search appointments" />
        </div>
        <Select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="lg:!w-52" aria-label="Filter by type">
          <option value="all">All types</option>
          {TYPES.map((t) => <option key={t}>{t}</option>)}
        </Select>
      </div>

      <div className="flex flex-wrap gap-3 text-xs">
        {TYPES.map((t) => <span key={t} className="flex items-center gap-1.5"><span className={cx('h-2.5 w-2.5 rounded-full', APPT_META[t].dot)} />{t}</span>)}
      </div>

      {view === 'calendar' ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <Card className="p-4 xl:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <button className="btn-ghost !p-2" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={20} /></button>
              <div className="text-center">
                <p className="text-lg font-bold">{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
                <button className="text-xs font-semibold text-brand-600 hover:underline" onClick={() => { const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); setSelected(today()); }}>Today</button>
              </div>
              <button className="btn-ghost !p-2" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={20} /></button>
            </div>
            <div className="grid grid-cols-7 text-center text-xs font-semibold text-ink-500">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="py-2">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((d) => {
                const iso = toISODate(d);
                const items = byDate(iso);
                const inMonth = d.getMonth() === month.getMonth();
                return (
                  <button
                    key={iso}
                    onClick={() => setSelected(iso)}
                    className={cx(
                      'flex min-h-[4.5rem] flex-col items-stretch rounded-xl border p-1.5 text-left transition sm:min-h-[5.5rem]',
                      selected === iso ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-900/30' : 'border-transparent hover:bg-slate-50 dark:hover:bg-white/5',
                      !inMonth && 'opacity-40',
                    )}
                    aria-label={`${fmtDate(iso)}, ${items.length} appointments`}
                  >
                    <span className={cx('mb-1 flex h-6 w-6 items-center justify-center self-start rounded-full text-xs font-bold', iso === today() && 'bg-brand-600 text-white')}>{d.getDate()}</span>
                    <span className="hidden space-y-0.5 sm:block">
                      {items.slice(0, 2).map((a) => (
                        <span key={a.id} className={cx('block truncate rounded px-1 text-[10px] font-semibold', APPT_META[a.type].cls, a.status === 'Cancelled' && 'line-through opacity-60')}>{fmtTime(a.time).replace(':00', '')} {a.title}</span>
                      ))}
                      {items.length > 2 && <span className="muted block text-[10px]">+{items.length - 2} more</span>}
                    </span>
                    <span className="flex gap-0.5 sm:hidden">{items.slice(0, 3).map((a) => <span key={a.id} className={cx('h-1.5 w-1.5 rounded-full', APPT_META[a.type].dot)} />)}</span>
                  </button>
                );
              })}
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between px-5 pt-5">
              <h3 className="section-title">{fmtDate(selected, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
              <button className="btn-secondary btn-sm" onClick={() => setForm({ open: true, init: blankAppt({ date: selected }) })} disabled={selected < today()}><Plus size={14} /> Add</button>
            </div>
            <div className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
              {dayItems.length ? dayItems.map((a) => <div key={a.id}><AppointmentRow a={a} right={actions(a)} />{a.notes && <p className="muted -mt-1 pb-3 pl-14 text-xs">{a.notes}</p>}</div>) : <EmptyState title="Nothing on this day" />}
            </div>
          </Card>
        </div>
      ) : (
        <Card>
          <div className="px-5 pt-4"><Tabs value={when} onChange={setWhen} tabs={[{ id: 'upcoming', label: 'Upcoming' }, { id: 'past', label: 'Past & cancelled' }, { id: 'all', label: 'All' }]} /></div>
          <div className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
            {listItems.length ? listItems.map((a) => (
              <div key={a.id} className="flex items-center gap-2">
                <div className="min-w-0 flex-1"><AppointmentRow a={a} /></div>
                {actions(a)}
              </div>
            )) : <EmptyState icon={<CalendarDays size={26} />} title="No appointments found" message="Try another filter or schedule a new appointment." />}
          </div>
        </Card>
      )}

      <AppointmentForm open={form.open} onClose={() => setForm((f) => ({ ...f, open: false }))} initial={form.init} id={form.id} />
      <ConfirmDialog open={!!cancel} onClose={() => setCancel(null)} title="Cancel appointment?" confirmLabel="Cancel appointment" message={<>Cancel <strong>{cancel?.title}</strong> on {cancel && fmtDate(cancel.date)}? It will stay in history as cancelled.</>} onConfirm={() => { if (cancel) { edit('appointments', cancel.id, { status: 'Cancelled' }); toast('Appointment cancelled', 'info'); } }} />
    </div>
  );
}

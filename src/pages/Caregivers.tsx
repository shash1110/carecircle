import { useState } from 'react';
import { UserRoundCheck, Plus, Phone, Mail, Pencil, Trash2, CalendarPlus, BadgeCheck, Clock, Languages, CheckCircle2, XCircle, CalendarClock, Search, UserPlus, UserMinus } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Avatar, Badge, Card, ConfirmDialog, EmptyState, Field, Input, Modal, Notice, PageHeader, Select, Stars, Tabs, Textarea } from '../components/ui';
import { AppointmentForm, blankAppt, type ApptDraft } from '../components/AppointmentForm';
import { ApptStatusBadge } from '../components/shared';
import { cx, fmtDay, fmtTime, isValidEmail, isValidPhone, telHref, today } from '../lib/utils';
import type { Appointment, Caregiver } from '../types';

type Tab = 'profiles' | 'upcoming' | 'history';
type Draft = Omit<Caregiver, 'id'> & { skillsText: string; langText: string };

export default function Caregivers() {
  const { data, add, edit, remove, notify } = useData();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('profiles');
  const [q, setQ] = useState('');
  const [modal, setModal] = useState<{ id?: string; f: Draft } | null>(null);
  const [err, setErr] = useState<Record<string, string>>({});
  const [del, setDel] = useState<Caregiver | null>(null);
  const [visitForm, setVisitForm] = useState<{ open: boolean; init: ApptDraft; id?: string }>({ open: false, init: blankAppt({ type: 'Caregiver Visit' }) });
  const [complete, setComplete] = useState<{ a: Appointment; notes: string; rating: number } | null>(null);
  const [cancel, setCancel] = useState<Appointment | null>(null);
  const [filter, setFilter] = useState<'all' | 'assigned' | 'available'>('all');

  const elderName = data.elder.name;
  const visits = data.appointments.filter((a) => a.type === 'Caregiver Visit');
  const upcoming = visits.filter((v) => v.status === 'Scheduled').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const history = visits.filter((v) => v.status !== 'Scheduled').sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const list = data.caregivers
    .filter((c) => `${c.name} ${c.skills.join(' ')} ${c.specialisation}`.toLowerCase().includes(q.toLowerCase()))
    .filter((c) => filter === 'all' || (filter === 'assigned' ? c.assignedTo === elderName : c.assignedTo !== elderName));

  const openNew = () => {
    setErr({});
    setModal({ f: { name: '', phone: '', email: '', experienceYears: 1, skills: [], specialisation: '', availability: '', verification: 'Pending', assignedTo: '', rating: 0, languages: [], skillsText: '', langText: '' } });
  };

  const save = () => {
    if (!modal) return;
    const f = modal.f;
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = 'Name is required';
    if (!isValidPhone(f.phone)) e.phone = 'Valid phone number required';
    if (!isValidEmail(f.email)) e.email = 'Enter a valid email';
    if (f.experienceYears < 0 || f.experienceYears > 60) e.exp = 'Experience must be 0–60 years';
    if (!f.specialisation.trim()) e.spec = 'Specialisation is required';
    setErr(e);
    if (Object.keys(e).length) return;
    const { skillsText, langText, ...rest } = f;
    const clean = { ...rest, skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean), languages: langText.split(',').map((s) => s.trim()).filter(Boolean) };
    if (modal.id) edit('caregivers', modal.id, clean);
    else add('caregivers', clean);
    toast(modal.id ? 'Caregiver updated' : 'Caregiver added');
    setModal(null);
  };

  const toggleAssign = (c: Caregiver) => {
    const assigning = c.assignedTo !== elderName;
    edit('caregivers', c.id, { assignedTo: assigning ? elderName : '' });
    notify({ category: 'Caregiver', title: assigning ? 'Caregiver assigned' : 'Caregiver unassigned', message: `${c.name} ${assigning ? 'is now assigned to' : 'is no longer assigned to'} ${elderName}.` });
    toast(assigning ? `${c.name} assigned to ${elderName}` : `${c.name} unassigned`);
  };

  const setF = (p: Partial<Draft>) => modal && setModal({ ...modal, f: { ...modal.f, ...p } });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Caregiver Management"
        subtitle="Profiles, assignments, visit scheduling and visit records."
        icon={<UserRoundCheck size={22} />}
        actions={
          <>
            <button className="btn-secondary" onClick={() => setVisitForm({ open: true, init: blankAppt({ type: 'Caregiver Visit', time: '09:30', caregiverId: data.caregivers.find((c) => c.assignedTo === elderName)?.id }) })}><CalendarPlus size={18} /> Schedule visit</button>
            <button className="btn-primary" onClick={openNew}><Plus size={18} /> Add caregiver</button>
          </>
        }
      />
      <Notice tone="amber" icon={<BadgeCheck size={16} />}>
        <strong>Verification badges are sample data.</strong> “Verified (demo)” does not represent a real background or police verification. In production this would come from a verification partner.
      </Notice>

      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'profiles', label: 'Profiles', count: data.caregivers.length }, { id: 'upcoming', label: 'Scheduled visits', count: upcoming.length }, { id: 'history', label: 'Visit history', count: history.length }]} />

      {tab === 'profiles' && (
        <>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
              <Input placeholder="Search by name or skill" value={q} onChange={(e) => setQ(e.target.value)} className="!pl-9" aria-label="Search caregivers" />
            </div>
            <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="sm:!w-56" aria-label="Filter caregivers">
              <option value="all">All caregivers</option>
              <option value="assigned">Assigned to {elderName.split(' ')[0]}</option>
              <option value="available">Not assigned</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.map((c) => {
              const cgVisits = visits.filter((v) => v.caregiverId === c.id);
              const done = cgVisits.filter((v) => v.status === 'Completed');
              const ratings = done.filter((v) => v.feedbackRating).map((v) => v.feedbackRating!);
              const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : c.rating;
              return (
                <Card key={c.id} className="flex flex-col p-5">
                  <div className="flex items-start gap-3">
                    <Avatar name={c.name} size="lg" />
                    <div className="min-w-0 flex-1">
                      <p className="text-lg font-bold leading-tight">{c.name}</p>
                      <p className="text-sm font-medium text-teal-700 dark:text-teal-300">{c.specialisation}</p>
                      <div className="mt-1 flex items-center gap-1.5 text-sm"><Stars value={avg} size={14} /> <span className="muted text-xs">{avg ? avg.toFixed(1) : 'No ratings'}</span></div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Badge tone={c.verification === 'Verified (demo)' ? 'green' : 'amber'} icon={<BadgeCheck size={12} />}>{c.verification}</Badge>
                    <Badge tone={c.assignedTo ? 'blue' : 'slate'}>{c.assignedTo ? `Assigned: ${c.assignedTo.split(' ')[0]}` : 'Unassigned'}</Badge>
                  </div>
                  <dl className="mt-3 space-y-1.5 text-sm">
                    <div className="flex gap-2"><Clock size={15} className="mt-0.5 shrink-0 text-ink-500" /> {c.availability || '—'}</div>
                    <div className="flex gap-2"><BadgeCheck size={15} className="mt-0.5 shrink-0 text-ink-500" /> {c.experienceYears} yrs experience · {done.length} visits completed</div>
                    {c.languages.length > 0 && <div className="flex gap-2"><Languages size={15} className="mt-0.5 shrink-0 text-ink-500" /> {c.languages.join(', ')}</div>}
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-1">{c.skills.map((s) => <span key={s} className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs dark:bg-white/10">{s}</span>)}</div>
                  <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                    <a href={telHref(c.phone)} className="btn-teal btn-sm"><Phone size={14} /> Call</a>
                    <button className="btn-secondary btn-sm" onClick={() => setVisitForm({ open: true, init: blankAppt({ type: 'Caregiver Visit', caregiverId: c.id, time: '09:30' }) })}><CalendarPlus size={14} /> Schedule</button>
                    <button className={cx('btn-sm', c.assignedTo === elderName ? 'btn-ghost' : 'btn-secondary')} onClick={() => toggleAssign(c)}>
                      {c.assignedTo === elderName ? <><UserMinus size={14} /> Unassign</> : <><UserPlus size={14} /> Assign</>}
                    </button>
                    <div className="flex justify-end gap-1">
                      {c.email && <a href={`mailto:${c.email}`} className="btn-ghost !p-2" aria-label={`Email ${c.name}`}><Mail size={15} /></a>}
                      <button className="btn-ghost !p-2" aria-label={`Edit ${c.name}`} onClick={() => { setErr({}); setModal({ id: c.id, f: { ...c, skillsText: c.skills.join(', '), langText: c.languages.join(', ') } }); }}><Pencil size={15} /></button>
                      <button className="btn-ghost !p-2 text-red-600" aria-label={`Delete ${c.name}`} onClick={() => setDel(c)}><Trash2 size={15} /></button>
                    </div>
                  </div>
                </Card>
              );
            })}
            {!list.length && <Card className="md:col-span-2 xl:col-span-3"><EmptyState title="No caregivers found" message={q ? 'Try a different search.' : 'Add a caregiver to get started.'} /></Card>}
          </div>
        </>
      )}

      {tab === 'upcoming' && (
        <Card>
          {upcoming.length === 0 ? (
            <EmptyState title="No visits scheduled" action={<button className="btn-primary" onClick={() => setVisitForm({ open: true, init: blankAppt({ type: 'Caregiver Visit', time: '09:30' }) })}><CalendarPlus size={16} /> Schedule visit</button>} />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-white/5">
              {upcoming.map((v) => (
                <li key={v.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex flex-1 items-center gap-3">
                    <Avatar name={v.withWhom} />
                    <div>
                      <p className="font-semibold">{v.withWhom} <span className="muted font-normal">· {v.title}</span></p>
                      <p className="muted text-sm">{fmtDay(v.date)}, {fmtTime(v.time)} · {v.location}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {v.date <= today() && <button className="btn-teal btn-sm" onClick={() => setComplete({ a: v, notes: v.notes, rating: 5 })}><CheckCircle2 size={14} /> Record completion</button>}
                    <button className="btn-secondary btn-sm" onClick={() => setVisitForm({ open: true, init: { ...v }, id: v.id })}><CalendarClock size={14} /> Reschedule</button>
                    <button className="btn-ghost btn-sm text-red-600" onClick={() => setCancel(v)}><XCircle size={14} /> Cancel</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {tab === 'history' && (
        <Card>
          {history.length === 0 ? <EmptyState title="No past visits yet" /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead><tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-ink-500 dark:border-white/10"><th className="px-5 py-3">Date</th><th>Caregiver</th><th>Status</th><th>Visit notes</th><th className="pr-5">Feedback</th></tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {history.map((v) => (
                    <tr key={v.id} className="align-top">
                      <td className="whitespace-nowrap px-5 py-3 font-medium">{fmtDay(v.date)}<br /><span className="muted text-xs">{fmtTime(v.time)}</span></td>
                      <td className="py-3">{v.withWhom}</td>
                      <td className="py-3"><ApptStatusBadge status={v.status} /></td>
                      <td className="max-w-xs py-3 text-ink-700 dark:text-slate-300">{v.notes || '—'}</td>
                      <td className="py-3 pr-5">{v.feedbackRating ? <Stars value={v.feedbackRating} size={14} /> : v.status === 'Completed' ? <button className="text-xs font-semibold text-brand-600 hover:underline" onClick={() => setComplete({ a: v, notes: v.notes, rating: 5 })}>Add feedback</button> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Caregiver form */}
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? 'Edit caregiver' : 'Add caregiver'} size="lg" footer={<><button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary" onClick={save}>Save caregiver</button></>}>
        {modal && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full name" required error={err.name}><Input value={modal.f.name} invalid={!!err.name} onChange={(e) => setF({ name: e.target.value })} /></Field>
            <Field label="Specialisation" required error={err.spec}><Input value={modal.f.specialisation} invalid={!!err.spec} onChange={(e) => setF({ specialisation: e.target.value })} placeholder="e.g. Home health aide" /></Field>
            <Field label="Phone" required error={err.phone}><Input type="tel" value={modal.f.phone} invalid={!!err.phone} onChange={(e) => setF({ phone: e.target.value })} /></Field>
            <Field label="Email" error={err.email}><Input type="email" value={modal.f.email} invalid={!!err.email} onChange={(e) => setF({ email: e.target.value })} /></Field>
            <Field label="Experience (years)" error={err.exp}><Input type="number" min={0} max={60} value={modal.f.experienceYears} onChange={(e) => setF({ experienceYears: Number(e.target.value) })} /></Field>
            <Field label="Availability"><Input value={modal.f.availability} onChange={(e) => setF({ availability: e.target.value })} placeholder="Mon–Fri, 9 AM – 1 PM" /></Field>
            <div className="sm:col-span-2"><Field label="Skills" hint="Separate with commas"><Input value={modal.f.skillsText} onChange={(e) => setF({ skillsText: e.target.value })} placeholder="Vitals monitoring, Mobility assistance" /></Field></div>
            <Field label="Languages" hint="Separate with commas"><Input value={modal.f.langText} onChange={(e) => setF({ langText: e.target.value })} /></Field>
            <Field label="Verification status (demo)">
              <Select value={modal.f.verification} onChange={(e) => setF({ verification: e.target.value as Caregiver['verification'] })}><option>Pending</option><option>Verified (demo)</option></Select>
            </Field>
            <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2"><input type="checkbox" className="h-5 w-5 accent-teal-600" checked={modal.f.assignedTo === elderName} onChange={(e) => setF({ assignedTo: e.target.checked ? elderName : '' })} /> Assign to {elderName}</label>
          </div>
        )}
      </Modal>

      <AppointmentForm open={visitForm.open} onClose={() => setVisitForm((v) => ({ ...v, open: false }))} initial={visitForm.init} id={visitForm.id} lockType />

      <Modal open={!!complete} onClose={() => setComplete(null)} title="Record visit completion" footer={<><button className="btn-secondary" onClick={() => setComplete(null)}>Cancel</button><button className="btn-teal" onClick={() => {
        if (!complete) return;
        if (!complete.notes.trim()) { toast('Please add a short visit note', 'error'); return; }
        edit('appointments', complete.a.id, { status: 'Completed', notes: complete.notes.trim(), feedbackRating: complete.rating });
        notify({ category: 'Caregiver', title: 'Visit completed', message: `${complete.a.withWhom}: ${complete.notes.trim()}` });
        toast('Visit recorded as completed');
        setComplete(null);
      }}><CheckCircle2 size={16} /> Mark completed</button></>}>
        {complete && (
          <div className="space-y-4">
            <p className="text-sm"><strong>{complete.a.withWhom}</strong> · {fmtDay(complete.a.date)}, {fmtTime(complete.a.time)}</p>
            <Field label="Visit notes" required hint="Vitals, activities, mood, anything the family should know"><Textarea rows={4} value={complete.notes} onChange={(e) => setComplete({ ...complete, notes: e.target.value })} /></Field>
            <div>
              <p className="label">Family feedback rating</p>
              <Stars value={complete.rating} onChange={(r) => setComplete({ ...complete, rating: r })} size={28} />
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!cancel} onClose={() => setCancel(null)} title="Cancel this visit?" confirmLabel="Cancel visit" message={<>Cancel <strong>{cancel?.withWhom}</strong>’s visit on {cancel && fmtDay(cancel.date)} at {cancel && fmtTime(cancel.time)}?</>} onConfirm={() => { if (cancel) { edit('appointments', cancel.id, { status: 'Cancelled' }); notify({ category: 'Caregiver', title: 'Visit cancelled', message: `${cancel.withWhom} – ${fmtDay(cancel.date)} ${fmtTime(cancel.time)}` }); toast('Visit cancelled', 'info'); } }} />
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Delete caregiver?" message={<>Delete <strong>{del?.name}</strong>’s profile? Their past visit records will be kept.</>} onConfirm={() => { if (del) { remove('caregivers', del.id); toast('Caregiver deleted'); } }} />
    </div>
  );
}

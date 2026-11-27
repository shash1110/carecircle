import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Phone, Stethoscope, Hospital, ListChecks, Siren, Clock, Plus, Trash2, Lock, Droplet, MapPin, FileWarning } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useSettings } from '../store/SettingsContext';
import { useToast } from '../store/ToastContext';
import { SOSButton } from '../components/SOS';
import { Avatar, Badge, Card, CardHeader, ConfirmDialog, EmptyState, Field, Input, Modal, Notice, PageHeader, Select, Textarea } from '../components/ui';
import { EMERGENCY_INSTRUCTIONS, EMERGENCY_NUMBERS } from '../data/demoData';
import { cx, telHref, timeAgo } from '../lib/utils';
import type { EmergencyEvent } from '../types';

export default function SafetyCentre() {
  const { data, add, edit, remove, logEmergency } = useData();
  const { role, userName } = useSettings();
  const toast = useToast();
  const [newItem, setNewItem] = useState('');
  const [incident, setIncident] = useState<{ type: EmergencyEvent['type']; detail: string } | null>(null);
  const [clearLog, setClearLog] = useState(false);
  const doctor = data.doctors.find((d) => d.isFamilyDoctor);
  const done = data.checklist.filter((c) => c.done).length;
  const pct = data.checklist.length ? Math.round((done / data.checklist.length) * 100) : 0;
  const canSeeMedical = role !== 'coordinator' || data.privacy.shareMedicalWithCoordinator;
  const evTone = (t: EmergencyEvent['type']) => (t === 'SOS Triggered' || t === 'Fall Reported' ? 'red' : t === 'Incident Resolved' ? 'green' : t === 'Call Initiated' ? 'blue' : 'slate');

  return (
    <div className="space-y-5">
      <PageHeader title="Emergency & Safety Centre" subtitle="Everything needed in an emergency, in one place." icon={<ShieldCheck size={22} />} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="flex flex-col justify-between bg-gradient-to-br from-red-50 to-white p-5 dark:from-red-500/10 dark:to-transparent">
          <div>
            <h3 className="section-title flex items-center gap-2"><Siren size={18} className="text-red-600" /> SOS</h3>
            <p className="muted mt-1 text-sm">Opens emergency contacts and helplines. Calls are placed through your phone’s dialler.</p>
          </div>
          <SOSButton variant="hero" className="mt-4 !py-6" />
          <p className="muted mt-3 text-xs">No automatic SMS, GPS sharing or ambulance dispatch – these need external services that are not connected in this demo.</p>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Emergency contacts" icon={<Phone size={18} />} action={<Link to="/contacts" className="btn-ghost btn-sm">Manage</Link>} />
          <div className="grid grid-cols-1 gap-3 p-5 pt-3 sm:grid-cols-2">
            {data.emergencyContacts.map((c) => (
              <a key={c.id} href={telHref(c.phone)} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 transition hover:border-teal-400 hover:bg-teal-50/40 dark:border-white/10 dark:hover:bg-white/5">
                <Avatar name={c.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{c.name} {c.isPrimary && <Badge tone="amber">Primary</Badge>}</p>
                  <p className="muted truncate text-xs">{c.relationship} · {c.phone}</p>
                </div>
                <Phone size={18} className="text-teal-600" />
              </a>
            ))}
            {doctor && (
              <a href={telHref(doctor.phone)} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 transition hover:border-teal-400 dark:border-white/10 dark:hover:bg-white/5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-900/40"><Stethoscope size={20} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{doctor.name}</p>
                  <p className="muted truncate text-xs">Family doctor · {doctor.phone}</p>
                </div>
                <Phone size={18} className="text-teal-600" />
              </a>
            )}
            <a href={telHref(data.elder.hospitalPhone)} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 transition hover:border-teal-400 dark:border-white/10 dark:hover:bg-white/5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/15"><Hospital size={20} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{data.elder.hospitalPreference}</p>
                <p className="muted truncate text-xs">Preferred hospital · {data.elder.hospitalPhone}</p>
              </div>
              <Phone size={18} className="text-teal-600" />
            </a>
          </div>
          <div className="flex flex-wrap gap-2 px-5 pb-5">
            {EMERGENCY_NUMBERS.map((n) => (
              <a key={n.number} href={`tel:${n.number}`} className="rounded-xl bg-red-50 px-3 py-1.5 text-sm font-bold text-red-700 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-300">{n.number} <span className="font-medium">{n.label}</span></a>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader title="Important medical information" icon={<Droplet size={18} />} />
          {canSeeMedical ? (
            <dl className="space-y-2.5 p-5 pt-3 text-sm">
              <div><dt className="muted text-xs">Name & age</dt><dd className="font-semibold">{data.elder.name}, {data.elder.age}</dd></div>
              <div><dt className="muted text-xs">Address</dt><dd className="flex gap-1 font-semibold"><MapPin size={14} className="mt-0.5 shrink-0" />{data.elder.address}</dd></div>
              <div><dt className="muted text-xs">Blood group</dt><dd className="text-lg font-extrabold text-red-600">{data.elder.bloodGroup}</dd></div>
              <div><dt className="muted text-xs">Allergies</dt><dd className="flex flex-wrap gap-1">{data.elder.allergies.map((a) => <Badge key={a} tone="red">{a}</Badge>)}</dd></div>
              <div><dt className="muted text-xs">Conditions</dt><dd className="font-medium">{data.elder.conditions.join(', ')}</dd></div>
              <div><dt className="muted text-xs">Medicines</dt><dd className="font-medium">{data.medications.map((m) => `${m.name} ${m.dosage}`).join(', ')}</dd></div>
              <div><dt className="muted text-xs">Insurance</dt><dd className="font-medium">{data.elder.insuranceProvider} {data.elder.insurancePolicy && `(${data.elder.insurancePolicy})`}</dd></div>
            </dl>
          ) : (
            <EmptyState icon={<Lock size={24} />} title="Private" message="Medical details are hidden for coordinators unless the family grants consent." />
          )}
        </Card>

        <Card>
          <CardHeader title="Emergency instructions" icon={<FileWarning size={18} />} />
          <ol className="space-y-3 p-5 pt-3">
            {EMERGENCY_INSTRUCTIONS.map((s, i) => (
              <li key={s} className="flex gap-3 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <CardHeader title="Home safety checklist" subtitle={`${done} of ${data.checklist.length} done`} icon={<ListChecks size={18} />} />
          <div className="px-5 pt-3">
            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><div className="h-full rounded-full bg-sage-500 transition-all" style={{ width: `${pct}%` }} /></div>
          </div>
          <ul className="space-y-1 p-5 pt-3">
            {data.checklist.map((c) => (
              <li key={c.id} className="group flex items-center gap-2">
                <label className="flex flex-1 cursor-pointer items-center gap-3 rounded-lg py-1.5 text-sm">
                  <input type="checkbox" className="h-5 w-5 accent-teal-600" checked={c.done} onChange={() => edit('checklist', c.id, { done: !c.done })} />
                  <span className={cx(c.done && 'muted line-through')}>{c.label}</span>
                </label>
                <button className="btn-ghost !p-1.5 text-red-600 opacity-60 hover:opacity-100" aria-label={`Remove ${c.label}`} onClick={() => remove('checklist', c.id)}><Trash2 size={14} /></button>
              </li>
            ))}
          </ul>
          <form className="flex gap-2 px-5 pb-5" onSubmit={(e) => { e.preventDefault(); if (!newItem.trim()) return; add('checklist', { label: newItem.trim(), done: false }); setNewItem(''); toast('Checklist item added'); }}>
            <Input value={newItem} onChange={(e) => setNewItem(e.target.value)} placeholder="Add a safety item" aria-label="New checklist item" />
            <button className="btn-secondary !px-3" aria-label="Add item" disabled={!newItem.trim()}><Plus size={18} /></button>
          </form>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recent emergency activity"
          subtitle="Every SOS, call and incident is recorded here"
          icon={<Clock size={18} />}
          action={
            <div className="flex gap-2">
              <button className="btn-secondary btn-sm" onClick={() => setIncident({ type: 'Fall Reported', detail: '' })}><Plus size={14} /> Log incident</button>
              {role === 'coordinator' && data.emergencyLog.length > 0 && <button className="btn-ghost btn-sm text-red-600" onClick={() => setClearLog(true)}>Clear log</button>}
            </div>
          }
        />
        <ul className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
          {data.emergencyLog.map((e) => (
            <li key={e.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-3">
              <Badge tone={evTone(e.type)} className="self-start sm:w-36 sm:justify-center">{e.type}</Badge>
              <p className="flex-1 text-sm">{e.detail} <span className="muted">– {e.by}</span></p>
              <span className="muted text-xs">{new Date(e.time).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} · {timeAgo(e.time)}</span>
            </li>
          ))}
          {!data.emergencyLog.length && <EmptyState title="No emergency activity" message="Good news – nothing has been recorded." />}
        </ul>
      </Card>

      <Modal open={!!incident} onClose={() => setIncident(null)} title="Log an incident" footer={<><button className="btn-secondary" onClick={() => setIncident(null)}>Cancel</button><button className="btn-primary" onClick={() => {
        if (!incident) return;
        if (!incident.detail.trim()) { toast('Please describe what happened', 'error'); return; }
        logEmergency({ type: incident.type, detail: incident.detail.trim(), by: userName });
        toast('Incident recorded');
        setIncident(null);
      }}>Save to log</button></>}>
        {incident && (
          <div className="space-y-4">
            <Field label="Type"><Select value={incident.type} onChange={(e) => setIncident({ ...incident, type: e.target.value as EmergencyEvent['type'] })}><option>Fall Reported</option><option>Incident Resolved</option><option>Call Initiated</option></Select></Field>
            <Field label="What happened?" required><Textarea value={incident.detail} onChange={(e) => setIncident({ ...incident, detail: e.target.value })} placeholder="e.g. Slipped in the bathroom, no injury. Priya checked in." /></Field>
            <Notice>Logging an incident does not alert anyone automatically. Call the relevant contact directly.</Notice>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={clearLog} onClose={() => setClearLog(false)} title="Clear emergency log?" confirmLabel="Clear log" message="All emergency activity records will be permanently removed from this demo." onConfirm={() => { data.emergencyLog.forEach((e) => remove('emergencyLog', e.id)); toast('Emergency log cleared'); }} />
      <Notice tone="blue">Tip: keep a printed copy of this page near the phone. Use your browser’s Print option.</Notice>
    </div>
  );
}

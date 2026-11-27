import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, Phone, MapPin, Clock, Plus, Pencil, Trash2, Lock, Droplet, AlertTriangle, HeartPulse, Pill, Hospital, ShieldCheck, FileText, CalendarPlus, Star } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useSettings } from '../store/SettingsContext';
import { useToast } from '../store/ToastContext';
import { Avatar, Badge, Card, CardHeader, ConfirmDialog, DemoTag, EmptyState, Field, Input, Modal, Notice, PageHeader, Select, Tabs, Textarea } from '../components/ui';
import { AppointmentForm, blankAppt } from '../components/AppointmentForm';
import { AppointmentRow } from '../components/shared';
import { isMedActive } from '../lib/selectors';
import { fmtDate, isValidPhone, telHref, today } from '../lib/utils';
import type { Consultation, Doctor, ElderProfile } from '../types';

type Tab = 'doctor' | 'medical' | 'history';

export default function DoctorMedical() {
  const { data, add, edit, remove, update } = useData();
  const { role } = useSettings();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('doctor');
  const [docModal, setDocModal] = useState<{ id?: string; f: Omit<Doctor, 'id'> } | null>(null);
  const [docErr, setDocErr] = useState<Record<string, string>>({});
  const [delDoc, setDelDoc] = useState<Doctor | null>(null);
  const [apptOpen, setApptOpen] = useState(false);
  const [apptInit, setApptInit] = useState(blankAppt());
  const [medOpen, setMedOpen] = useState(false);
  const [consult, setConsult] = useState<Omit<Consultation, 'id'> | null>(null);
  const [consultErr, setConsultErr] = useState<Record<string, string>>({});
  const [delConsult, setDelConsult] = useState<Consultation | null>(null);

  const canSeeMedical = role !== 'coordinator' || data.privacy.shareMedicalWithCoordinator;
  const doctorAppts = data.appointments
    .filter((a) => ['Doctor', 'Follow-up', 'Diagnostic'].includes(a.type) && a.status === 'Scheduled' && a.date >= today())
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  const saveDoc = () => {
    if (!docModal) return;
    const f = docModal.f;
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = 'Doctor’s name is required';
    if (!f.speciality.trim()) e.speciality = 'Speciality is required';
    if (!isValidPhone(f.phone)) e.phone = 'Enter a valid phone number';
    setDocErr(e);
    if (Object.keys(e).length) return;
    let id = docModal.id;
    if (id) edit('doctors', id, f);
    else id = add('doctors', f);
    if (f.isFamilyDoctor) update((d) => ({ ...d, doctors: d.doctors.map((x) => ({ ...x, isFamilyDoctor: x.id === id })) }));
    toast(docModal.id ? 'Doctor updated' : 'Doctor added');
    setDocModal(null);
  };

  const saveConsult = () => {
    if (!consult) return;
    const e: Record<string, string> = {};
    if (!consult.date) e.date = 'Date required';
    if (!consult.doctorName.trim()) e.doctorName = 'Doctor required';
    if (!consult.reason.trim()) e.reason = 'Reason required';
    setConsultErr(e);
    if (Object.keys(e).length) return;
    add('consultations', consult);
    toast('Consultation added to history');
    setConsult(null);
  };

  const sortedConsults = useMemo(() => [...data.consultations].sort((a, b) => b.date.localeCompare(a.date)), [data.consultations]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Doctor & Medical"
        subtitle="Family doctor, appointments, consultation history and the medical profile."
        icon={<Stethoscope size={22} />}
        actions={<button className="btn-primary" onClick={() => { setApptInit(blankAppt({ withWhom: data.doctors.find((d) => d.isFamilyDoctor)?.name ?? '', location: data.doctors.find((d) => d.isFamilyDoctor)?.clinic ?? '' })); setApptOpen(true); }}><CalendarPlus size={18} /> Schedule appointment</button>}
      />
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'doctor', label: 'Doctors' }, { id: 'medical', label: 'Medical profile' }, { id: 'history', label: 'Consultation history', count: data.consultations.length }]} />

      {tab === 'doctor' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {data.doctors.length === 0 && <Card><EmptyState title="No doctor added" message="Add the family doctor so everyone can reach them quickly." /></Card>}
            {data.doctors.map((d) => (
              <Card key={d.id} className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <Avatar name={d.name} size="xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-extrabold">{d.name}</h2>
                      {d.isFamilyDoctor && <Badge tone="teal" icon={<Star size={11} className="fill-current" />}>Family doctor</Badge>}
                    </div>
                    <p className="font-medium text-teal-700 dark:text-teal-300">{d.speciality}</p>
                    <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                      <p className="flex gap-2"><Hospital size={16} className="mt-0.5 shrink-0 text-ink-500" /> {d.clinic}</p>
                      <p className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0 text-ink-500" /> {d.phone}</p>
                      <p className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-ink-500" /> {d.address}</p>
                      <p className="flex gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-ink-500" /> {d.timings}</p>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <a href={telHref(d.phone)} className="btn-teal"><Phone size={16} /> Call doctor</a>
                      {d.address && <a className="btn-secondary" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.address)}`}><MapPin size={16} /> Directions</a>}
                      <button className="btn-secondary" onClick={() => { setApptInit(blankAppt({ withWhom: d.name, location: d.clinic })); setApptOpen(true); }}><CalendarPlus size={16} /> Book</button>
                      <button className="btn-ghost !p-2.5" aria-label="Edit doctor" onClick={() => { setDocErr({}); setDocModal({ id: d.id, f: { ...d } }); }}><Pencil size={16} /></button>
                      <button className="btn-ghost !p-2.5 text-red-600" aria-label="Delete doctor" onClick={() => setDelDoc(d)}><Trash2 size={16} /></button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
            <button className="btn-secondary w-full !py-3" onClick={() => { setDocErr({}); setDocModal({ f: { name: '', speciality: '', clinic: '', phone: '', address: '', timings: '', isFamilyDoctor: data.doctors.length === 0 } }); }}>
              <Plus size={18} /> Add doctor
            </button>
            <DemoTag />
          </div>
          <Card>
            <CardHeader title="Upcoming medical appointments" icon={<FileText size={18} />} />
            <div className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
              {doctorAppts.length ? doctorAppts.map((a) => <AppointmentRow key={a.id} a={a} compact right={<span />} />) : <EmptyState title="Nothing scheduled" />}
            </div>
            <div className="px-5 pb-5"><Link to="/appointments" className="btn-secondary w-full">Open calendar</Link></div>
          </Card>
        </div>
      )}

      {tab === 'medical' &&
        (!canSeeMedical ? (
          <Card>
            <EmptyState icon={<Lock size={26} />} title="Medical profile is private" message="The family has not granted care coordinators access to medical details. Ask the family to enable it in Settings → Privacy & consent." />
          </Card>
        ) : (
          <div className="space-y-4">
            <Notice icon={<ShieldCheck size={16} />}>
              <strong>Visible to:</strong> {data.elder.name} and family members{data.privacy.shareMedicalWithCoordinator ? ', CareCircle coordinator (consented)' : ''}{data.privacy.shareMedicalWithCaregivers ? ', assigned caregivers (consented)' : ''}. Change in Settings → Privacy & consent.
            </Notice>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Card className="p-5">
                <p className="muted mb-1 flex items-center gap-2 text-sm font-semibold"><Droplet size={16} className="text-red-500" /> Blood group</p>
                <p className="text-3xl font-extrabold">{data.elder.bloodGroup || '—'}</p>
              </Card>
              <Card className="p-5">
                <p className="muted mb-2 flex items-center gap-2 text-sm font-semibold"><AlertTriangle size={16} className="text-amber-500" /> Known allergies</p>
                <div className="flex flex-wrap gap-1.5">{data.elder.allergies.length ? data.elder.allergies.map((a) => <Badge key={a} tone="red">{a}</Badge>) : <span className="muted text-sm">None recorded</span>}</div>
              </Card>
              <Card className="p-5">
                <p className="muted mb-2 flex items-center gap-2 text-sm font-semibold"><HeartPulse size={16} className="text-brand-500" /> Existing conditions</p>
                <div className="flex flex-wrap gap-1.5">{data.elder.conditions.map((c) => <Badge key={c} tone="blue">{c}</Badge>)}</div>
              </Card>
              <Card className="p-5 md:col-span-2 xl:col-span-1">
                <p className="muted mb-2 flex items-center gap-2 text-sm font-semibold"><Pill size={16} /> Current medications</p>
                <ul className="space-y-1 text-sm">
                  {data.medications.filter((m) => isMedActive(m, today())).map((m) => <li key={m.id}><strong>{m.name}</strong> {m.dosage} · {m.frequency}</li>)}
                </ul>
                <Link to="/medications" className="mt-2 inline-block text-xs font-semibold text-brand-600 hover:underline">Manage medicines →</Link>
              </Card>
              <Card className="p-5">
                <p className="muted mb-2 flex items-center gap-2 text-sm font-semibold"><Hospital size={16} /> Hospital preference</p>
                <p className="font-semibold">{data.elder.hospitalPreference}</p>
                <p className="muted text-sm">{data.elder.hospitalAddress}</p>
                {data.elder.hospitalPhone && <a href={telHref(data.elder.hospitalPhone)} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-brand-600"><Phone size={14} /> {data.elder.hospitalPhone}</a>}
              </Card>
              <Card className="p-5">
                <p className="muted mb-2 flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={16} /> Insurance (optional)</p>
                <p className="font-semibold">{data.elder.insuranceProvider || 'Not added'}</p>
                {data.elder.insurancePolicy && <p className="muted font-mono text-sm">Policy: {data.elder.insurancePolicy}</p>}
              </Card>
              <Card className="p-5 md:col-span-2 xl:col-span-3">
                <p className="muted mb-2 text-sm font-semibold">Important medical notes</p>
                <p className="text-sm">{data.elder.medicalNotes || '—'}</p>
              </Card>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {role !== 'coordinator' && <button className="btn-primary" onClick={() => setMedOpen(true)}><Pencil size={16} /> Edit medical profile</button>}
              <DemoTag />
            </div>
          </div>
        ))}

      {tab === 'history' && (
        <Card>
          <CardHeader title="Consultation history" icon={<FileText size={18} />} action={<button className="btn-primary btn-sm" onClick={() => { setConsultErr({}); setConsult({ date: today(), doctorName: data.doctors[0]?.name ?? '', reason: '', notes: '' }); }}><Plus size={14} /> Add</button>} />
          <ol className="relative mx-5 my-4 border-l-2 border-slate-100 dark:border-white/10">
            {sortedConsults.map((c) => (
              <li key={c.id} className="mb-5 ml-5">
                <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full bg-teal-500 ring-4 ring-white dark:ring-[#11232d]" />
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="muted text-xs font-semibold">{fmtDate(c.date)}</p>
                    <p className="font-bold">{c.reason}</p>
                    <p className="text-sm text-teal-700 dark:text-teal-300">{c.doctorName}</p>
                    {c.notes && <p className="mt-1 text-sm text-ink-700 dark:text-slate-300">{c.notes}</p>}
                  </div>
                  <button className="btn-ghost !p-2 text-red-600" aria-label="Delete consultation" onClick={() => setDelConsult(c)}><Trash2 size={15} /></button>
                </div>
              </li>
            ))}
            {!sortedConsults.length && <EmptyState title="No consultations recorded" />}
          </ol>
        </Card>
      )}

      {/* Doctor modal */}
      <Modal open={!!docModal} onClose={() => setDocModal(null)} title={docModal?.id ? 'Edit doctor' : 'Add doctor'} footer={<><button className="btn-secondary" onClick={() => setDocModal(null)}>Cancel</button><button className="btn-primary" onClick={saveDoc}>Save</button></>}>
        {docModal && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Doctor’s name" required error={docErr.name}><Input value={docModal.f.name} invalid={!!docErr.name} onChange={(e) => setDocModal({ ...docModal, f: { ...docModal.f, name: e.target.value } })} placeholder="Dr. …" /></Field>
              <Field label="Speciality" required error={docErr.speciality}><Input value={docModal.f.speciality} invalid={!!docErr.speciality} onChange={(e) => setDocModal({ ...docModal, f: { ...docModal.f, speciality: e.target.value } })} placeholder="General Physician" /></Field>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Hospital / clinic"><Input value={docModal.f.clinic} onChange={(e) => setDocModal({ ...docModal, f: { ...docModal.f, clinic: e.target.value } })} /></Field>
              <Field label="Phone" required error={docErr.phone}><Input type="tel" value={docModal.f.phone} invalid={!!docErr.phone} onChange={(e) => setDocModal({ ...docModal, f: { ...docModal.f, phone: e.target.value } })} /></Field>
            </div>
            <Field label="Clinic address"><Textarea rows={2} value={docModal.f.address} onChange={(e) => setDocModal({ ...docModal, f: { ...docModal.f, address: e.target.value } })} /></Field>
            <Field label="Consultation timings"><Input value={docModal.f.timings} onChange={(e) => setDocModal({ ...docModal, f: { ...docModal.f, timings: e.target.value } })} placeholder="Mon–Sat, 10 AM – 1 PM" /></Field>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-5 w-5 accent-teal-600" checked={docModal.f.isFamilyDoctor} onChange={(e) => setDocModal({ ...docModal, f: { ...docModal.f, isFamilyDoctor: e.target.checked } })} /> This is the family doctor</label>
          </div>
        )}
      </Modal>

      <MedicalProfileModal open={medOpen} onClose={() => setMedOpen(false)} />

      <Modal open={!!consult} onClose={() => setConsult(null)} title="Add consultation" footer={<><button className="btn-secondary" onClick={() => setConsult(null)}>Cancel</button><button className="btn-primary" onClick={saveConsult}>Save</button></>}>
        {consult && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Date" required error={consultErr.date}><Input type="date" max={today()} value={consult.date} onChange={(e) => setConsult({ ...consult, date: e.target.value })} /></Field>
              <Field label="Doctor" required error={consultErr.doctorName}><Input list="doctor-list-c" value={consult.doctorName} invalid={!!consultErr.doctorName} onChange={(e) => setConsult({ ...consult, doctorName: e.target.value })} /><datalist id="doctor-list-c">{data.doctors.map((d) => <option key={d.id} value={d.name} />)}</datalist></Field>
            </div>
            <Field label="Reason for visit" required error={consultErr.reason}><Input value={consult.reason} invalid={!!consultErr.reason} onChange={(e) => setConsult({ ...consult, reason: e.target.value })} /></Field>
            <Field label="Notes / advice given"><Textarea value={consult.notes} onChange={(e) => setConsult({ ...consult, notes: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <AppointmentForm open={apptOpen} onClose={() => setApptOpen(false)} initial={apptInit} />
      <ConfirmDialog open={!!delDoc} onClose={() => setDelDoc(null)} title="Remove doctor?" message={<>Remove <strong>{delDoc?.name}</strong>? Past appointments are kept.</>} onConfirm={() => { if (delDoc) { remove('doctors', delDoc.id); toast('Doctor removed'); } }} />
      <ConfirmDialog open={!!delConsult} onClose={() => setDelConsult(null)} title="Delete consultation?" message="This entry will be removed from the history." onConfirm={() => { if (delConsult) { remove('consultations', delConsult.id); toast('Consultation deleted'); } }} />
    </div>
  );
}

const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

function MedicalProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, update } = useData();
  const toast = useToast();
  const [f, setF] = useState<ElderProfile & { allergiesText: string; conditionsText: string }>(() => ({ ...data.elder, allergiesText: '', conditionsText: '' }));
  const [lastOpen, setLastOpen] = useState(false);
  if (open && !lastOpen) {
    setF({ ...data.elder, allergiesText: data.elder.allergies.join(', '), conditionsText: data.elder.conditions.join(', ') });
    setLastOpen(true);
  }
  if (!open && lastOpen) setLastOpen(false);
  const split = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
  const save = () => {
    const { allergiesText, conditionsText, ...rest } = f;
    update((d) => ({ ...d, elder: { ...rest, allergies: split(allergiesText), conditions: split(conditionsText) } }));
    toast('Medical profile saved');
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Edit medical profile" size="lg" footer={<><button className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>Save profile</button></>}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Blood group"><Select value={f.bloodGroup} onChange={(e) => setF({ ...f, bloodGroup: e.target.value })}>{BLOOD.map((b) => <option key={b}>{b}</option>)}</Select></Field>
        <Field label="Care status"><Select value={f.careStatus} onChange={(e) => setF({ ...f, careStatus: e.target.value as ElderProfile['careStatus'] })}><option>Stable</option><option>Under Observation</option><option>Needs Attention</option></Select></Field>
        <Field label="Known allergies" hint="Separate with commas"><Input value={f.allergiesText} onChange={(e) => setF({ ...f, allergiesText: e.target.value })} /></Field>
        <Field label="Existing conditions" hint="Separate with commas"><Input value={f.conditionsText} onChange={(e) => setF({ ...f, conditionsText: e.target.value })} /></Field>
        <Field label="Preferred hospital"><Input value={f.hospitalPreference} onChange={(e) => setF({ ...f, hospitalPreference: e.target.value })} /></Field>
        <Field label="Hospital phone"><Input value={f.hospitalPhone} onChange={(e) => setF({ ...f, hospitalPhone: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="Hospital address"><Input value={f.hospitalAddress} onChange={(e) => setF({ ...f, hospitalAddress: e.target.value })} /></Field></div>
        <Field label="Insurance provider (optional)"><Input value={f.insuranceProvider} onChange={(e) => setF({ ...f, insuranceProvider: e.target.value })} /></Field>
        <Field label="Policy number (optional)"><Input value={f.insurancePolicy} onChange={(e) => setF({ ...f, insurancePolicy: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="Important medical notes"><Textarea value={f.medicalNotes} onChange={(e) => setF({ ...f, medicalNotes: e.target.value })} /></Field></div>
      </div>
    </Modal>
  );
}

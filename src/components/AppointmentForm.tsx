import { useEffect, useState } from 'react';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Field, Input, Modal, Select, Textarea } from './ui';
import type { Appointment, AppointmentType, AppointmentStatus } from '../types';
import { fmtDay, fmtTime, today } from '../lib/utils';

export type ApptDraft = Omit<Appointment, 'id'>;

export const blankAppt = (patch: Partial<ApptDraft> = {}): ApptDraft => ({
  title: '',
  type: 'Doctor',
  date: today(),
  time: '10:00',
  location: '',
  withWhom: '',
  status: 'Scheduled',
  notes: '',
  ...patch,
});

const TYPES: AppointmentType[] = ['Doctor', 'Diagnostic', 'Physiotherapy', 'Caregiver Visit', 'Follow-up'];
const STATUSES: AppointmentStatus[] = ['Scheduled', 'Completed', 'Cancelled', 'Missed'];

export function AppointmentForm({
  open,
  onClose,
  initial,
  id,
  lockType,
}: {
  open: boolean;
  onClose: () => void;
  initial: ApptDraft;
  id?: string;
  lockType?: boolean;
}) {
  const { data, add, edit, notify } = useData();
  const toast = useToast();
  const [f, setF] = useState<ApptDraft>(initial);
  const [err, setErr] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setF(initial);
      setErr({});
    }
  }, [open, initial]);

  const set = (p: Partial<ApptDraft>) => setF((x) => ({ ...x, ...p }));

  const save = () => {
    const e: Record<string, string> = {};
    const isVisit = f.type === 'Caregiver Visit';
    if (!isVisit && !f.title.trim()) e.title = 'Give the appointment a title';
    if (!f.date) e.date = 'Choose a date';
    if (!f.time) e.time = 'Choose a time';
    if (isVisit && !f.caregiverId) e.caregiverId = 'Select a caregiver';
    if (!isVisit && !f.withWhom.trim()) e.withWhom = 'Who is the appointment with?';
    if (!id && f.status === 'Scheduled' && f.date < today()) e.date = 'Date cannot be in the past for a new appointment';
    setErr(e);
    if (Object.keys(e).length) return;
    const cg = data.caregivers.find((c) => c.id === f.caregiverId);
    const clean: ApptDraft = {
      ...f,
      title: f.title.trim() || (isVisit ? 'Care visit' : ''),
      withWhom: isVisit ? cg?.name ?? '' : f.withWhom.trim(),
      location: f.location.trim() || (isVisit ? 'Home' : ''),
      caregiverId: isVisit ? f.caregiverId : undefined,
    };
    if (id) {
      edit('appointments', id, clean);
      toast('Appointment updated');
    } else {
      add('appointments', clean);
      notify({
        category: isVisit ? 'Caregiver' : 'Appointment',
        title: isVisit ? 'Caregiver visit scheduled' : 'New appointment scheduled',
        message: `${clean.title} – ${fmtDay(clean.date)} at ${fmtTime(clean.time)} with ${clean.withWhom}.`,
      });
      toast(isVisit ? 'Visit scheduled' : 'Appointment scheduled');
    }
    onClose();
  };

  const isVisit = f.type === 'Caregiver Visit';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={id ? 'Edit appointment' : isVisit ? 'Schedule caregiver visit' : 'New appointment'}
      footer={<><button className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>{id ? 'Save changes' : 'Schedule'}</button></>}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Type">
            <Select value={f.type} disabled={lockType} onChange={(e) => set({ type: e.target.value as AppointmentType })}>
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </Field>
          {id && (
            <Field label="Status">
              <Select value={f.status} onChange={(e) => set({ status: e.target.value as AppointmentStatus })}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </Select>
            </Field>
          )}
        </div>
        <Field label={isVisit ? 'Visit title (optional)' : 'Title'} required={!isVisit} error={err.title}>
          <Input value={f.title} invalid={!!err.title} onChange={(e) => set({ title: e.target.value })} placeholder={isVisit ? 'Daily care visit' : 'e.g. Diabetes review'} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Date" required error={err.date}><Input type="date" value={f.date} invalid={!!err.date} onChange={(e) => set({ date: e.target.value })} /></Field>
          <Field label="Time" required error={err.time}><Input type="time" value={f.time} invalid={!!err.time} onChange={(e) => set({ time: e.target.value })} /></Field>
        </div>
        {isVisit ? (
          <Field label="Caregiver" required error={err.caregiverId}>
            <Select value={f.caregiverId ?? ''} invalid={!!err.caregiverId} onChange={(e) => set({ caregiverId: e.target.value })}>
              <option value="">Select caregiver…</option>
              {data.caregivers.map((c) => <option key={c.id} value={c.id}>{c.name} – {c.availability}</option>)}
            </Select>
          </Field>
        ) : (
          <Field label="With (doctor / lab / therapist)" required error={err.withWhom}>
            <Input value={f.withWhom} invalid={!!err.withWhom} onChange={(e) => set({ withWhom: e.target.value })} placeholder="e.g. Dr. Meera Krishnan" list="doctor-list" />
            <datalist id="doctor-list">{data.doctors.map((d) => <option key={d.id} value={d.name} />)}</datalist>
          </Field>
        )}
        <Field label="Location"><Input value={f.location} onChange={(e) => set({ location: e.target.value })} placeholder={isVisit ? 'Home' : 'Clinic / hospital address'} /></Field>
        <Field label="Notes"><Textarea value={f.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Preparation, documents to carry, visit notes…" /></Field>
      </div>
    </Modal>
  );
}

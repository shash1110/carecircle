import { useState } from 'react';
import { PhoneCall, Plus, Phone, Pencil, Trash2, Star, Search } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Avatar, Badge, Card, ConfirmDialog, DemoTag, EmptyState, Field, Input, Modal, Notice, PageHeader, Select, Textarea } from '../components/ui';
import { SOSButton } from '../components/SOS';
import { EMERGENCY_NUMBERS } from '../data/demoData';
import { isValidPhone, telHref } from '../lib/utils';
import type { EmergencyContact, Priority } from '../types';

type Form = Omit<EmergencyContact, 'id'>;
const EMPTY: Form = { name: '', relationship: '', phone: '', priority: 'High', isPrimary: false, notes: '' };

export default function EmergencyContacts() {
  const { data, add, edit, remove, update } = useData();
  const toast = useToast();
  const [modal, setModal] = useState<{ id?: string; form: Form } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [del, setDel] = useState<EmergencyContact | null>(null);
  const [q, setQ] = useState('');

  const order: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };
  const list = [...data.emergencyContacts]
    .filter((c) => `${c.name} ${c.relationship} ${c.phone}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || order[a.priority] - order[b.priority]);

  const setPrimary = (id: string) => {
    update((d) => ({ ...d, emergencyContacts: d.emergencyContacts.map((c) => ({ ...c, isPrimary: c.id === id })) }));
    toast('Primary emergency contact updated');
  };

  const save = () => {
    if (!modal) return;
    const f = modal.form;
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = 'Name is required';
    if (!f.relationship.trim()) e.relationship = 'Relationship is required';
    if (!isValidPhone(f.phone)) e.phone = 'Enter a valid phone number (8–16 digits, may start with +)';
    setErrors(e);
    if (Object.keys(e).length) return;
    const clean = { ...f, name: f.name.trim(), relationship: f.relationship.trim(), phone: f.phone.trim() };
    let id = modal.id;
    if (id) edit('emergencyContacts', id, clean);
    else id = add('emergencyContacts', clean);
    if (clean.isPrimary || data.emergencyContacts.length === 0) setPrimary(id);
    toast(modal.id ? 'Contact updated' : 'Contact added');
    setModal(null);
  };

  const set = (patch: Partial<Form>) => modal && setModal({ ...modal, form: { ...modal.form, ...patch } });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Emergency Contacts"
        subtitle="People to call first in an emergency. Tap Call to use your phone’s dialler."
        icon={<PhoneCall size={22} />}
        actions={
          <>
            <button className="btn-primary" onClick={() => { setErrors({}); setModal({ form: { ...EMPTY, isPrimary: data.emergencyContacts.length === 0 } }); }}>
              <Plus size={18} /> Add contact
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
            <Input placeholder="Search contacts" value={q} onChange={(e) => setQ(e.target.value)} className="!pl-9" aria-label="Search contacts" />
          </div>
          {list.length === 0 && (
            <Card>
              <EmptyState
                icon={<PhoneCall size={26} />}
                title={q ? 'No contacts match your search' : 'No emergency contacts yet'}
                message="Add at least two people who can respond quickly."
                action={!q && <button className="btn-primary" onClick={() => setModal({ form: { ...EMPTY, isPrimary: true } })}><Plus size={16} /> Add contact</button>}
              />
            </Card>
          )}
          {list.map((c) => (
            <Card key={c.id} className="p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-3">
                  <Avatar name={c.name} size="lg" />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-lg font-bold">
                      {c.name}
                      {c.isPrimary && <Badge tone="amber" icon={<Star size={11} className="fill-current" />}>Primary</Badge>}
                    </p>
                    <p className="muted text-sm">{c.relationship}</p>
                    <p className="font-mono text-sm font-semibold">{c.phone}</p>
                    {c.notes && <p className="muted mt-0.5 text-xs">{c.notes}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={c.priority === 'High' ? 'red' : c.priority === 'Medium' ? 'amber' : 'slate'}>{c.priority} priority</Badge>
                  <a href={telHref(c.phone)} className="btn-teal"><Phone size={16} /> Call</a>
                  {!c.isPrimary && <button className="btn-secondary btn-sm" onClick={() => setPrimary(c.id)}><Star size={14} /> Make primary</button>}
                  <button className="btn-ghost !p-2" aria-label={`Edit ${c.name}`} onClick={() => { setErrors({}); setModal({ id: c.id, form: { ...c } }); }}><Pencil size={16} /></button>
                  <button className="btn-ghost !p-2 text-red-600" aria-label={`Delete ${c.name}`} onClick={() => setDel(c)}><Trash2 size={16} /></button>
                </div>
              </div>
            </Card>
          ))}
          <DemoTag />
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="section-title mb-3">SOS</h3>
            <SOSButton variant="panel" />
            <p className="muted mt-3 text-xs">SOS opens a screen to call your contacts and helplines. It does <strong>not</strong> send SMS, share location or call an ambulance automatically.</p>
          </Card>
          <Card className="p-5">
            <h3 className="section-title mb-3">National helplines (India)</h3>
            <ul className="space-y-2">
              {EMERGENCY_NUMBERS.map((n) => (
                <li key={n.number}>
                  <a href={`tel:${n.number}`} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 hover:bg-slate-100 dark:bg-white/5 dark:hover:bg-white/10">
                    <span>
                      <span className="block text-sm font-semibold">{n.label}</span>
                      {n.note && <span className="muted block text-xs">{n.note}</span>}
                    </span>
                    <span className="text-lg font-extrabold text-red-600">{n.number}</span>
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal?.id ? 'Edit contact' : 'Add emergency contact'}
        footer={<><button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary" onClick={save}>Save contact</button></>}
      >
        {modal && (
          <div className="space-y-4">
            <Field label="Full name" required error={errors.name}><Input value={modal.form.name} invalid={!!errors.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Priya Venkatesh" /></Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Relationship" required error={errors.relationship}><Input value={modal.form.relationship} invalid={!!errors.relationship} onChange={(e) => set({ relationship: e.target.value })} placeholder="e.g. Son, Neighbour" /></Field>
              <Field label="Priority">
                <Select value={modal.form.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>
                  <option>High</option><option>Medium</option><option>Low</option>
                </Select>
              </Field>
            </div>
            <Field label="Phone number" required error={errors.phone} hint="Include country code, e.g. +91 98765 43210"><Input type="tel" inputMode="tel" value={modal.form.phone} invalid={!!errors.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="+91 " /></Field>
            <Field label="Notes (optional)"><Textarea value={modal.form.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="e.g. Has spare key, lives 10 min away" /></Field>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="h-5 w-5 accent-teal-600" checked={modal.form.isPrimary} onChange={(e) => set({ isPrimary: e.target.checked })} />
              Make this the primary emergency contact
            </label>
            <Notice>Contacts are stored in this browser for the demo. They are not messaged automatically.</Notice>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        title="Delete contact?"
        message={<>Remove <strong>{del?.name}</strong> from emergency contacts? {del?.isPrimary && 'They are currently the primary contact – another contact will be made primary.'}</>}
        onConfirm={() => {
          if (!del) return;
          remove('emergencyContacts', del.id);
          if (del.isPrimary) {
            const next = data.emergencyContacts.find((c) => c.id !== del.id);
            if (next) edit('emergencyContacts', next.id, { isPrimary: true });
          }
          toast('Contact deleted');
        }}
      />
    </div>
  );
}

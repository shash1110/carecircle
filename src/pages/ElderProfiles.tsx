import { useState } from 'react';
import { Contact, Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Avatar, Badge, Card, ConfirmDialog, DemoTag, EmptyState, Field, Input, Modal, PageHeader, Select } from '../components/ui';
import { statusTone } from './CoordinatorDashboard';
import type { ManagedElder, PlanId } from '../types';

type Draft = Omit<ManagedElder, 'id'>;

export default function ElderProfiles() {
  const { data, add, edit, remove } = useData();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [modal, setModal] = useState<{ id?: string; f: Draft } | null>(null);
  const [err, setErr] = useState<Record<string, string>>({});
  const [del, setDel] = useState<ManagedElder | null>(null);

  const list = data.managedElders
    .filter((e) => status === 'all' || e.status === status)
    .filter((e) => `${e.name} ${e.city} ${e.family}`.toLowerCase().includes(q.toLowerCase()));

  const save = () => {
    if (!modal) return;
    const f = modal.f;
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = 'Name required';
    if (!f.family.trim()) e.family = 'Family contact required';
    if (!(f.age >= 40 && f.age <= 120)) e.age = 'Age 40–120';
    setErr(e);
    if (Object.keys(e).length) return;
    if (modal.id) edit('managedElders', modal.id, f);
    else add('managedElders', f);
    toast(modal.id ? 'Profile updated' : 'Elder profile added');
    setModal(null);
  };

  const set = (p: Partial<Draft>) => modal && setModal({ ...modal, f: { ...modal.f, ...p } });

  return (
    <div className="space-y-5">
      <PageHeader title="Elder Profiles" subtitle="All elderly members coordinated by CareCircle." icon={<Contact size={22} />} actions={<button className="btn-primary" onClick={() => { setErr({}); setModal({ f: { name: '', age: 70, city: '', family: '', plan: 'essential', status: 'Stable', caregiverId: '' } }); }}><Plus size={18} /> Add elder</button>} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, city or family" className="!pl-9" aria-label="Search elders" />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:!w-56" aria-label="Filter by status">
          <option value="all">All statuses</option><option>Stable</option><option>Under Observation</option><option>Needs Attention</option>
        </Select>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((e) => {
          const cg = data.caregivers.find((c) => c.id === e.caregiverId);
          return (
            <Card key={e.id} className="p-5">
              <div className="flex items-start gap-3">
                <Avatar name={e.name} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{e.name}</p>
                  <p className="muted text-sm">{e.age} yrs · {e.city}</p>
                  <p className="muted text-xs">Family: {e.family}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge tone={statusTone(e.status)}>{e.status}</Badge>
                <Badge tone="blue">{e.plan}</Badge>
              </div>
              <div className="mt-3">
                <p className="label !mb-1 text-xs">Assigned caregiver</p>
                <Select value={e.caregiverId} onChange={(ev) => { edit('managedElders', e.id, { caregiverId: ev.target.value }); toast('Caregiver assignment updated'); }} className="!py-2 text-sm" aria-label={`Caregiver for ${e.name}`}>
                  <option value="">Unassigned</option>
                  {data.caregivers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
                {!cg && <p className="mt-1 text-xs font-medium text-amber-600">No caregiver assigned</p>}
              </div>
              <div className="mt-4 flex gap-2">
                <button className="btn-secondary btn-sm flex-1" onClick={() => { setErr({}); setModal({ id: e.id, f: { ...e } }); }}><Pencil size={14} /> Edit</button>
                <button className="btn-ghost btn-sm text-red-600" onClick={() => setDel(e)}><Trash2 size={14} /></button>
              </div>
            </Card>
          );
        })}
        {!list.length && <Card className="md:col-span-2 xl:col-span-3"><EmptyState title="No elders match" /></Card>}
      </div>
      <DemoTag label="Sample operational data" />

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? 'Edit elder profile' : 'Add elder profile'} footer={<><button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary" onClick={save}>Save</button></>}>
        {modal && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Name" required error={err.name}><Input value={modal.f.name} invalid={!!err.name} onChange={(e) => set({ name: e.target.value })} /></Field>
            <Field label="Age" required error={err.age}><Input type="number" value={modal.f.age} onChange={(e) => set({ age: Number(e.target.value) })} /></Field>
            <Field label="City"><Input value={modal.f.city} onChange={(e) => set({ city: e.target.value })} /></Field>
            <Field label="Family contact" required error={err.family}><Input value={modal.f.family} invalid={!!err.family} onChange={(e) => set({ family: e.target.value })} /></Field>
            <Field label="Plan"><Select value={modal.f.plan} onChange={(e) => set({ plan: e.target.value as PlanId })}><option value="essential">Essential</option><option value="plus">Plus</option><option value="premium">Premium</option></Select></Field>
            <Field label="Status"><Select value={modal.f.status} onChange={(e) => set({ status: e.target.value as ManagedElder['status'] })}><option>Stable</option><option>Under Observation</option><option>Needs Attention</option></Select></Field>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Remove elder profile?" message={<>Remove <strong>{del?.name}</strong> from coordination?</>} onConfirm={() => { if (del) { remove('managedElders', del.id); toast('Profile removed'); } }} />
    </div>
  );
}

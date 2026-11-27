import { useState } from 'react';
import { ClipboardList, Plus, Search, Trash2 } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Badge, Card, ConfirmDialog, DemoTag, EmptyState, Field, Input, Modal, PageHeader, Select, Tabs, Textarea } from '../components/ui';
import { priorityTone, statusTone } from './CoordinatorDashboard';
import { timeAgo } from '../lib/utils';
import type { Priority, ServiceRequest } from '../types';

type S = ServiceRequest['status'];

export default function ServiceRequests() {
  const { data, add, edit, remove, notify } = useData();
  const toast = useToast();
  const [tab, setTab] = useState<'all' | S>('all');
  const [q, setQ] = useState('');
  const [form, setForm] = useState<Omit<ServiceRequest, 'id' | 'created'> | null>(null);
  const [err, setErr] = useState<Record<string, string>>({});
  const [del, setDel] = useState<ServiceRequest | null>(null);

  const list = data.serviceRequests
    .filter((r) => tab === 'all' || r.status === tab)
    .filter((r) => `${r.type} ${r.elder} ${r.family}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.created.localeCompare(a.created));

  const save = () => {
    if (!form) return;
    const e: Record<string, string> = {};
    if (!form.type.trim()) e.type = 'Describe the request';
    if (!form.elder) e.elder = 'Select an elder';
    setErr(e);
    if (Object.keys(e).length) return;
    const elder = data.managedElders.find((m) => m.name === form.elder);
    add('serviceRequests', { ...form, family: elder ? `${elder.family.split(' ').slice(-1)[0]} family` : form.family, created: new Date().toISOString() });
    toast('Service request created');
    setForm(null);
  };

  const updateStatus = (r: ServiceRequest, status: S) => {
    edit('serviceRequests', r.id, { status });
    if (r.elder === data.elder.name) notify({ category: 'Family', title: 'Service request updated', message: `“${r.type}” is now ${status.toLowerCase()}.` });
    toast(`Request marked ${status.toLowerCase()}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Service Requests" subtitle="Review and update requests from families." icon={<ClipboardList size={22} />} actions={<button className="btn-primary" onClick={() => { setErr({}); setForm({ family: '', elder: '', type: '', priority: 'Medium', status: 'Open', notes: '' }); }}><Plus size={18} /> New request</button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'all', label: 'All', count: data.serviceRequests.length }, ...(['Open', 'In Progress', 'Resolved'] as S[]).map((s) => ({ id: s, label: s, count: data.serviceRequests.filter((r) => r.status === s).length }))]} />
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search requests" className="!pl-9" aria-label="Search requests" />
      </div>
      <Card className="overflow-x-auto">
        {list.length === 0 ? <EmptyState title="No requests" /> : (
          <table className="w-full min-w-[720px] text-sm">
            <thead><tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-ink-500 dark:border-white/10"><th className="p-4">Request</th><th>Elder / family</th><th>Priority</th><th>Created</th><th>Status</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {list.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="p-4"><p className="font-semibold">{r.type}</p>{r.notes && <p className="muted text-xs">{r.notes}</p>}</td>
                  <td className="py-4">{r.elder}<br /><span className="muted text-xs">{r.family}</span></td>
                  <td className="py-4"><Badge tone={priorityTone(r.priority)}>{r.priority}</Badge></td>
                  <td className="muted py-4 text-xs">{timeAgo(r.created)}</td>
                  <td className="py-4">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${statusTone(r.status) === 'green' ? 'bg-sage-500' : statusTone(r.status) === 'amber' ? 'bg-amber-400' : 'bg-brand-500'}`} />
                      <Select value={r.status} onChange={(e) => updateStatus(r, e.target.value as S)} className="!w-36 !py-1.5 text-xs" aria-label="Update status">
                        <option>Open</option><option>In Progress</option><option>Resolved</option>
                      </Select>
                    </div>
                  </td>
                  <td className="py-4 pr-4"><button className="btn-ghost !p-2 text-red-600" aria-label="Delete request" onClick={() => setDel(r)}><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <DemoTag label="Sample operational data" />

      <Modal open={!!form} onClose={() => setForm(null)} title="New service request" footer={<><button className="btn-secondary" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" onClick={save}>Create</button></>}>
        {form && (
          <div className="space-y-4">
            <Field label="Elder" required error={err.elder}><Select value={form.elder} invalid={!!err.elder} onChange={(e) => setForm({ ...form, elder: e.target.value })}><option value="">Select…</option>{data.managedElders.map((m) => <option key={m.id}>{m.name}</option>)}</Select></Field>
            <Field label="Request" required error={err.type}><Input value={form.type} invalid={!!err.type} onChange={(e) => setForm({ ...form, type: e.target.value })} placeholder="e.g. Arrange physiotherapist" /></Field>
            <Field label="Priority"><Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}><option>High</option><option>Medium</option><option>Low</option></Select></Field>
            <Field label="Notes"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Delete request?" message={<>Delete “{del?.type}”?</>} onConfirm={() => { if (del) { remove('serviceRequests', del.id); toast('Request deleted'); } }} />
    </div>
  );
}

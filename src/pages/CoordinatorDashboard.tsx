import { Link } from 'react-router-dom';
import { Users, Contact, UserRoundCheck, CalendarDays, ClipboardList, Siren, ChevronRight, Activity } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Badge, Card, CardHeader, DemoTag, PageHeader, Select, Stat, Avatar } from '../components/ui';
import { MetricBars } from '../components/Charts';
import { AppointmentRow, NOTIF_META } from '../components/shared';
import { upcomingAppointments } from '../lib/selectors';
import { cx, timeAgo } from '../lib/utils';
import type { ServiceRequest } from '../types';

export const priorityTone = (p: string) => (p === 'High' ? 'red' : p === 'Medium' ? 'amber' : 'slate') as 'red' | 'amber' | 'slate';
export const statusTone = (s: string) =>
  (s === 'Stable' || s === 'Resolved' ? 'green' : s === 'Needs Attention' || s === 'Open' ? 'amber' : 'blue') as 'green' | 'amber' | 'blue';

export default function CoordinatorDashboard() {
  const { data, edit } = useData();
  const toast = useToast();
  const families = new Set(data.managedElders.map((e) => e.family)).size;
  const activeCg = data.caregivers.filter((c) => c.verification === 'Verified (demo)').length;
  const upcoming = upcomingAppointments(data, { includeVisits: true });
  const pending = data.serviceRequests.filter((r) => r.status !== 'Resolved');
  const incidents = data.emergencyLog.filter((e) => e.type === 'SOS Triggered');
  const chart = (['Open', 'In Progress', 'Resolved'] as ServiceRequest['status'][]).map((s) => ({ label: s, value: data.serviceRequests.filter((r) => r.status === s).length }));

  const activity = [
    ...data.emergencyLog.map((e) => ({ id: e.id, time: e.time, title: e.type, msg: `${e.detail} (${e.by})`, cat: 'Emergency' as const })),
    ...data.notifications.map((n) => ({ id: n.id, time: n.time, title: n.title, msg: n.message, cat: n.category })),
  ]
    .sort((a, b) => b.time.localeCompare(a.time))
    .slice(0, 7);

  return (
    <div className="space-y-5">
      <PageHeader title="Operations overview" subtitle="Good day, Deepa. Here’s what needs your attention across CareCircle families." actions={<DemoTag label="Sample operational data" />} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
        <Stat label="Registered families" value={families} icon={<Users size={18} />} />
        <Stat label="Elderly members" value={data.managedElders.length} icon={<Contact size={18} />} tone="teal" />
        <Stat label="Active caregivers" value={activeCg} icon={<UserRoundCheck size={18} />} tone="green" />
        <Stat label="Upcoming appts" value={upcoming.length} icon={<CalendarDays size={18} />} />
        <Stat label="Pending requests" value={pending.length} icon={<ClipboardList size={18} />} tone="amber" />
        <Stat label="Emergency incidents" value={incidents.length} icon={<Siren size={18} />} tone="red" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Elderly members" icon={<Contact size={18} />} action={<Link to="/elders" className="btn-ghost btn-sm">Manage <ChevronRight size={14} /></Link>} />
          <div className="overflow-x-auto p-5 pt-3">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-ink-500">
                  <th className="pb-2 font-semibold">Member</th>
                  <th className="pb-2 font-semibold">Plan</th>
                  <th className="pb-2 font-semibold">Status</th>
                  <th className="pb-2 font-semibold">Caregiver</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {data.managedElders.map((e) => (
                  <tr key={e.id}>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={e.name} size="sm" />
                        <div>
                          <p className="font-semibold">{e.name}</p>
                          <p className="muted text-xs">{e.age} · {e.city} · {e.family}</p>
                        </div>
                      </div>
                    </td>
                    <td><Badge tone="blue">{e.plan}</Badge></td>
                    <td><Badge tone={statusTone(e.status)}>{e.status}</Badge></td>
                    <td className="w-48">
                      <Select
                        value={e.caregiverId}
                        onChange={(ev) => {
                          edit('managedElders', e.id, { caregiverId: ev.target.value });
                          const cg = data.caregivers.find((c) => c.id === ev.target.value);
                          toast(cg ? `${cg.name} assigned to ${e.name}` : `Caregiver unassigned from ${e.name}`);
                        }}
                        className="!py-1.5 text-xs"
                        aria-label={`Caregiver for ${e.name}`}
                      >
                        <option value="">Unassigned</option>
                        {data.caregivers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader title="Service requests" subtitle="By status" icon={<ClipboardList size={18} />} action={<Link to="/requests" className="btn-ghost btn-sm">Review <ChevronRight size={14} /></Link>} />
          <div className="px-3 pt-2"><MetricBars data={chart} height={170} /></div>
          <ul className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
            {pending.slice(0, 3).map((r) => (
              <li key={r.id} className="flex items-center gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{r.type}</p>
                  <p className="muted text-xs">{r.elder} · {timeAgo(r.created)}</p>
                </div>
                <Badge tone={priorityTone(r.priority)}>{r.priority}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Upcoming appointments & visits" icon={<CalendarDays size={18} />} action={<Link to="/appointments" className="btn-ghost btn-sm">Calendar <ChevronRight size={14} /></Link>} />
          <div className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
            {upcoming.slice(0, 5).map((a) => <AppointmentRow key={a.id} a={a} compact />)}
          </div>
        </Card>
        <Card>
          <CardHeader title="Recent activity" icon={<Activity size={18} />} action={<Link to="/safety" className="btn-ghost btn-sm">Emergency log <ChevronRight size={14} /></Link>} />
          <ul className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
            {activity.map((a) => {
              const M = NOTIF_META[a.cat];
              return (
                <li key={a.id} className="flex items-start gap-3 py-2.5">
                  <span className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', M.cls)}><M.icon size={15} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{a.title}</p>
                    <p className="muted truncate text-xs">{a.msg}</p>
                  </div>
                  <span className="muted shrink-0 text-xs">{timeAgo(a.time)}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}

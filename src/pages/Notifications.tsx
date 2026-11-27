import { useState } from 'react';
import { Bell, CheckCheck, Trash2, Mail, MailOpen, Search } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Card, ConfirmDialog, EmptyState, Input, Notice, PageHeader, Select, Tabs } from '../components/ui';
import { NOTIF_META } from '../components/shared';
import { cx, timeAgo } from '../lib/utils';
import type { NotificationCategory } from '../types';

const CATS: NotificationCategory[] = ['Medication', 'Appointment', 'Caregiver', 'Family', 'Emergency', 'Wellbeing'];

export default function Notifications() {
  const { data, edit, remove, update } = useData();
  const toast = useToast();
  const [cat, setCat] = useState<'all' | NotificationCategory>('all');
  const [read, setRead] = useState<'all' | 'unread' | 'read'>('all');
  const [q, setQ] = useState('');
  const [clear, setClear] = useState(false);

  const list = [...data.notifications]
    .sort((a, b) => b.time.localeCompare(a.time))
    .filter((n) => cat === 'all' || n.category === cat)
    .filter((n) => read === 'all' || (read === 'unread' ? !n.read : n.read))
    .filter((n) => `${n.title} ${n.message}`.toLowerCase().includes(q.toLowerCase()));
  const unread = data.notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        subtitle={`${unread} unread · ${data.notifications.length} total`}
        icon={<Bell size={22} />}
        actions={
          <>
            <button className="btn-secondary" disabled={!unread} onClick={() => { update((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) })); toast('All notifications marked as read'); }}><CheckCheck size={18} /> Mark all read</button>
            <button className="btn-ghost text-red-600" disabled={!data.notifications.some((n) => n.read)} onClick={() => setClear(true)}><Trash2 size={18} /> Clear read</button>
          </>
        }
      />

      <Tabs value={cat} onChange={setCat} tabs={[{ id: 'all', label: 'All', count: data.notifications.length }, ...CATS.map((c) => ({ id: c, label: c, count: data.notifications.filter((n) => n.category === c).length }))]} />

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notifications" className="!pl-9" aria-label="Search notifications" />
        </div>
        <Select value={read} onChange={(e) => setRead(e.target.value as typeof read)} className="sm:!w-44" aria-label="Read status">
          <option value="all">All</option><option value="unread">Unread</option><option value="read">Read</option>
        </Select>
      </div>

      <Card>
        {list.length === 0 ? (
          <EmptyState icon={<Bell size={26} />} title="You’re all caught up" message="No notifications match these filters." />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/5">
            {list.map((n) => {
              const M = NOTIF_META[n.category];
              return (
                <li key={n.id} className={cx('flex items-start gap-3 px-5 py-4', !n.read && 'bg-brand-50/40 dark:bg-brand-900/10')}>
                  <span className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', M.cls)}><M.icon size={18} /></span>
                  <button className="min-w-0 flex-1 text-left" onClick={() => !n.read && edit('notifications', n.id, { read: true })}>
                    <p className={cx('flex items-center gap-2 text-sm', n.read ? 'font-medium' : 'font-bold')}>
                      {n.title} {!n.read && <span className="h-2 w-2 rounded-full bg-brand-500" aria-label="Unread" />}
                    </p>
                    <p className="muted text-sm">{n.message}</p>
                    <p className="muted mt-0.5 text-xs">{n.category} · {timeAgo(n.time)}</p>
                  </button>
                  <div className="flex shrink-0 gap-1">
                    <button className="btn-ghost !p-2" aria-label={n.read ? 'Mark as unread' : 'Mark as read'} title={n.read ? 'Mark as unread' : 'Mark as read'} onClick={() => edit('notifications', n.id, { read: !n.read })}>{n.read ? <Mail size={16} /> : <MailOpen size={16} />}</button>
                    <button className="btn-ghost !p-2 text-red-600" aria-label="Delete notification" onClick={() => { remove('notifications', n.id); toast('Notification deleted'); }}><Trash2 size={16} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <Notice>Notifications are generated inside CareCircle while it is in use. SMS, WhatsApp and push notifications to a closed app would need a messaging/notification service connected to a backend.</Notice>
      <ConfirmDialog open={clear} onClose={() => setClear(false)} title="Clear read notifications?" confirmLabel="Clear" message="All read notifications will be deleted from history." onConfirm={() => { update((d) => ({ ...d, notifications: d.notifications.filter((n) => !n.read) })); toast('Read notifications cleared'); }} />
    </div>
  );
}

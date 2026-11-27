import { CheckCircle2, Clock, XCircle, Stethoscope, FlaskConical, Activity, UserRoundCheck, RotateCcw, Bell, Pill, CalendarDays, Users, Siren, HeartPulse, AlertCircle } from 'lucide-react';
import type { Appointment, AppointmentType, DoseStatus, NotificationCategory, AppointmentStatus } from '../types';
import { Badge } from './ui';
import { cx, fmtDay, fmtTime } from '../lib/utils';

export function DoseBadge({ status, overdue }: { status: DoseStatus; overdue?: boolean }) {
  if (status === 'Taken') return <Badge tone="green" icon={<CheckCircle2 size={12} />}>Taken</Badge>;
  if (status === 'Missed') return <Badge tone="red" icon={<XCircle size={12} />}>Missed</Badge>;
  if (overdue) return <Badge tone="amber" icon={<AlertCircle size={12} />}>Overdue</Badge>;
  return <Badge tone="slate" icon={<Clock size={12} />}>Pending</Badge>;
}

export const APPT_META: Record<AppointmentType, { icon: typeof Stethoscope; cls: string; dot: string }> = {
  Doctor: { icon: Stethoscope, cls: 'bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300', dot: 'bg-brand-500' },
  Diagnostic: { icon: FlaskConical, cls: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300', dot: 'bg-violet-500' },
  Physiotherapy: { icon: Activity, cls: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300', dot: 'bg-amber-500' },
  'Caregiver Visit': { icon: UserRoundCheck, cls: 'bg-teal-50 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300', dot: 'bg-teal-500' },
  'Follow-up': { icon: RotateCcw, cls: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300', dot: 'bg-sky-500' },
};

export function ApptStatusBadge({ status }: { status: AppointmentStatus }) {
  const tone = status === 'Completed' ? 'green' : status === 'Cancelled' ? 'slate' : status === 'Missed' ? 'red' : 'blue';
  return <Badge tone={tone}>{status}</Badge>;
}

export function AppointmentRow({ a, right, compact }: { a: Appointment; right?: React.ReactNode; compact?: boolean }) {
  const m = APPT_META[a.type];
  return (
    <div className="flex items-center gap-3 py-3">
      <span className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', m.cls)}>
        <m.icon size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{a.title}</p>
        <p className="muted truncate text-xs">
          {fmtDay(a.date)} · {fmtTime(a.time)} · {a.withWhom}
        </p>
        {!compact && a.location && <p className="muted truncate text-xs">{a.location}</p>}
      </div>
      {right ?? <ApptStatusBadge status={a.status} />}
    </div>
  );
}

export const NOTIF_META: Record<NotificationCategory, { icon: typeof Bell; cls: string }> = {
  Medication: { icon: Pill, cls: 'bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300' },
  Appointment: { icon: CalendarDays, cls: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300' },
  Caregiver: { icon: UserRoundCheck, cls: 'bg-teal-50 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300' },
  Family: { icon: Users, cls: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300' },
  Emergency: { icon: Siren, cls: 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300' },
  Wellbeing: { icon: HeartPulse, cls: 'bg-sage-50 text-sage-600 dark:bg-sage-600/20 dark:text-sage-400' },
};

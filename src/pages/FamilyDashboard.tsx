import { Link } from 'react-router-dom';
import {
  Pill, CalendarDays, UserRoundCheck, HeartPulse, PhoneCall, Bell, ShieldCheck, MapPin, CheckCircle2, AlertTriangle,
  ChevronRight, Phone, Star, Siren, Bot, Clock, Sparkles,
} from 'lucide-react';
import { useData } from '../store/DataContext';
import { Avatar, Badge, Card, CardHeader, DemoTag, EmptyState, Stat } from '../components/ui';
import { AppointmentRow, DoseBadge, NOTIF_META } from '../components/shared';
import { WellbeingTrend } from '../components/Charts';
import { SOSButton } from '../components/SOS';
import { adherenceForDays, careStatus, dosesForDate, sortedWellbeing, todayCheckin, upcomingAppointments, wellbeingScore, wellbeingAlerts } from '../lib/selectors';
import { cx, fmtDate, fmtDay, fmtTime, greeting, telHref, timeAgo, today } from '../lib/utils';

export default function FamilyDashboard() {
  const { data } = useData();
  const { elder } = data;
  const status = careStatus(data);
  const doses = dosesForDate(data, today());
  const takenToday = doses.filter((d) => d.status === 'Taken').length;
  const week = adherenceForDays(data, 7);
  const upcoming = upcomingAppointments(data, { limit: 3 });
  const visits = data.appointments
    .filter((a) => a.type === 'Caregiver Visit' && a.date >= today())
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const todaysVisits = data.appointments.filter((a) => a.type === 'Caregiver Visit' && a.date === today());
  const checkin = todayCheckin(data);
  const wb = sortedWellbeing(data).slice(-7);
  const wbData = wb.map((w) => ({ label: fmtDate(w.date, { weekday: 'short' }), score: wellbeingScore(w) }));
  const avgWb = wb.length ? Math.round(wb.reduce((s, w) => s + wellbeingScore(w), 0) / wb.length) : 0;
  const primary = data.emergencyContacts.find((c) => c.isPrimary);
  const lastEmergency = data.emergencyLog[0];
  const alerts = wellbeingAlerts(data);
  const statusTone = { green: 'from-sage-500 to-teal-500', amber: 'from-amber-400 to-amber-500', red: 'from-red-500 to-red-600' }[status.tone];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-[1.7rem]">{greeting()}! Here’s how your loved one is doing today.</h1>
          <p className="muted text-sm">{fmtDate(today(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <DemoTag />
      </div>

      {/* Hero: elder + status + SOS */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <Avatar name={elder.name} size="xl" />
              <div>
                <h2 className="text-xl font-extrabold">{elder.name}</h2>
                <p className="muted flex items-center gap-1 text-sm"><MapPin size={14} /> {elder.age} yrs · {elder.location}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone="blue">Plan: {data.plan[0].toUpperCase() + data.plan.slice(1)}</Badge>
                  <Badge tone={checkin ? 'green' : 'amber'}>{checkin ? 'Checked in today' : 'Check-in pending'}</Badge>
                </div>
              </div>
            </div>
            <div className={cx('flex-1 rounded-2xl bg-gradient-to-br p-4 text-white', statusTone)}>
              <p className="text-xs font-semibold uppercase tracking-wide opacity-90">Current care status</p>
              <p className="flex items-center gap-2 text-2xl font-extrabold">
                {status.tone === 'green' ? <CheckCircle2 size={24} /> : <AlertTriangle size={24} />} {status.label}
              </p>
              <ul className="mt-1 space-y-0.5 text-sm opacity-95">
                {status.reasons.slice(0, 3).map((r) => <li key={r}>• {r}</li>)}
              </ul>
            </div>
          </div>
          <div className="grid grid-cols-2 border-t border-slate-100 dark:border-white/10 sm:grid-cols-4">
            {[
              { label: 'Medicines today', value: `${takenToday}/${doses.length}`, icon: Pill },
              { label: 'Caregiver visits', value: `${todaysVisits.filter((v) => v.status === 'Completed').length}/${todaysVisits.length}`, icon: UserRoundCheck },
              { label: 'Next appointment', value: upcoming[0] ? fmtDay(upcoming[0].date) : '—', icon: CalendarDays },
              { label: 'Wellbeing (7d)', value: `${avgWb}/100`, icon: HeartPulse },
            ].map((s, i) => (
              <div key={s.label} className={cx('flex items-center gap-2.5 p-4', i > 0 && 'sm:border-l', i % 2 === 1 && 'border-l', i > 1 && 'border-t sm:border-t-0', 'border-slate-100 dark:border-white/10')}>
                <s.icon size={18} className="shrink-0 text-teal-600" />
                <div className="min-w-0">
                  <p className="muted truncate text-xs">{s.label}</p>
                  <p className="font-bold">{s.value}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* SOS / Emergency status */}
        <Card className="flex flex-col border-red-100 p-5 dark:border-red-500/20">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="section-title flex items-center gap-2"><Siren size={18} className="text-red-600" /> Emergency & SOS</h3>
            <Badge tone={data.emergencyContacts.length >= 2 ? 'green' : 'amber'}>{data.emergencyContacts.length} contacts</Badge>
          </div>
          {primary ? (
            <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-white/5">
              <Avatar name={primary.name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 text-sm font-semibold">{primary.name} <Star size={12} className="fill-amber-400 text-amber-400" /></p>
                <p className="muted truncate text-xs">Primary · {primary.phone}</p>
              </div>
              <a href={telHref(primary.phone)} className="btn-secondary btn-sm" aria-label={`Call ${primary.name}`}><Phone size={14} /></a>
            </div>
          ) : (
            <p className="mb-3 text-sm text-amber-700">No primary contact set.</p>
          )}
          <p className="muted mb-3 text-xs">
            <Clock size={12} className="mr-1 inline" />
            Last emergency activity: {lastEmergency ? `${lastEmergency.type} · ${timeAgo(lastEmergency.time)}` : 'None recorded'}
          </p>
          <div className="mt-auto space-y-2">
            <SOSButton variant="panel" />
            <Link to="/safety" className="btn-secondary w-full">Open Safety Centre</Link>
          </div>
        </Card>
      </div>

      {alerts.length > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100 sm:flex-row sm:items-center">
          <AlertTriangle size={20} className="shrink-0" />
          <div className="flex-1 text-sm">
            <p className="font-semibold">Wellbeing pattern worth a check-in</p>
            <p>{alerts.join(' ')} Consider calling {elder.name.split(' ')[0]} or contacting your care coordinator. This is not a medical assessment.</p>
          </div>
          <a href={telHref(elder.phone)} className="btn-secondary btn-sm shrink-0"><Phone size={14} /> Call {elder.name.split(' ')[0]}</a>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Today's care summary + meds */}
        <Card className="lg:col-span-2">
          <CardHeader title="Today’s care summary" icon={<Sparkles size={18} />} action={<Link to="/medications" className="btn-ghost btn-sm">Medicines <ChevronRight size={14} /></Link>} />
          <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-500">Medicine schedule</p>
              {doses.length === 0 ? (
                <p className="muted text-sm">No medicines scheduled today.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-white/5">
                  {doses.map((d) => (
                    <li key={d.key} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{d.med.name} <span className="muted font-normal">{d.med.dosage}</span></p>
                        <p className="muted text-xs">{fmtTime(d.time)} · {d.med.instructions}</p>
                      </div>
                      <DoseBadge status={d.status} overdue={d.overdue} />
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 rounded-xl bg-brand-50 p-3 dark:bg-brand-900/30">
                <div className="mb-1 flex justify-between text-xs font-semibold"><span>7-day adherence</span><span>{week.pct}%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-white dark:bg-white/10">
                  <div className="h-full rounded-full bg-brand-500" style={{ width: `${week.pct}%` }} />
                </div>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-500">Activity today</p>
              <ul className="space-y-3">
                {todaysVisits.map((v) => (
                  <li key={v.id} className="flex gap-3">
                    <span className={cx('mt-1 h-2.5 w-2.5 shrink-0 rounded-full', v.status === 'Completed' ? 'bg-sage-500' : 'bg-slate-300')} />
                    <div className="text-sm">
                      <p className="font-semibold">{v.title} · {fmtTime(v.time)}</p>
                      <p className="muted text-xs">{v.withWhom} – {v.status}</p>
                      {v.notes && <p className="mt-0.5 text-xs text-ink-700 dark:text-slate-300">“{v.notes}”</p>}
                    </div>
                  </li>
                ))}
                <li className="flex gap-3">
                  <span className={cx('mt-1 h-2.5 w-2.5 shrink-0 rounded-full', checkin ? 'bg-sage-500' : 'bg-amber-400')} />
                  <div className="text-sm">
                    <p className="font-semibold">Wellbeing check-in</p>
                    <p className="muted text-xs">{checkin ? `Feeling ${checkin.feeling.toLowerCase()} · sleep ${checkin.sleep.toLowerCase()}` : 'Not completed yet today'}</p>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </Card>

        {/* Upcoming appointments */}
        <Card>
          <CardHeader title="Upcoming appointments" icon={<CalendarDays size={18} />} action={<Link to="/appointments" className="btn-ghost btn-sm">All <ChevronRight size={14} /></Link>} />
          <div className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
            {upcoming.length ? upcoming.map((a) => <AppointmentRow key={a.id} a={a} compact right={<span />} />) : <EmptyState title="No upcoming appointments" action={<Link to="/appointments" className="btn-primary btn-sm">Schedule one</Link>} />}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Weekly wellbeing summary" subtitle="Score from daily check-ins (mood, sleep, appetite, mobility)" icon={<HeartPulse size={18} />} action={<Link to="/wellbeing" className="btn-ghost btn-sm">Details <ChevronRight size={14} /></Link>} />
          <div className="px-3 pb-4 pt-2">
            {wbData.length ? <WellbeingTrend data={wbData} /> : <EmptyState title="No check-ins yet" />}
          </div>
        </Card>

        <Card>
          <CardHeader title="Caregiver visits" icon={<UserRoundCheck size={18} />} action={<Link to="/caregivers" className="btn-ghost btn-sm">Manage <ChevronRight size={14} /></Link>} />
          <div className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
            {visits.slice(0, 4).map((v) => (
              <div key={v.id} className="flex items-center gap-3 py-3">
                <Avatar name={v.withWhom} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{v.withWhom}</p>
                  <p className="muted text-xs">{fmtDay(v.date)} · {fmtTime(v.time)}</p>
                </div>
                <Badge tone={v.status === 'Completed' ? 'green' : 'blue'}>{v.status}</Badge>
              </div>
            ))}
            {!visits.length && <EmptyState title="No visits scheduled" />}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Recent notifications" icon={<Bell size={18} />} action={<Link to="/notifications" className="btn-ghost btn-sm">All <ChevronRight size={14} /></Link>} />
          <ul className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
            {data.notifications.slice(0, 4).map((n) => {
              const M = NOTIF_META[n.category];
              return (
                <li key={n.id} className="flex items-start gap-3 py-3">
                  <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', M.cls)}><M.icon size={17} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm font-semibold">{n.title} {!n.read && <span className="h-2 w-2 rounded-full bg-brand-500" />}</p>
                    <p className="muted truncate text-xs">{n.message}</p>
                  </div>
                  <span className="muted shrink-0 text-xs">{timeAgo(n.time)}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Emergency contacts" icon={<PhoneCall size={18} />} action={<Link to="/contacts" className="btn-ghost btn-sm">Edit <ChevronRight size={14} /></Link>} />
            <ul className="space-y-2 p-5 pt-3">
              {data.emergencyContacts.slice(0, 3).map((c) => (
                <li key={c.id} className="flex items-center gap-2.5">
                  <span className="h-2 w-2 rounded-full bg-sage-500" title="Number on file" />
                  <span className="min-w-0 flex-1 truncate text-sm"><strong>{c.name}</strong> <span className="muted">· {c.relationship}</span></span>
                  <a href={telHref(c.phone)} className="text-brand-600 hover:underline" aria-label={`Call ${c.name}`}><Phone size={16} /></a>
                </li>
              ))}
            </ul>
          </Card>
          <Link to="/assistant" className="card flex items-center gap-3 bg-gradient-to-br from-brand-600 to-teal-600 p-5 text-white transition hover:shadow-lift">
            <Bot size={28} />
            <div className="flex-1">
              <p className="font-bold">Ask CareCircle Assistant</p>
              <p className="text-xs opacity-90">“Summarise this week’s care”</p>
            </div>
            <ChevronRight />
          </Link>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Safety checklist" value={`${data.checklist.filter((c) => c.done).length}/${data.checklist.length}`} icon={<ShieldCheck size={18} />} tone="green" />
            <Stat label="Unread alerts" value={data.notifications.filter((n) => !n.read).length} icon={<Bell size={18} />} tone="amber" />
          </div>
        </div>
      </div>
    </div>
  );
}

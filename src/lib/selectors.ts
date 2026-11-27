import type { AppData, DoseStatus, Medication, Appointment, WellbeingEntry } from '../types';
import { addDays, fmtDate, fmtDay, fmtTime, levelScore, nowHHMM, today } from './utils';

export interface Dose {
  key: string;
  med: Medication;
  time: string;
  date: string;
  status: DoseStatus;
  overdue: boolean;
}

export const isMedActive = (m: Medication, date: string) => m.startDate <= date && (!m.endDate || m.endDate >= date);

export function dosesForDate(data: AppData, date: string): Dose[] {
  const now = nowHHMM();
  const isToday = date === today();
  const out: Dose[] = [];
  for (const med of data.medications) {
    if (!isMedActive(med, date) || med.frequency === 'As needed') continue;
    for (const time of med.times) {
      const key = `${date}|${med.id}|${time}`;
      const status = data.medLog[key] ?? 'Pending';
      out.push({ key, med, time, date, status, overdue: status === 'Pending' && (date < today() || (isToday && time < now)) });
    }
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}

export function adherenceForDays(data: AppData, days: number, endOffset = 0) {
  const rows = [];
  let taken = 0;
  let total = 0;
  for (let i = days - 1 + endOffset; i >= endOffset; i--) {
    const date = addDays(today(), -i);
    const doses = dosesForDate(data, date);
    const t = doses.filter((d) => d.status === 'Taken').length;
    const m = doses.filter((d) => d.status === 'Missed').length;
    const counted = date === today() ? t + m : doses.length; // today only counts resolved doses
    taken += t;
    total += counted;
    rows.push({
      date,
      label: fmtDate(date, { weekday: 'short' }),
      taken: t,
      missed: m,
      pending: doses.length - t - m,
      pct: counted ? Math.round((t / counted) * 100) : null,
    });
  }
  return { rows, pct: total ? Math.round((taken / total) * 100) : 100, taken, total };
}

export function upcomingAppointments(data: AppData, opts: { includeVisits?: boolean; limit?: number } = {}) {
  const t = today();
  const now = nowHHMM();
  return data.appointments
    .filter((a) => a.status === 'Scheduled' && (a.date > t || (a.date === t && a.time >= now) || a.date === t))
    .filter((a) => opts.includeVisits || a.type !== 'Caregiver Visit')
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, opts.limit ?? 50);
}

export function missedAppointments(data: AppData): Appointment[] {
  return data.appointments.filter((a) => a.status === 'Missed' || (a.status === 'Scheduled' && a.date < today()));
}

export const wellbeingScore = (w: WellbeingEntry) =>
  Math.round(((levelScore(w.feeling) + levelScore(w.mood) + levelScore(w.sleep) + levelScore(w.appetite) + levelScore(w.mobility)) / 15) * 100);

export function sortedWellbeing(data: AppData) {
  return [...data.wellbeing].sort((a, b) => a.date.localeCompare(b.date));
}

/** Simple, non-diagnostic pattern detection to suggest reaching out. */
export function wellbeingAlerts(data: AppData): string[] {
  const list = sortedWellbeing(data).slice(-3);
  const alerts: string[] = [];
  const last = list[list.length - 1];
  if (last && last.feeling === 'Not Well') alerts.push(`${data.elder.name.split(' ')[0]} reported not feeling well on ${fmtDay(last.date)}.`);
  const fields: (keyof WellbeingEntry)[] = ['sleep', 'appetite', 'mobility', 'mood'];
  for (const f of fields) {
    const lowRun = list.length >= 2 && list.slice(-2).every((w) => w[f] === 'Not Well');
    if (lowRun) alerts.push(`${String(f)[0].toUpperCase() + String(f).slice(1)} has been marked “Not Well” two days in a row.`);
  }
  const lastDate = list[list.length - 1]?.date;
  if (!lastDate || lastDate < addDays(today(), -2)) alerts.push('No wellbeing check-in has been recorded for more than 2 days.');
  return alerts;
}

export function todayCheckin(data: AppData) {
  return data.wellbeing.find((w) => w.date === today());
}

export function careStatus(data: AppData): { label: string; tone: 'green' | 'amber' | 'red'; reasons: string[] } {
  const reasons: string[] = [];
  const doses = dosesForDate(data, today());
  const overdue = doses.filter((d) => d.overdue).length;
  const missed = doses.filter((d) => d.status === 'Missed').length;
  if (missed) reasons.push(`${missed} dose(s) missed today`);
  if (overdue) reasons.push(`${overdue} dose(s) overdue`);
  const alerts = wellbeingAlerts(data);
  reasons.push(...alerts);
  const recentSOS = data.emergencyLog.find((e) => e.type === 'SOS Triggered' && Date.now() - new Date(e.time).getTime() < 24 * 3600_000);
  if (recentSOS) return { label: 'SOS in last 24 h', tone: 'red', reasons: ['SOS screen was opened in the last 24 hours', ...reasons] };
  if (missed || alerts.length) return { label: 'Needs attention', tone: 'amber', reasons };
  if (overdue) return { label: 'Medicine due', tone: 'amber', reasons: [...reasons, 'No other concerns reported'] };
  return { label: 'All good', tone: 'green', reasons: ['Medicines on track', 'No concerns reported'] };
}

export function weeklySummary(data: AppData) {
  const adh = adherenceForDays(data, 7);
  const wb = sortedWellbeing(data).filter((w) => w.date >= addDays(today(), -6));
  const avgScore = wb.length ? Math.round(wb.reduce((s, w) => s + wellbeingScore(w), 0) / wb.length) : null;
  const visits = data.appointments.filter((a) => a.type === 'Caregiver Visit' && a.date >= addDays(today(), -6) && a.date <= today());
  const completedVisits = visits.filter((v) => v.status === 'Completed');
  const upcoming = upcomingAppointments(data, { limit: 5 });
  const missedAppts = missedAppointments(data);
  const notWellDays = wb.filter((w) => w.feeling === 'Not Well').length;
  const missedDoses = adh.rows.reduce((s, r) => s + r.missed, 0);
  return { adh, wb, avgScore, visits, completedVisits, upcoming, missedAppts, notWellDays, missedDoses };
}

export function weeklyReportText(data: AppData) {
  const s = weeklySummary(data);
  const lines = [
    `CARECIRCLE WEEKLY CARE REPORT (DEMO DATA)`,
    `For: ${data.elder.name}, ${data.elder.age}, ${data.elder.location}`,
    `Period: ${fmtDate(addDays(today(), -6))} – ${fmtDate(today())}`,
    `Generated: ${new Date().toLocaleString('en-IN')}`,
    '',
    `MEDICATION ADHERENCE: ${s.adh.pct}% (${s.adh.taken}/${s.adh.total} doses taken, ${s.missedDoses} missed)`,
    ...s.adh.rows.map((r) => `  ${fmtDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' })}: ${r.taken} taken, ${r.missed} missed, ${r.pending} pending`),
    '',
    `WELLBEING: ${s.wb.length} check-ins, average score ${s.avgScore ?? '–'}/100, ${s.notWellDays} day(s) "Not feeling well"`,
    ...s.wb.map((w) => `  ${fmtDate(w.date, { day: 'numeric', month: 'short' })}: feeling ${w.feeling}, sleep ${w.sleep}, appetite ${w.appetite}, mobility ${w.mobility}${w.notes ? ` – ${w.notes}` : ''}`),
    '',
    `CAREGIVER VISITS: ${s.completedVisits.length} completed of ${s.visits.length} scheduled`,
    ...s.visits.map((v) => `  ${fmtDate(v.date, { day: 'numeric', month: 'short' })} ${fmtTime(v.time)} – ${v.withWhom} – ${v.status}${v.notes ? `: ${v.notes}` : ''}`),
    '',
    `UPCOMING APPOINTMENTS:`,
    ...(s.upcoming.length ? s.upcoming.map((a) => `  ${fmtDay(a.date)} ${fmtTime(a.time)} – ${a.title} (${a.withWhom})`) : ['  None scheduled']),
    '',
    `NEEDS FOLLOW-UP:`,
    ...(s.missedAppts.length ? s.missedAppts.map((a) => `  Missed: ${a.title} on ${fmtDate(a.date)}`) : ['  Nothing outstanding']),
    '',
    'This report summarises records entered in CareCircle. It is not a medical assessment.',
  ];
  return lines.join('\n');
}

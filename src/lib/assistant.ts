/**
 * CareCircle Assistant – rule-based engine.
 * Works offline with no API key. To plug in an LLM later, replace `answer()`
 * with an API call and pass `buildContext(data)` as grounding.
 */
import type { AppData } from '../types';
import { adherenceForDays, dosesForDate, missedAppointments, upcomingAppointments, weeklySummary, wellbeingAlerts, sortedWellbeing, wellbeingScore } from './selectors';
import { addDays, fmtDate, fmtDay, fmtTime, today } from './utils';

const MEDICAL = /\b(diagnos|symptom|fever|pain|dose|dosage|overdose|should (he|she|i|appa) take|increase|decrease|stop taking|side effect|prescri|chest|bleed|infection|treatment|cure|which medicine|blood pressure (is|of)|sugar (is|level of))\b/i;

export const SUGGESTED = [
  'What is today’s care schedule?',
  'Summarise medication adherence',
  'How has wellbeing been this week?',
  'Any missed appointments?',
  'Generate a weekly care summary',
  'Suggest care-management actions',
];

export function answer(raw: string, data: AppData): string {
  const q = raw.toLowerCase();
  const name = data.elder.name.split(' ')[0];

  if (MEDICAL.test(q)) {
    const doc = data.doctors.find((d) => d.isFamilyDoctor);
    return `I can’t give medical advice, diagnose conditions or suggest changes to medicines. For health questions please contact **${doc?.name ?? 'the family doctor'}**${doc ? ` (${doc.phone})` : ''}. If it feels urgent, use the **SOS** button or call **112 / 108**.\n\nI can help with schedules, adherence summaries, wellbeing trends and care coordination.`;
  }

  if (/(hello|hi\b|hey|namaste|vanakkam)/.test(q) && q.length < 20) {
    return `Hello! I’m the CareCircle Assistant. I can summarise ${name}’s schedule, medicines, wellbeing and appointments. Try one of the suggestions below.`;
  }

  if (/(weekly|week).*(summary|report)|summar(y|ise|ize) (the )?week|care summary/.test(q)) {
    const s = weeklySummary(data);
    return [
      `**Weekly care summary for ${data.elder.name}** (${fmtDate(addDays(today(), -6), { day: 'numeric', month: 'short' })} – ${fmtDate(today(), { day: 'numeric', month: 'short' })})`,
      `• **Medicines:** ${s.adh.pct}% adherence – ${s.adh.taken} of ${s.adh.total} doses taken, ${s.missedDoses} missed.`,
      `• **Wellbeing:** ${s.wb.length} check-ins, average score ${s.avgScore ?? '–'}/100${s.notWellDays ? `, ${s.notWellDays} day(s) not feeling well` : ', no “not feeling well” days'}.`,
      `• **Caregiver visits:** ${s.completedVisits.length} completed of ${s.visits.length} scheduled.`,
      `• **Coming up:** ${s.upcoming.slice(0, 2).map((a) => `${a.title} (${fmtDay(a.date)})`).join('; ') || 'nothing scheduled'}.`,
      s.missedAppts.length ? `• **Needs follow-up:** ${s.missedAppts.map((a) => a.title).join(', ')} was missed.` : '• **Follow-ups:** nothing outstanding.',
      `\nYou can download the full report from **Care Report**.`,
    ].join('\n');
  }

  if (/(schedule|today|plan|agenda|tomorrow)/.test(q)) {
    const day = q.includes('tomorrow') ? addDays(today(), 1) : today();
    const doses = dosesForDate(data, day);
    const appts = data.appointments.filter((a) => a.date === day && a.status !== 'Cancelled').sort((a, b) => a.time.localeCompare(b.time));
    const items = [
      ...doses.map((d) => ({ t: d.time, s: `${fmtTime(d.time)} – ${d.med.name} ${d.med.dosage} (${d.med.instructions.toLowerCase()})${day === today() ? ` · ${d.overdue ? 'overdue' : d.status.toLowerCase()}` : ''}` })),
      ...appts.map((a) => ({ t: a.time, s: `${fmtTime(a.time)} – ${a.title} with ${a.withWhom}${a.status !== 'Scheduled' ? ` · ${a.status.toLowerCase()}` : ''}` })),
    ].sort((a, b) => a.t.localeCompare(b.t));
    return `**${fmtDay(day)}’s care schedule for ${name}:**\n${items.length ? items.map((i) => `• ${i.s}`).join('\n') : '• Nothing scheduled.'}`;
  }

  if (/(medic|medicine|adherence|pill|tablet|dose)/.test(q)) {
    const w = adherenceForDays(data, 7);
    const misses = w.rows.filter((r) => r.missed).map((r) => `${fmtDay(r.date)} (${r.missed})`);
    const todayDoses = dosesForDate(data, today());
    return [
      `**Medication adherence – last 7 days: ${w.pct}%** (${w.taken}/${w.total} doses).`,
      misses.length ? `• Missed doses on: ${misses.join(', ')}.` : '• No missed doses this week. 👏',
      `• Today: ${todayDoses.filter((d) => d.status === 'Taken').length} of ${todayDoses.length} taken${todayDoses.some((d) => d.overdue) ? `; overdue: ${todayDoses.filter((d) => d.overdue).map((d) => d.med.name).join(', ')}` : ''}.`,
      `• Active medicines: ${data.medications.map((m) => `${m.name} ${m.dosage}`).join(', ')}.`,
    ].join('\n');
  }

  if (/(wellbeing|well-being|mood|sleep|feeling|appetite|mobility|how is|how has)/.test(q)) {
    const wb = sortedWellbeing(data).slice(-7);
    const avg = wb.length ? Math.round(wb.reduce((s, w) => s + wellbeingScore(w), 0) / wb.length) : null;
    const alerts = wellbeingAlerts(data);
    const notes = wb.filter((w) => w.notes).slice(-3).map((w) => `${fmtDay(w.date)}: “${w.notes}”`);
    return [
      `**Wellbeing over the last ${wb.length} check-ins:** average ${avg ?? '–'}/100.`,
      `• Sleep marked good on ${wb.filter((w) => w.sleep === 'Good').length}/${wb.length} days; appetite good on ${wb.filter((w) => w.appetite === 'Good').length}/${wb.length}.`,
      notes.length ? `• Recent notes – ${notes.join(' · ')}` : '',
      alerts.length ? `• ⚠️ ${alerts.join(' ')} A friendly call might help.` : '• No unusual patterns flagged.',
      '\n_Self-reported check-ins, not a medical assessment._',
    ].filter(Boolean).join('\n');
  }

  if (/(missed|miss).*(appoint|visit|check)|appointment.*missed|overdue appointment/.test(q)) {
    const m = missedAppointments(data);
    return m.length
      ? `**Missed appointments:**\n${m.map((a) => `• ${a.title} – ${fmtDate(a.date)} with ${a.withWhom}${a.notes ? ` (${a.notes})` : ''}`).join('\n')}\n\nSuggestion: reschedule from **Appointments**, or raise a request with your care coordinator.`
      : 'No missed appointments. Everything is on track.';
  }

  if (/(appoint|doctor visit|next visit|upcoming)/.test(q)) {
    const u = upcomingAppointments(data, { limit: 5 });
    return `**Upcoming appointments:**\n${u.map((a) => `• ${fmtDay(a.date)}, ${fmtTime(a.time)} – ${a.title} (${a.withWhom})${a.notes ? `. Note: ${a.notes}` : ''}`).join('\n') || '• None scheduled.'}`;
  }

  if (/(caregiver|lakshmi|suresh|visit)/.test(q)) {
    const assigned = data.caregivers.filter((c) => c.assignedTo === data.elder.name);
    const last = data.appointments.filter((a) => a.type === 'Caregiver Visit' && a.status === 'Completed').sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0];
    const next = upcomingAppointments(data, { includeVisits: true }).find((a) => a.type === 'Caregiver Visit');
    return [
      `**Assigned caregivers:** ${assigned.map((c) => `${c.name} (${c.availability})`).join('; ') || 'none'}.`,
      last ? `• Last completed visit: ${last.withWhom}, ${fmtDay(last.date)} – “${last.notes}”` : '',
      next ? `• Next visit: ${next.withWhom}, ${fmtDay(next.date)} at ${fmtTime(next.time)}.` : '• No upcoming visits scheduled.',
    ].filter(Boolean).join('\n');
  }

  if (/(suggest|action|what should (we|i) do|recommend|to.?do|improve)/.test(q)) {
    const tips: string[] = [];
    const w = adherenceForDays(data, 7);
    if (w.pct < 95) tips.push('Ask the evening caregiver to confirm medicines during the visit, since some evening doses were missed.');
    const m = missedAppointments(data);
    if (m.length) tips.push(`Reschedule the missed **${m[0].title}**.`);
    const checklistTodo = data.checklist.filter((c) => !c.done);
    if (checklistTodo.length) tips.push(`Finish the home safety checklist: ${checklistTodo.slice(0, 2).map((c) => c.label.toLowerCase()).join('; ')}.`);
    const soon = upcomingAppointments(data, { limit: 1 })[0];
    if (soon) tips.push(`Prepare for **${soon.title}** on ${fmtDay(soon.date)}${soon.notes ? ` – ${soon.notes}` : ''}`);
    if (data.emergencyContacts.length < 2) tips.push('Add a second emergency contact who lives nearby.');
    tips.push(`Schedule a weekly video call with ${name}.`);
    return `**Suggested care-management actions** (non-medical):\n${tips.map((t, i) => `${i + 1}. ${t}`).join('\n')}`;
  }

  if (/(emergency|sos|contact|call)/.test(q)) {
    const p = data.emergencyContacts.find((c) => c.isPrimary);
    return `**Emergency contacts:** ${data.emergencyContacts.map((c) => `${c.name} (${c.relationship}, ${c.phone})`).join('; ')}.\nPrimary: **${p?.name ?? 'not set'}**. National emergency: **112**, ambulance: **108**. Use the red SOS button for one-tap calling.`;
  }

  return `I’m a simple rule-based assistant in this demo, so I may not understand every question. I can help with:\n• today’s or tomorrow’s schedule\n• medication adherence\n• wellbeing trends\n• missed or upcoming appointments\n• caregiver visits\n• a weekly care summary\n• non-medical care suggestions`;
}

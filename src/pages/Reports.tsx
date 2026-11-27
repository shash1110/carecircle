import { FileText, Download, Printer, Pill, HeartPulse, UserRoundCheck, CalendarDays, AlertTriangle } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Card, CardHeader, DemoTag, PageHeader, Stat } from '../components/ui';
import { AdherenceBars, WellbeingTrend } from '../components/Charts';
import { ApptStatusBadge } from '../components/shared';
import { weeklyReportText, weeklySummary, wellbeingScore } from '../lib/selectors';
import { addDays, downloadFile, fmtDate, fmtDay, fmtTime, today } from '../lib/utils';

export default function Reports() {
  const { data } = useData();
  const toast = useToast();
  const s = weeklySummary(data);

  const csv = () => {
    const rows = [['Date', 'Doses taken', 'Doses missed', 'Pending', 'Adherence %', 'Feeling', 'Sleep', 'Appetite', 'Mobility', 'Wellbeing score']];
    s.adh.rows.forEach((r) => {
      const w = data.wellbeing.find((x) => x.date === r.date);
      rows.push([r.date, String(r.taken), String(r.missed), String(r.pending), r.pct === null ? '' : String(r.pct), w?.feeling ?? '', w?.sleep ?? '', w?.appetite ?? '', w?.mobility ?? '', w ? String(wellbeingScore(w)) : '']);
    });
    downloadFile(`carecircle-weekly-${today()}.csv`, rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n'), 'text/csv');
    toast('CSV downloaded');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Weekly Care Report"
        subtitle={`${data.elder.name} · ${fmtDate(addDays(today(), -6))} – ${fmtDate(today())}`}
        icon={<FileText size={22} />}
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <button className="btn-secondary" onClick={() => window.print()}><Printer size={16} /> Print / Save PDF</button>
            <button className="btn-secondary" onClick={csv}><Download size={16} /> CSV</button>
            <button className="btn-primary" onClick={() => { downloadFile(`carecircle-weekly-report-${today()}.txt`, weeklyReportText(data)); toast('Report downloaded'); }}><Download size={16} /> Download report</button>
          </div>
        }
      />
      <DemoTag label="Generated from demo data" />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Medicine adherence" value={`${s.adh.pct}%`} icon={<Pill size={18} />} hint={`${s.missedDoses} missed dose(s)`} tone={s.adh.pct >= 90 ? 'green' : 'amber'} />
        <Stat label="Avg wellbeing" value={s.avgScore !== null ? `${s.avgScore}/100` : '—'} icon={<HeartPulse size={18} />} hint={`${s.wb.length} check-ins`} tone="teal" />
        <Stat label="Caregiver visits" value={`${s.completedVisits.length}/${s.visits.length}`} icon={<UserRoundCheck size={18} />} hint="completed / scheduled" />
        <Stat label="Upcoming" value={s.upcoming.length} icon={<CalendarDays size={18} />} hint="appointments" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Medicine adherence" icon={<Pill size={18} />} />
          <div className="px-3 pb-4 pt-2"><AdherenceBars data={s.adh.rows} /></div>
        </Card>
        <Card>
          <CardHeader title="Wellbeing score" icon={<HeartPulse size={18} />} />
          <div className="px-3 pb-4 pt-2"><WellbeingTrend data={s.wb.map((w) => ({ label: fmtDate(w.date, { weekday: 'short' }), score: wellbeingScore(w) }))} height={200} /></div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Caregiver visits this week" icon={<UserRoundCheck size={18} />} />
          <ul className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
            {s.visits.map((v) => (
              <li key={v.id} className="py-2.5 text-sm">
                <div className="flex items-center justify-between gap-2"><span className="font-semibold">{fmtDay(v.date)} · {v.withWhom}</span><ApptStatusBadge status={v.status} /></div>
                {v.notes && <p className="muted text-xs">{v.notes}</p>}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Upcoming & follow-ups" icon={<CalendarDays size={18} />} />
          <ul className="space-y-2 px-5 pb-5 pt-2 text-sm">
            {s.upcoming.map((a) => <li key={a.id}>• <strong>{fmtDay(a.date)}, {fmtTime(a.time)}</strong> – {a.title} ({a.withWhom})</li>)}
            {s.missedAppts.map((a) => <li key={a.id} className="flex items-center gap-1.5 text-red-600"><AlertTriangle size={14} /> Missed: {a.title} on {fmtDate(a.date)} – needs rescheduling</li>)}
          </ul>
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="section-title mb-2">Plain-text summary</h3>
        <pre className="scrollbar-thin max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-xs leading-relaxed dark:bg-white/5">{weeklyReportText(data)}</pre>
      </Card>
    </div>
  );
}

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useSettings } from '../store/SettingsContext';

const useAxis = () => {
  const { theme } = useSettings();
  const dark = theme === 'dark';
  return {
    tick: { fill: dark ? '#94a3b8' : '#5b7183', fontSize: 12 },
    grid: dark ? 'rgba(255,255,255,0.06)' : '#e8eef2',
    tooltip: {
      contentStyle: {
        borderRadius: 12,
        border: dark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0',
        background: dark ? '#11232d' : '#fff',
        color: dark ? '#e2e8f0' : '#10212b',
        fontSize: 12,
        boxShadow: '0 8px 30px rgba(16,33,43,0.10)',
      },
      labelStyle: { fontWeight: 700, color: dark ? '#e2e8f0' : '#10212b' },
    },
  };
};

export function WellbeingTrend({ data, height = 220 }: { data: { label: string; score: number }[]; height?: number }) {
  const a = useAxis();
  return (
    <div style={{ height }} role="img" aria-label="Wellbeing score trend">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="wb-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2a978a" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#2a978a" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={a.grid} />
          <XAxis dataKey="label" tick={a.tick} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={a.tick} axisLine={false} tickLine={false} />
          <Tooltip {...a.tooltip} formatter={(v) => [`${v}/100`, 'Wellbeing score']} cursor={{ stroke: '#9fb0be', strokeDasharray: '3 3' }} />
          <Area type="monotone" dataKey="score" stroke="#2a978a" strokeWidth={2} fill="url(#wb-fill)" dot={{ r: 4, fill: '#2a978a', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AdherenceBars({ data, height = 200 }: { data: { label: string; pct: number | null }[]; height?: number }) {
  const a = useAxis();
  return (
    <div style={{ height }} role="img" aria-label="Daily medicine adherence">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data.map((d) => ({ ...d, pct: d.pct ?? 0 }))} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={a.grid} />
          <XAxis dataKey="label" tick={a.tick} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={a.tick} axisLine={false} tickLine={false} unit="%" />
          <Tooltip {...a.tooltip} formatter={(v) => [`${v}%`, 'Doses taken']} cursor={{ fill: 'rgba(37,135,173,0.08)' }} />
          <Bar dataKey="pct" fill="#2587ad" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MetricBars({ data, height = 200 }: { data: { label: string; value: number }[]; height?: number }) {
  const a = useAxis();
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={a.grid} />
          <XAxis dataKey="label" tick={a.tick} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={a.tick} axisLine={false} tickLine={false} />
          <Tooltip {...a.tooltip} cursor={{ fill: 'rgba(42,151,138,0.08)' }} formatter={(v) => [v, 'Count']} />
          <Bar dataKey="value" fill="#2a978a" radius={[4, 4, 0, 0]} maxBarSize={32} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

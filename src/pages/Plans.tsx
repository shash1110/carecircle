import { useState } from 'react';
import { CreditCard, Check, Sparkles, Crown, Shield } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Badge, Card, Modal, Notice, PageHeader, Spinner } from '../components/ui';
import { cx } from '../lib/utils';
import type { PlanId } from '../types';

export const PLANS: { id: PlanId; name: string; price: number; tagline: string; icon: typeof Shield; features: string[]; popular?: boolean }[] = [
  { id: 'essential', name: 'Essential', price: 999, tagline: 'Peace of mind basics', icon: Shield, features: ['Family dashboard', 'Emergency contact management', 'Basic wellbeing tracking', 'Appointment reminders'] },
  { id: 'plus', name: 'Plus', price: 2499, tagline: 'Coordinated everyday care', icon: Sparkles, popular: true, features: ['All Essential features', 'Dedicated care coordinator', 'Medicine management', 'Family updates', 'Caregiver visit management'] },
  { id: 'premium', name: 'Premium', price: 4999, tagline: 'Complete, personalised care', icon: Crown, features: ['All Plus features', 'Personalised care planning', 'Priority coordination', 'Scheduled home check-ins', 'Detailed monthly care reports'] },
];

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export default function Plans() {
  const { data, update, notify } = useData();
  const toast = useToast();
  const [pick, setPick] = useState<PlanId | null>(null);
  const [busy, setBusy] = useState(false);
  const chosen = PLANS.find((p) => p.id === pick);

  const confirm = () => {
    if (!chosen) return;
    setBusy(true);
    setTimeout(() => {
      update((d) => ({ ...d, plan: chosen.id }));
      notify({ category: 'Family', title: 'Subscription updated (demo)', message: `Plan changed to ${chosen.name} – ${inr(chosen.price)}/month. No payment was taken.` });
      toast(`Switched to ${chosen.name} (demo – no payment taken)`);
      setBusy(false);
      setPick(null);
    }, 700);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Plans & Subscription" subtitle="Simple monthly plans for families. Cancel any time." icon={<CreditCard size={22} />} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {PLANS.map((p) => {
          const current = data.plan === p.id;
          return (
            <Card key={p.id} className={cx('relative flex flex-col p-6', p.popular && 'ring-2 ring-brand-500', current && 'bg-brand-50/40 dark:bg-brand-900/20')}>
              {p.popular && <span className="absolute -top-3 left-6 rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white">Most popular</span>}
              <div className="flex items-center gap-3">
                <span className={cx('flex h-11 w-11 items-center justify-center rounded-xl', p.id === 'premium' ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/15' : 'bg-teal-50 text-teal-600 dark:bg-teal-900/40')}><p.icon size={22} /></span>
                <div>
                  <h3 className="text-lg font-extrabold">{p.name}</h3>
                  <p className="muted text-xs">{p.tagline}</p>
                </div>
              </div>
              <p className="mt-5"><span className="text-4xl font-extrabold tracking-tight">{inr(p.price)}</span><span className="muted">/month</span></p>
              <ul className="mt-5 flex-1 space-y-2.5">
                {p.features.map((f) => <li key={f} className="flex gap-2 text-sm"><Check size={18} className="shrink-0 text-teal-600" /> {f}</li>)}
              </ul>
              <button className={cx('mt-6 w-full', current ? 'btn-secondary' : p.popular ? 'btn-primary' : 'btn-teal')} disabled={current} onClick={() => setPick(p.id)}>
                {current ? 'Current plan' : `Choose ${p.name}`}
              </button>
            </Card>
          );
        })}
      </div>

      <Notice tone="amber">
        <strong>Please note:</strong> Plan fees cover CareCircle’s platform and coordination services. Charges from third-party caregivers, nursing staff, ambulance services and diagnostic labs are <strong>billed separately</strong> and may be additional. Prices are illustrative and include no taxes.
      </Notice>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[600px] text-sm">
          <thead>
            <tr className="border-b border-slate-100 dark:border-white/10">
              <th className="p-4 text-left">Feature</th>
              {PLANS.map((p) => <th key={p.id} className="p-4 text-center">{p.name} {data.plan === p.id && <Badge tone="blue">Current</Badge>}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {[
              ['Family dashboard & SOS', 1, 1, 1],
              ['Emergency contact management', 1, 1, 1],
              ['Wellbeing tracking', 'Basic', 'Full', 'Full'],
              ['Appointment reminders', 1, 1, 1],
              ['Medicine management', 0, 1, 1],
              ['Dedicated care coordinator', 0, 1, 1],
              ['Caregiver visit management', 0, 1, 1],
              ['Personalised care planning', 0, 0, 1],
              ['Priority coordination', 0, 0, 1],
              ['Scheduled home check-ins', 0, 0, 1],
              ['Monthly care reports', 0, 'Weekly summary', 'Detailed'],
            ].map(([f, ...v]) => (
              <tr key={f as string}>
                <td className="p-4 font-medium">{f}</td>
                {v.map((x, i) => <td key={i} className="p-4 text-center">{x === 1 ? <Check size={18} className="mx-auto text-teal-600" /> : x === 0 ? <span className="muted">—</span> : <span className="text-xs font-semibold">{x}</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal open={!!pick} onClose={() => !busy && setPick(null)} title="Confirm plan change" footer={<><button className="btn-secondary" disabled={busy} onClick={() => setPick(null)}>Cancel</button><button className="btn-primary" disabled={busy} onClick={confirm}>{busy ? <><Spinner /> Processing…</> : 'Confirm (demo)'}</button></>}>
        {chosen && (
          <div className="space-y-4">
            <p>Switch to <strong>{chosen.name}</strong> at <strong>{inr(chosen.price)}/month</strong>?</p>
            <Notice>This is a demo subscription selector. <strong>No payment is processed</strong> and no card details are collected. A real launch would integrate a payment gateway such as Razorpay or Stripe.</Notice>
          </div>
        )}
      </Modal>
    </div>
  );
}

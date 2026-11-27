import { useEffect, useRef, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { X, AlertTriangle, Inbox, Info } from 'lucide-react';
import { cx, initials } from '../lib/utils';

/* ---------------- Card ---------------- */
export function Card({ children, className, ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('card', className)} {...rest}>
      {children}
    </div>
  );
}

export function CardHeader({ title, icon, action, subtitle }: { title: ReactNode; icon?: ReactNode; action?: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5">
      <div className="flex min-w-0 items-center gap-2.5">
        {icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">{icon}</span>}
        <div className="min-w-0">
          <h3 className="section-title truncate">{title}</h3>
          {subtitle && <p className="muted text-xs">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

/* ---------------- Page header ---------------- */
export function PageHeader({ title, subtitle, actions, icon }: { title: string; subtitle?: ReactNode; actions?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-3">
        {icon && <span className="hidden h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-teal-500 text-white shadow-card sm:flex">{icon}</span>}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 dark:text-white sm:text-[1.7rem]">{title}</h1>
          {subtitle && <p className="muted mt-0.5 text-sm">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ---------------- Badge ---------------- */
type Tone = 'green' | 'amber' | 'red' | 'blue' | 'teal' | 'slate' | 'purple';
const toneCls: Record<Tone, string> = {
  green: 'bg-sage-50 text-sage-600 ring-sage-400/30 dark:bg-sage-600/15 dark:text-sage-400',
  amber: 'bg-amber-50 text-amber-700 ring-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
  red: 'bg-red-50 text-red-700 ring-red-500/30 dark:bg-red-500/15 dark:text-red-300',
  blue: 'bg-brand-50 text-brand-700 ring-brand-400/30 dark:bg-brand-500/15 dark:text-brand-200',
  teal: 'bg-teal-50 text-teal-700 ring-teal-400/30 dark:bg-teal-500/15 dark:text-teal-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-400/30 dark:bg-white/10 dark:text-slate-300',
  purple: 'bg-violet-50 text-violet-700 ring-violet-400/30 dark:bg-violet-500/15 dark:text-violet-300',
};
export function Badge({ tone = 'slate', children, icon, className }: { tone?: Tone; children: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', toneCls[tone], className)}>
      {icon}
      {children}
    </span>
  );
}

export function DemoTag({ label = 'Demo data' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-dashed border-amber-400/70 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
      {label}
    </span>
  );
}

/* ---------------- Avatar (illustrated initials) ---------------- */
const avatarPalettes = [
  'from-brand-400 to-brand-600',
  'from-teal-400 to-teal-600',
  'from-sage-400 to-teal-500',
  'from-sky-400 to-brand-500',
  'from-cyan-400 to-teal-600',
  'from-indigo-400 to-brand-600',
];
export function Avatar({ name, size = 'md', className }: { name: string; size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const sz = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg', xl: 'h-20 w-20 text-2xl' }[size];
  return (
    <span
      aria-hidden
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-bold text-white ring-2 ring-white dark:ring-[#11232d]', avatarPalettes[hash % avatarPalettes.length], sz, className)}
    >
      {initials(name)}
    </span>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  tone,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'danger';
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setTimeout(() => ref.current?.querySelector<HTMLElement>('input,select,textarea,button')?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  const w = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' }[size];
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink-900/50 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" className={cx('flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-lift dark:bg-[#11232d] sm:rounded-3xl', w)}>
        <div className={cx('flex items-center justify-between gap-3 border-b px-5 py-4 dark:border-white/10', tone === 'danger' ? 'border-red-100' : 'border-slate-100')}>
          <h2 className={cx('text-lg font-bold', tone === 'danger' && 'text-red-700 dark:text-red-300')}>{title}</h2>
          <button onClick={onClose} className="btn-ghost !p-2" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="scrollbar-thin overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3.5 pb-safe dark:border-white/10">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className="btn-danger"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/15">
          <AlertTriangle size={20} />
        </span>
        <div className="text-sm text-ink-700 dark:text-slate-300">{message}</div>
      </div>
    </Modal>
  );
}

/* ---------------- Form fields ---------------- */
export function Field({ label, error, hint, children, required }: { label: string; error?: string; hint?: string; children: ReactNode; required?: boolean }) {
  return (
    <label className="block">
      <span className="label">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {error ? <span className="mt-1 block text-xs font-medium text-red-600" role="alert">{error}</span> : hint ? <span className="muted mt-1 block text-xs">{hint}</span> : null}
    </label>
  );
}
export const Input = (p: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) => {
  const { invalid, className, ...rest } = p;
  return <input {...rest} aria-invalid={invalid} className={cx('input', invalid && '!border-red-400 !ring-red-100', className)} />;
};
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) => {
  const { invalid, className, ...rest } = p;
  return <select {...rest} aria-invalid={invalid} className={cx('input', invalid && '!border-red-400', className)} />;
};
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={3} {...p} className={cx('input', p.className)} />;

/* ---------------- Empty state ---------------- */
export function EmptyState({ title, message, action, icon }: { title: string; message?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
      <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-ink-500 dark:bg-white/5">{icon ?? <Inbox size={26} />}</span>
      <p className="font-semibold">{title}</p>
      {message && <p className="muted mt-1 max-w-sm text-sm">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ---------------- Notice ---------------- */
export function Notice({ children, tone = 'blue', icon }: { children: ReactNode; tone?: 'blue' | 'amber' | 'red'; icon?: ReactNode }) {
  const cls = {
    blue: 'border-brand-200 bg-brand-50 text-brand-800 dark:border-brand-700/40 dark:bg-brand-900/30 dark:text-brand-100',
    amber: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
    red: 'border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200',
  }[tone];
  return (
    <div className={cx('flex gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm', cls)}>
      <span className="mt-0.5 shrink-0">{icon ?? <Info size={16} />}</span>
      <div>{children}</div>
    </div>
  );
}

/* ---------------- Tabs ---------------- */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="scrollbar-thin -mx-1 flex gap-1 overflow-x-auto px-1 pb-1" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            'whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition',
            value === t.id ? 'bg-brand-600 text-white shadow-sm' : 'bg-white text-ink-700 hover:bg-slate-100 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10',
          )}
        >
          {t.label}
          {t.count !== undefined && <span className={cx('ml-1.5 rounded-full px-1.5 text-xs', value === t.id ? 'bg-white/20' : 'bg-slate-100 dark:bg-white/10')}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Toggle ---------------- */
export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-semibold">{label}</p>
        {description && <p className="muted text-xs">{description}</p>}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cx('relative h-7 w-12 shrink-0 rounded-full transition', checked ? 'bg-teal-500' : 'bg-slate-300 dark:bg-white/20')}
      >
        <span className={cx('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </div>
  );
}

/* ---------------- Stat tile ---------------- */
export function Stat({ label, value, icon, hint, tone = 'blue' }: { label: string; value: ReactNode; icon: ReactNode; hint?: ReactNode; tone?: 'blue' | 'teal' | 'green' | 'amber' | 'red' }) {
  const t = {
    blue: 'bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300',
    teal: 'bg-teal-50 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300',
    green: 'bg-sage-50 text-sage-600 dark:bg-sage-600/20 dark:text-sage-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
    red: 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300',
  }[tone];
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <span className={cx('flex h-10 w-10 items-center justify-center rounded-xl', t)}>{icon}</span>
        <div className="min-w-0">
          <p className="muted text-xs font-medium leading-tight">{label}</p>
          <p className="text-xl font-extrabold tracking-tight">{value}</p>
        </div>
      </div>
      {hint && <p className="muted mt-2 text-xs">{hint}</p>}
    </Card>
  );
}

/* ---------------- Spinner ---------------- */
export function Spinner({ className }: { className?: string }) {
  return <span className={cx('inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent', className)} aria-label="Loading" />;
}

/* ---------------- Stars ---------------- */
export function Stars({ value, onChange, size = 16 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(i)}
          className={cx('leading-none disabled:cursor-default', i <= Math.round(value) ? 'text-amber-400' : 'text-slate-300 dark:text-white/20')}
          aria-label={onChange ? `${i} star` : undefined}
          style={{ fontSize: size }}
        >
          ★
        </button>
      ))}
    </span>
  );
}

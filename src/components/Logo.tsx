import { useId } from 'react';
import { cx } from '../lib/utils';

export function LogoMark({ size = 36 }: { size?: number }) {
  const gid = `cc-g-${useId().replace(/:/g, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2587ad" />
          <stop offset="1" stopColor="#2a978a" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${gid})`} />
      <circle cx="32" cy="32" r="17" fill="none" stroke="#fff" strokeWidth="4.5" strokeDasharray="88 20" strokeLinecap="round" transform="rotate(-50 32 32)" />
      <path d="M32 41.5s-9-5.4-9-11.4a4.9 4.9 0 0 1 9-2.7 4.9 4.9 0 0 1 9 2.7c0 6-9 11.4-9 11.4z" fill="#fff" />
    </svg>
  );
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <LogoMark size={compact ? 32 : 38} />
      <div className="leading-tight">
        <p className={cx('font-display font-extrabold tracking-tight text-ink-900 dark:text-white', compact ? 'text-lg' : 'text-xl')}>
          Care<span className="text-teal-600 dark:text-teal-300">Circle</span>
        </p>
        {!compact && <p className="muted text-[11px]">Smart eldercare management</p>}
      </div>
    </div>
  );
}

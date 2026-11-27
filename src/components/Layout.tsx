import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Pill, CalendarDays, UserRoundCheck, HeartPulse, Users, Stethoscope, PhoneCall, ShieldCheck,
  Bell, Bot, FileText, CreditCard, Settings as SettingsIcon, LogOut, Menu, X, ChevronDown, ClipboardList, Contact,
  Home, Phone, Star, type LucideIcon,
} from 'lucide-react';
import { useSettings } from '../store/SettingsContext';
import { useData } from '../store/DataContext';
import { SOSButton } from './SOS';
import { Avatar } from './ui';
import { Logo, LogoMark } from './Logo';
import { cx, telHref } from '../lib/utils';
import type { Role } from '../types';

interface NavItem { to: string; key: string; icon: LucideIcon }

export const NAV: Record<Role, NavItem[]> = {
  family: [
    { to: '/', key: 'nav.dashboard', icon: LayoutDashboard },
    { to: '/medications', key: 'nav.medications', icon: Pill },
    { to: '/appointments', key: 'nav.appointments', icon: CalendarDays },
    { to: '/caregivers', key: 'nav.caregivers', icon: UserRoundCheck },
    { to: '/wellbeing', key: 'nav.wellbeing', icon: HeartPulse },
    { to: '/family', key: 'nav.family', icon: Users },
    { to: '/doctor', key: 'nav.doctor', icon: Stethoscope },
    { to: '/contacts', key: 'nav.contacts', icon: PhoneCall },
    { to: '/safety', key: 'nav.safety', icon: ShieldCheck },
    { to: '/notifications', key: 'nav.notifications', icon: Bell },
    { to: '/assistant', key: 'nav.assistant', icon: Bot },
    { to: '/reports', key: 'nav.reports', icon: FileText },
    { to: '/plans', key: 'nav.plans', icon: CreditCard },
    { to: '/settings', key: 'nav.settings', icon: SettingsIcon },
  ],
  elder: [
    { to: '/', key: 'nav.home', icon: Home },
    { to: '/medications', key: 'nav.medications', icon: Pill },
    { to: '/wellbeing', key: 'nav.wellbeing', icon: HeartPulse },
    { to: '/family', key: 'nav.family', icon: Users },
    { to: '/contacts', key: 'nav.contacts', icon: PhoneCall },
    { to: '/doctor', key: 'nav.doctor', icon: Stethoscope },
    { to: '/appointments', key: 'nav.appointments', icon: CalendarDays },
    { to: '/safety', key: 'nav.safety', icon: ShieldCheck },
    { to: '/notifications', key: 'nav.notifications', icon: Bell },
    { to: '/settings', key: 'nav.settings', icon: SettingsIcon },
  ],
  coordinator: [
    { to: '/', key: 'nav.dashboard', icon: LayoutDashboard },
    { to: '/elders', key: 'nav.elders', icon: Contact },
    { to: '/requests', key: 'nav.requests', icon: ClipboardList },
    { to: '/caregivers', key: 'nav.caregivers', icon: UserRoundCheck },
    { to: '/appointments', key: 'nav.appointments', icon: CalendarDays },
    { to: '/safety', key: 'nav.safety', icon: ShieldCheck },
    { to: '/doctor', key: 'nav.doctor', icon: Stethoscope },
    { to: '/notifications', key: 'nav.notifications', icon: Bell },
    { to: '/assistant', key: 'nav.assistant', icon: Bot },
    { to: '/settings', key: 'nav.settings', icon: SettingsIcon },
  ],
};

const BOTTOM: Record<Role, [string, string]> = {
  family: ['/medications', '/appointments'],
  elder: ['/medications', '/family'],
  coordinator: ['/requests', '/caregivers'],
};

export const ROLE_LABEL: Record<Role, string> = {
  family: 'Family Member',
  elder: 'Elderly Parent',
  coordinator: 'Care Coordinator',
};

export function RoleSwitcher({ compact }: { compact?: boolean }) {
  const { role, set } = useSettings();
  const nav = useNavigate();
  return (
    <label className={cx('relative inline-flex items-center', compact ? '' : 'w-full')}>
      <span className="sr-only">Switch demo role</span>
      <select
        value={role}
        onChange={(e) => {
          set({ role: e.target.value as Role });
          nav('/');
        }}
        className={cx(
          'appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-sm font-semibold text-ink-700 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-white/5 dark:text-slate-200',
          compact ? 'max-w-[10rem]' : 'w-full',
        )}
      >
        {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
          <option key={r} value={r}>{compact ? ROLE_LABEL[r].split(' ')[0] + ' view' : `Demo role: ${ROLE_LABEL[r]}`}</option>
        ))}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-2.5 text-ink-500" />
    </label>
  );
}

function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const { t } = useSettings();
  const { data } = useData();
  const unread = data.notifications.filter((n) => !n.read).length;
  return (
    <nav className="space-y-0.5">
      {items.map(({ to, key, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            cx(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
              isActive ? 'bg-brand-600 text-white shadow-sm' : 'text-ink-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5',
            )
          }
        >
          <Icon size={19} />
          <span className="flex-1 truncate">{t(key)}</span>
          {to === '/notifications' && unread > 0 && <span className="rounded-full bg-red-500 px-1.5 text-xs font-bold text-white">{unread}</span>}
        </NavLink>
      ))}
    </nav>
  );
}

function EmergencyPanel() {
  const { data } = useData();
  const primary = data.emergencyContacts.find((c) => c.isPrimary) ?? data.emergencyContacts[0];
  return (
    <div className="rounded-2xl border border-red-100 bg-red-50/70 p-3 dark:border-red-500/20 dark:bg-red-500/10">
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-red-700 dark:text-red-300">Emergency</p>
      {primary && (
        <a href={telHref(primary.phone)} className="mb-2 flex items-center gap-2 rounded-xl bg-white p-2 text-sm hover:bg-red-50 dark:bg-white/5">
          <Phone size={16} className="text-red-600" />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 truncate font-semibold">{primary.name} <Star size={11} className="fill-amber-400 text-amber-400" /></span>
            <span className="muted block truncate text-xs">{primary.phone}</span>
          </span>
        </a>
      )}
      <SOSButton variant="panel" />
    </div>
  );
}

function UserMenu() {
  const { userName, role, set } = useSettings();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const nav = useNavigate();
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-xl p-1 pr-2 hover:bg-slate-100 dark:hover:bg-white/5" aria-label="Account menu" aria-expanded={open}>
        <Avatar name={userName} size="sm" />
        <span className="hidden text-left xl:block">
          <span className="block text-sm font-semibold leading-tight">{userName}</span>
          <span className="muted block text-xs leading-tight">{ROLE_LABEL[role]}</span>
        </span>
        <ChevronDown size={14} className="hidden text-ink-500 xl:block" />
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lift dark:border-white/10 dark:bg-[#11232d]">
          <div className="px-3 py-2">
            <p className="text-sm font-semibold">{userName}</p>
            <p className="muted text-xs">{ROLE_LABEL[role]} · demo account</p>
          </div>
          <button className="btn-ghost w-full !justify-start" onClick={() => { setOpen(false); nav('/settings'); }}>
            <SettingsIcon size={16} /> Profile & settings
          </button>
          <button className="btn-ghost w-full !justify-start text-red-600" onClick={() => { set({ signedIn: false }); nav('/'); }}>
            <LogOut size={16} /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

export function AppLayout() {
  const { role, t } = useSettings();
  const { data } = useData();
  const loc = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const items = NAV[role];
  const unread = data.notifications.filter((n) => !n.read).length;
  const current = items.find((i) => (i.to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(i.to)));

  useEffect(() => {
    setMoreOpen(false);
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  const [b1, b2] = BOTTOM[role];
  const bottomItems = [items[0], items.find((i) => i.to === b1)!, null, items.find((i) => i.to === b2)!];

  return (
    <div className="min-h-screen lg:flex">
      {/* ---------- Desktop sidebar ---------- */}
      <aside className="sticky top-0 hidden h-screen w-[17rem] shrink-0 flex-col border-r border-slate-200/70 bg-white/80 px-4 py-5 backdrop-blur dark:border-white/10 dark:bg-[#0e1e27]/80 lg:flex">
        <Logo className="mb-5 px-2" />
        <div className="mb-4"><RoleSwitcher /></div>
        <div className="scrollbar-thin -mx-1 flex-1 overflow-y-auto px-1">
          <NavLinks items={items} />
        </div>
        <div className="mt-4"><EmergencyPanel /></div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* ---------- Top bar ---------- */}
        <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur dark:border-white/10 dark:bg-[#0b1820]/85">
          <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-4 lg:px-8">
            <span className="sm:hidden"><LogoMark size={34} /></span>
            <Logo className="hidden sm:flex lg:hidden" compact />
            <div className="hidden min-w-0 flex-1 lg:block">
              <p className="muted text-xs font-medium">CareCircle · {ROLE_LABEL[role]} view</p>
              <p className="truncate text-base font-bold">{current ? t(current.key) : 'CareCircle'}</p>
            </div>
            <div className="flex-1 lg:hidden" />
            <div className="lg:hidden"><RoleSwitcher compact /></div>
            <NavLink to="/notifications" className="relative rounded-xl p-2.5 text-ink-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5" aria-label={`Notifications, ${unread} unread`}>
              <Bell size={20} />
              {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
            </NavLink>
            <SOSButton className="hidden lg:inline-flex" />
            <UserMenu />
          </div>
          <div className="border-t border-amber-200/60 bg-amber-50/80 px-4 py-1 text-center text-[11px] font-medium text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200 lg:px-8">
            Demo mode – all people, phone numbers and records are fictional. Data is saved only in this browser.
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-32 pt-5 lg:px-8 lg:pb-10 lg:pt-7">
          <Outlet />
        </main>
      </div>

      {/* ---------- Mobile bottom nav ---------- */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 pb-safe backdrop-blur dark:border-white/10 dark:bg-[#0e1e27]/95 lg:hidden" aria-label="Primary">
        <div className="mx-auto grid h-[4.5rem] max-w-lg grid-cols-5 items-center">
          {bottomItems.map((it) =>
            it === null ? (
              <div key="sos" className="flex justify-center"><SOSButton variant="fab" className="-mt-8" /></div>
            ) : (
              <NavLink key={it.to} to={it.to} end={it.to === '/'} className={({ isActive }) => cx('flex flex-col items-center gap-1 py-1 text-[11px] font-semibold', isActive ? 'text-brand-600 dark:text-brand-300' : 'text-ink-500 dark:text-slate-400')}>
                <it.icon size={24} />
                <span className="max-w-[5rem] truncate">{t(it.key)}</span>
              </NavLink>
            ),
          ).slice(0, 4)}
          <button onClick={() => setMoreOpen(true)} className="flex flex-col items-center gap-1 py-1 text-[11px] font-semibold text-ink-500 dark:text-slate-400">
            <Menu size={24} />
            <span>{t('nav.more')}</span>
          </button>
        </div>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-[70] bg-ink-900/50 lg:hidden" onClick={() => setMoreOpen(false)}>
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-5 pb-safe dark:bg-[#11232d]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <Logo compact />
              <button onClick={() => setMoreOpen(false)} className="btn-ghost !p-2" aria-label="Close menu"><X size={22} /></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {items.map(({ to, key, icon: Icon }) => (
                <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('flex flex-col items-center gap-2 rounded-2xl p-3 text-center text-xs font-semibold', isActive ? 'bg-brand-600 text-white' : 'bg-slate-50 text-ink-700 dark:bg-white/5 dark:text-slate-200')}>
                  <Icon size={24} />
                  <span className="leading-tight">{t(key)}</span>
                </NavLink>
              ))}
            </div>
            <div className="mt-4"><EmergencyPanel /></div>
          </div>
        </div>
      )}
    </div>
  );
}

export function Section({ children }: { children: ReactNode }) {
  return <div className="space-y-5">{children}</div>;
}

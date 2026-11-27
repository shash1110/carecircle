import { useEffect, useRef, useState } from 'react';
import { Users, Phone, Mail, Plus, Pencil, Trash2, Send, Pin, Megaphone, StickyNote, Bell, CalendarHeart, MessageCircle, Activity, MapPin } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useSettings } from '../store/SettingsContext';
import { useToast } from '../store/ToastContext';
import { Avatar, Badge, Card, CardHeader, ConfirmDialog, DemoTag, EmptyState, Field, Input, Modal, Notice, PageHeader, Select, Tabs, Textarea } from '../components/ui';
import { cx, fmtDay, isValidEmail, isValidPhone, telHref, timeAgo, today } from '../lib/utils';
import type { CareNote, FamilyMember } from '../types';

type Tab = 'chat' | 'notes' | 'members' | 'visits' | 'feed';

export default function FamilyConnect() {
  const { data, add, edit, remove, notify } = useData();
  const { userName } = useSettings();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('chat');
  const [msg, setMsg] = useState('');
  const [note, setNote] = useState<{ text: string; kind: CareNote['kind'] }>({ text: '', kind: 'Care Note' });
  const [member, setMember] = useState<{ id?: string; f: Omit<FamilyMember, 'id'> } | null>(null);
  const [mErr, setMErr] = useState<Record<string, string>>({});
  const [delMember, setDelMember] = useState<FamilyMember | null>(null);
  const [visit, setVisit] = useState<{ who: string; date: string; note: string } | null>(null);
  const chatEnd = useRef<HTMLDivElement>(null);

  useEffect(() => { chatEnd.current?.scrollIntoView({ block: 'end' }); }, [data.messages.length, tab]);

  const messages = [...data.messages].sort((a, b) => a.time.localeCompare(b.time));
  const notes = [...data.careNotes].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.time.localeCompare(a.time));
  const visits = [...data.familyVisits].filter((v) => v.date >= today()).sort((a, b) => a.date.localeCompare(b.date));

  const send = () => {
    if (!msg.trim()) return;
    add('messages', { sender: userName, text: msg.trim(), time: new Date().toISOString() });
    setMsg('');
  };

  const postNote = () => {
    if (!note.text.trim()) { toast('Write something first', 'error'); return; }
    add('careNotes', { author: userName, text: note.text.trim(), kind: note.kind, time: new Date().toISOString() });
    notify({ category: 'Family', title: `New ${note.kind.toLowerCase()}`, message: `${userName}: ${note.text.trim().slice(0, 80)}` });
    setNote({ text: '', kind: note.kind });
    toast('Posted to the family board');
  };

  const saveMember = () => {
    if (!member) return;
    const f = member.f;
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = 'Name is required';
    if (!f.relationship.trim()) e.relationship = 'Relationship is required';
    if (!isValidPhone(f.phone)) e.phone = 'Valid phone required';
    if (!isValidEmail(f.email)) e.email = 'Invalid email';
    setMErr(e);
    if (Object.keys(e).length) return;
    if (member.id) edit('family', member.id, f);
    else add('family', f);
    toast(member.id ? 'Family member updated' : 'Family member added');
    setMember(null);
  };

  const feed = [
    ...data.messages.map((m) => ({ id: m.id, time: m.time, icon: MessageCircle, text: <><strong>{m.sender}</strong> sent a message: “{m.text}”</> })),
    ...data.careNotes.map((n) => ({ id: n.id, time: n.time, icon: n.kind === 'Announcement' ? Megaphone : StickyNote, text: <><strong>{n.author}</strong> posted a {n.kind.toLowerCase()}: “{n.text}”</> })),
    ...data.appointments.filter((a) => a.type === 'Caregiver Visit' && a.status === 'Completed').map((a) => ({ id: a.id, time: `${a.date}T${a.time}:00`, icon: Activity, text: <><strong>{a.withWhom}</strong> completed a care visit</> })),
    ...data.notifications.filter((n) => n.category === 'Family').map((n) => ({ id: n.id, time: n.time, icon: Bell, text: <>{n.title}: {n.message}</> })),
  ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 15);

  return (
    <div className="space-y-5">
      <PageHeader title="Family Connect" subtitle="Stay in sync with everyone who cares for Appa." icon={<Users size={22} />} actions={<DemoTag label="Demo messages" />} />

      <div className="scrollbar-thin -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
        {data.family.map((m) => (
          <div key={m.id} className="card flex min-w-[15rem] items-center gap-3 p-3">
            <Avatar name={m.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{m.name}</p>
              <p className="muted truncate text-xs">{m.relationship} · {m.location}</p>
            </div>
            <a href={telHref(m.phone)} className="btn-teal !p-2.5" aria-label={`Call ${m.name}`}><Phone size={16} /></a>
          </div>
        ))}
      </div>

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'chat', label: 'Messages' },
          { id: 'notes', label: 'Notes & updates', count: data.careNotes.length },
          { id: 'visits', label: 'Visit schedule', count: visits.length },
          { id: 'members', label: 'Family members', count: data.family.length },
          { id: 'feed', label: 'Activity feed' },
        ]}
      />

      {tab === 'chat' && (
        <Card className="flex h-[60vh] min-h-[420px] flex-col">
          <div className="border-b border-slate-100 px-5 py-3 dark:border-white/10">
            <p className="font-bold">Iyer Family Circle</p>
            <p className="muted text-xs">{data.family.length + 1} members · messages are stored in this browser only (not delivered to real phones)</p>
          </div>
          <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m) => {
              const mine = m.sender === userName;
              return (
                <div key={m.id} className={cx('flex gap-2', mine && 'flex-row-reverse')}>
                  {!mine && <Avatar name={m.sender} size="sm" />}
                  <div className={cx('max-w-[78%] rounded-2xl px-3.5 py-2', mine ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md bg-slate-100 dark:bg-white/10')}>
                    {!mine && <p className="text-xs font-bold text-teal-700 dark:text-teal-300">{m.sender}</p>}
                    <p className="text-sm">{m.text}</p>
                    <p className={cx('mt-0.5 text-[10px]', mine ? 'text-white/70' : 'muted')}>{timeAgo(m.time)}</p>
                  </div>
                </div>
              );
            })}
            {!messages.length && <EmptyState title="No messages yet" message="Say hello to the family." />}
            <div ref={chatEnd} />
          </div>
          <form className="flex gap-2 border-t border-slate-100 p-3 dark:border-white/10" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <Input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={`Message as ${userName}…`} aria-label="Message" maxLength={500} />
            <button className="btn-primary" disabled={!msg.trim()} aria-label="Send"><Send size={18} /></button>
          </form>
        </Card>
      )}

      {tab === 'notes' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Card className="p-5">
            <h3 className="section-title mb-3">Post to the family board</h3>
            <div className="space-y-3">
              <Select value={note.kind} onChange={(e) => setNote({ ...note, kind: e.target.value as CareNote['kind'] })} aria-label="Post type">
                <option>Care Note</option><option>Announcement</option><option>Update</option>
              </Select>
              <Textarea rows={4} value={note.text} onChange={(e) => setNote({ ...note, text: e.target.value })} placeholder="Share a care note, announcement or important update…" maxLength={500} />
              <button className="btn-primary w-full" onClick={postNote}><Send size={16} /> Post</button>
            </div>
          </Card>
          <div className="space-y-3 lg:col-span-2">
            {notes.map((n) => (
              <Card key={n.id} className={cx('p-4', n.pinned && 'ring-2 ring-amber-300/60')}>
                <div className="flex items-start gap-3">
                  <Avatar name={n.author} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">{n.author}</p>
                      <Badge tone={n.kind === 'Announcement' ? 'purple' : n.kind === 'Update' ? 'blue' : 'teal'}>{n.kind}</Badge>
                      {n.pinned && <Badge tone="amber" icon={<Pin size={10} />}>Pinned</Badge>}
                      <span className="muted text-xs">{timeAgo(n.time)}</span>
                    </div>
                    <p className="mt-1 text-sm">{n.text}</p>
                  </div>
                  <div className="flex gap-1">
                    <button className="btn-ghost !p-2" aria-label={n.pinned ? 'Unpin' : 'Pin'} onClick={() => edit('careNotes', n.id, { pinned: !n.pinned })}><Pin size={15} className={n.pinned ? 'fill-amber-400 text-amber-500' : ''} /></button>
                    <button className="btn-ghost !p-2 text-red-600" aria-label="Delete post" onClick={() => { remove('careNotes', n.id); toast('Post deleted'); }}><Trash2 size={15} /></button>
                  </div>
                </div>
              </Card>
            ))}
            {!notes.length && <Card><EmptyState title="No posts yet" /></Card>}
          </div>
        </div>
      )}

      {tab === 'visits' && (
        <Card>
          <CardHeader title="Family visit schedule" icon={<CalendarHeart size={18} />} action={<button className="btn-primary btn-sm" onClick={() => setVisit({ who: userName, date: today(), note: '' })}><Plus size={14} /> Plan a visit</button>} />
          <ul className="divide-y divide-slate-100 px-5 pb-3 dark:divide-white/5">
            {visits.map((v) => (
              <li key={v.id} className="flex items-center gap-3 py-3">
                <Avatar name={v.who} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{v.who} · {fmtDay(v.date)}</p>
                  <p className="muted text-xs">{v.note}</p>
                </div>
                <button className="btn-ghost !p-2 text-red-600" aria-label="Remove visit" onClick={() => { remove('familyVisits', v.id); toast('Visit removed'); }}><Trash2 size={15} /></button>
              </li>
            ))}
            {!visits.length && <EmptyState title="No visits planned" />}
          </ul>
        </Card>
      )}

      {tab === 'members' && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.family.map((m) => (
              <Card key={m.id} className="p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={m.name} size="lg" />
                  <div className="min-w-0">
                    <p className="font-bold">{m.name} {m.isAccountHolder && <Badge tone="blue">Account holder</Badge>}</p>
                    <p className="muted text-sm">{m.relationship}</p>
                    <p className="muted flex items-center gap-1 text-xs"><MapPin size={12} /> {m.location}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm">{m.phone}<br /><span className="muted">{m.email}</span></p>
                <div className="mt-4 flex gap-2">
                  <a href={telHref(m.phone)} className="btn-teal btn-sm flex-1"><Phone size={14} /> Call</a>
                  {m.email && <a href={`mailto:${m.email}`} className="btn-secondary btn-sm"><Mail size={14} /></a>}
                  <button className="btn-ghost btn-sm" aria-label="Edit" onClick={() => { setMErr({}); setMember({ id: m.id, f: { ...m } }); }}><Pencil size={14} /></button>
                  {!m.isAccountHolder && <button className="btn-ghost btn-sm text-red-600" aria-label="Delete" onClick={() => setDelMember(m)}><Trash2 size={14} /></button>}
                </div>
              </Card>
            ))}
          </div>
          <button className="btn-secondary" onClick={() => { setMErr({}); setMember({ f: { name: '', relationship: '', phone: '', email: '', location: '' } }); }}><Plus size={16} /> Add family member</button>
        </>
      )}

      {tab === 'feed' && (
        <Card>
          <CardHeader title="Family activity feed" icon={<Activity size={18} />} />
          <ul className="space-y-1 px-5 pb-4 pt-2">
            {feed.map((f) => (
              <li key={f.id} className="flex gap-3 rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-white/5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300"><f.icon size={15} /></span>
                <p className="flex-1 text-sm">{f.text}</p>
                <span className="muted shrink-0 text-xs">{timeAgo(f.time)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Modal open={!!member} onClose={() => setMember(null)} title={member?.id ? 'Edit family member' : 'Add family member'} footer={<><button className="btn-secondary" onClick={() => setMember(null)}>Cancel</button><button className="btn-primary" onClick={saveMember}>Save</button></>}>
        {member && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Name" required error={mErr.name}><Input value={member.f.name} invalid={!!mErr.name} onChange={(e) => setMember({ ...member, f: { ...member.f, name: e.target.value } })} /></Field>
            <Field label="Relationship" required error={mErr.relationship}><Input value={member.f.relationship} invalid={!!mErr.relationship} onChange={(e) => setMember({ ...member, f: { ...member.f, relationship: e.target.value } })} /></Field>
            <Field label="Phone" required error={mErr.phone}><Input type="tel" value={member.f.phone} invalid={!!mErr.phone} onChange={(e) => setMember({ ...member, f: { ...member.f, phone: e.target.value } })} /></Field>
            <Field label="Email" error={mErr.email}><Input type="email" value={member.f.email} invalid={!!mErr.email} onChange={(e) => setMember({ ...member, f: { ...member.f, email: e.target.value } })} /></Field>
            <div className="sm:col-span-2"><Field label="City"><Input value={member.f.location} onChange={(e) => setMember({ ...member, f: { ...member.f, location: e.target.value } })} /></Field></div>
          </div>
        )}
      </Modal>

      <Modal open={!!visit} onClose={() => setVisit(null)} title="Plan a family visit" footer={<><button className="btn-secondary" onClick={() => setVisit(null)}>Cancel</button><button className="btn-primary" onClick={() => {
        if (!visit) return;
        if (!visit.date || visit.date < today()) { toast('Choose today or a future date', 'error'); return; }
        add('familyVisits', visit);
        notify({ category: 'Family', title: 'Family visit planned', message: `${visit.who} – ${fmtDay(visit.date)}. ${visit.note}` });
        toast('Visit added');
        setVisit(null);
      }}>Save</button></>}>
        {visit && (
          <div className="space-y-4">
            <Field label="Who is visiting"><Select value={visit.who} onChange={(e) => setVisit({ ...visit, who: e.target.value })}>{data.family.map((m) => <option key={m.id}>{m.name}</option>)}</Select></Field>
            <Field label="Date" required><Input type="date" min={today()} value={visit.date} onChange={(e) => setVisit({ ...visit, date: e.target.value })} /></Field>
            <Field label="Note"><Textarea value={visit.note} onChange={(e) => setVisit({ ...visit, note: e.target.value })} placeholder="Plans for the visit" /></Field>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!delMember} onClose={() => setDelMember(null)} title="Remove family member?" message={<>Remove <strong>{delMember?.name}</strong> from the family circle?</>} onConfirm={() => { if (delMember) { remove('family', delMember.id); toast('Family member removed'); } }} />
      <Notice>In production, messages would be delivered through a messaging backend. This demo keeps them in your browser.</Notice>
    </div>
  );
}

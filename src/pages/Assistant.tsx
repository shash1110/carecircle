import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { Bot, Send, Sparkles, RotateCcw, Info } from 'lucide-react';
import { useData } from '../store/DataContext';
import { useSettings } from '../store/SettingsContext';
import { Avatar, Card, Notice, PageHeader } from '../components/ui';
import { answer, SUGGESTED } from '../lib/assistant';
import { cx } from '../lib/utils';

interface Msg { id: number; from: 'user' | 'bot'; text: string }

/** Tiny formatter: **bold**, _italic_, line breaks. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((line, i) => {
        const parts: ReactNode[] = [];
        const re = /(\*\*[^*]+\*\*|_[^_]+_)/g;
        let last = 0;
        let m: RegExpExecArray | null;
        while ((m = re.exec(line))) {
          parts.push(line.slice(last, m.index));
          const tok = m[0];
          parts.push(tok.startsWith('**') ? <strong key={m.index}>{tok.slice(2, -2)}</strong> : <em key={m.index} className="opacity-80">{tok.slice(1, -1)}</em>);
          last = m.index + tok.length;
        }
        parts.push(line.slice(last));
        return <Fragment key={i}>{parts}{i < text.split('\n').length - 1 && <br />}</Fragment>;
      })}
    </>
  );
}

export default function Assistant() {
  const { data } = useData();
  const { userName } = useSettings();
  const greeting: Msg = { id: 0, from: 'bot', text: `Hi ${userName.split(' ')[0]}! I can summarise ${data.elder.name.split(' ')[0]}’s care using the information in CareCircle. What would you like to know?` };
  const [msgs, setMsgs] = useState<Msg[]>([greeting]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [msgs, thinking]);

  const ask = (text: string) => {
    if (!text.trim() || thinking) return;
    setMsgs((m) => [...m, { id: Date.now(), from: 'user', text: text.trim() }]);
    setInput('');
    setThinking(true);
    setTimeout(() => {
      setMsgs((m) => [...m, { id: Date.now() + 1, from: 'bot', text: answer(text, data) }]);
      setThinking(false);
    }, 550);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="CareCircle Assistant" subtitle="Ask about schedules, medicines, wellbeing and appointments." icon={<Bot size={22} />} actions={<button className="btn-secondary" onClick={() => setMsgs([greeting])}><RotateCcw size={16} /> New chat</button>} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="flex h-[65vh] min-h-[460px] flex-col lg:col-span-2">
          <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {msgs.map((m) => (
              <div key={m.id} className={cx('flex gap-2.5', m.from === 'user' && 'flex-row-reverse')}>
                {m.from === 'bot' ? (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-teal-500 text-white"><Bot size={18} /></span>
                ) : (
                  <Avatar name={userName} size="sm" />
                )}
                <div className={cx('max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed', m.from === 'user' ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md bg-slate-100 dark:bg-white/10')}>
                  <Rich text={m.text} />
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-teal-500 text-white"><Bot size={18} /></span>
                <div className="flex items-center gap-1 rounded-2xl bg-slate-100 px-4 py-3 dark:bg-white/10" aria-label="Assistant is thinking">
                  {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-ink-300" style={{ animationDelay: `${i * 120}ms` }} />)}
                </div>
              </div>
            )}
            <div ref={end} />
          </div>
          <div className="scrollbar-thin flex gap-2 overflow-x-auto border-t border-slate-100 px-3 pt-3 dark:border-white/10">
            {SUGGESTED.map((s) => <button key={s} onClick={() => ask(s)} className="whitespace-nowrap rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:border-brand-700/40 dark:bg-brand-900/30 dark:text-brand-200">{s}</button>)}
          </div>
          <form className="flex gap-2 p-3" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
            <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about the care schedule…" aria-label="Ask the assistant" maxLength={300} />
            <button className="btn-primary" disabled={!input.trim() || thinking} aria-label="Send"><Send size={18} /></button>
          </form>
        </Card>
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="section-title mb-2 flex items-center gap-2"><Sparkles size={18} className="text-teal-600" /> What I can do</h3>
            <ul className="space-y-1.5 text-sm text-ink-700 dark:text-slate-300">
              <li>• Explain today’s / tomorrow’s care schedule</li>
              <li>• Summarise medication adherence</li>
              <li>• Summarise recent wellbeing check-ins</li>
              <li>• Identify missed appointments</li>
              <li>• Generate a weekly care summary</li>
              <li>• Suggest non-medical care actions</li>
            </ul>
          </Card>
          <Notice icon={<Info size={16} />}>
            This demo assistant is <strong>rule-based</strong> and uses only the data stored in CareCircle – no AI API or key needed. It never gives medical advice or diagnoses. The engine in <code>src/lib/assistant.ts</code> can later be swapped for an LLM API.
          </Notice>
        </div>
      </div>
    </div>
  );
}

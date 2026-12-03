import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import { fetchCoachMessages, addCoachMessage, clearCoachMessages, fetchDailyLog, fetchRecentLogs, fetchCycles } from '@/lib/api';
import { coachReply, COACH_GREETING } from '@/lib/coach';
import type { CoachMessage, DailyLog } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, Send, Sparkles, Trash2, Loader2, Flower2 } from 'lucide-react';
import { firstName, formatRelative } from '@/lib/utils';

interface UIMessage extends CoachMessage { suggestions?: string[] }

export function CoachScreen() {
  const { user, profile } = useAuth();
  const { back } = useNav();
  const { toast } = useToast();
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [todayLog, setTodayLog] = useState<DailyLog | null>(null);
  const [recentLogs, setRecentLogs] = useState<DailyLog[]>([]);
  const [lastPeriodStart, setLastPeriodStart] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      const [msgs, log, recent, cycles] = await Promise.all([fetchCoachMessages(user.id), fetchDailyLog(user.id), fetchRecentLogs(user.id, 7), fetchCycles(user.id)]);
      setLastPeriodStart(cycles[0]?.start_date ?? null);
      setMessages(msgs.map((m) => m));
      setTodayLog(log);
      setRecentLogs(recent);
      if (msgs.length === 0) {
        const greet = COACH_GREETING(firstName(profile?.full_name || ''));
        await addCoachMessage(user.id, 'coach', greet.text);
        setMessages([{ id: 'greet', user_id: user.id, role: 'coach', content: greet.text, created_at: new Date().toISOString(), suggestions: greet.suggestions }]);
      }
      setLoading(false);
    })();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  async function send(text: string) {
    if (!user || !text.trim() || busy) return;
    const userMsg: UIMessage = { id: 'u-' + Date.now(), user_id: user.id, role: 'user', content: text, created_at: new Date().toISOString() };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setBusy(true);
    try {
      await addCoachMessage(user.id, 'user', text);
      const reply = coachReply(text, { profile, todayLog, lastLogs: recentLogs, lastPeriodStart });
      await addCoachMessage(user.id, 'coach', reply.text);
      setMessages((m) => [...m, { id: 'c-' + Date.now(), user_id: user.id, role: 'coach', content: reply.text, created_at: new Date().toISOString(), suggestions: reply.suggestions }]);
    } catch (e) {
      console.error(e);
      toast('Could not send — try again', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function clearChat() {
    if (!user) return;
    await clearCoachMessages(user.id);
    const greet = COACH_GREETING(firstName(profile?.full_name || ''));
    await addCoachMessage(user.id, 'coach', greet.text);
    setMessages([{ id: 'greet', user_id: user.id, role: 'coach', content: greet.text, created_at: new Date().toISOString(), suggestions: greet.suggestions }]);
    toast('Conversation refreshed', 'info');
  }

  return (
    <div className="flex flex-col h-screen max-h-screen">
      <div className="px-5 pt-5 pb-3 border-b border-soft glass safe-top">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
            <div className="flex items-center gap-2.5">
              <div className="grid place-items-center h-10 w-10 rounded-2xl gradient-bloom text-white shadow-soft"><Flower2 size={20} /></div>
              <div>
                <h1 className="font-display text-lg font-semibold leading-tight">Bloom Coach</h1>
                <p className="text-xs text-soft">Encouraging, evidence-based support</p>
              </div>
            </div>
          </div>
          <button onClick={clearChat} aria-label="Clear conversation" className="tap-target grid place-items-center h-9 w-9 rounded-xl btn-ghost"><Trash2 size={16} /></button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 max-w-2xl w-full mx-auto">
        {loading ? (
          <div className="space-y-3">
            <div className="skeleton h-16 w-3/4 rounded-2xl" />
            <div className="skeleton h-16 w-2/3 rounded-2xl ml-auto" />
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((m) => (
              <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : ''}>
                <div className={'max-w-[85%] ' + (m.role === 'user' ? '' : 'w-full')}>
                  <div className={m.role === 'user'
                    ? 'gradient-bloom text-white rounded-3xl rounded-br-xl px-4 py-3 shadow-soft'
                    : 'surface border-soft rounded-3xl rounded-bl-xl px-4 py-3.5'}>
                    {m.role === 'coach' && <Sparkles size={14} style={{ color: 'rgb(var(--accent))' }} className="mb-1.5" />}
                    <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{m.content}</p>
                    <p className={'text-[10px] mt-1.5 ' + (m.role === 'user' ? 'text-white/70' : 'text-faint')}>{formatRelative(m.created_at)}</p>
                  </div>
                  {m.suggestions && m.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2.5">
                      {m.suggestions.map((s) => (
                        <button key={s} onClick={() => send(s)} className="chip !text-xs !py-2 hover:scale-[1.02] transition">{s}</button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2 text-soft text-sm">
                <Loader2 size={16} className="animate-spin" /> Bloom is reflecting…
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-5 py-3 border-t border-soft glass safe-bottom">
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-2 max-w-2xl mx-auto">
          <input
            className="input flex-1"
            placeholder="Tell Bloom how you’re feeling…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={busy}
          />
          <Button type="submit" size="md" disabled={busy || !input.trim()} className="!px-4 !py-3.5">
            <Send size={18} />
          </Button>
        </form>
        <p className="text-[10px] text-center text-faint mt-2 max-w-2xl mx-auto">Bloom offers support and education, not medical advice.</p>
      </div>
    </div>
  );
}

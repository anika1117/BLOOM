import { useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import { fetchCoachMessages, addCoachMessage, clearCoachMessages } from '@/lib/api';
import { coachReply, COACH_GREETING } from '@/lib/coach';
import { askBloomAI, type BloomAIAnswer, type BloomAIHistoryMessage } from '@/lib/bloomAi';
import type { CoachMessage } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/Feedback';
import { ArrowLeft, Send, Sparkles, Trash2, Loader2, Flower2 } from 'lucide-react';
import { firstName, formatRelative } from '@/lib/utils';

interface UIMessage extends CoachMessage { suggestions?: string[] }
interface PendingAssistantMessage { id: string; content: string }
interface FailedQuestion {
  text: string;
  userMessageId: string;
  userMessageSaved: boolean;
  pendingAssistant: PendingAssistantMessage | null;
  errorMessage: string;
}

export function CoachScreen() {
  const { user, profile } = useAuth();
  const { back } = useNav();
  const { toast } = useToast();
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [failedQuestion, setFailedQuestion] = useState<FailedQuestion | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const msgs = await fetchCoachMessages(user.id);
      setMessages(msgs.map((m) => m));
      if (msgs.length === 0) {
        const greet = COACH_GREETING(firstName(profile?.full_name || ''));
        const savedGreeting = await addCoachMessage(user.id, 'coach', greet.text);
        setMessages([{ ...savedGreeting, suggestions: greet.suggestions }]);
      }
    } catch (e) {
      console.error('coach load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user, profile?.full_name]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  async function send(text: string, isRetry = false) {
    const question = text.trim();
    if (!user || !question || busy) return;
    const retryState = isRetry ? failedQuestion : null;
    const userMessageId = retryState?.userMessageId ?? globalThis.crypto.randomUUID();
    if (!isRetry) {
      const userMsg: UIMessage = { id: userMessageId, user_id: user.id, role: 'user', content: question, created_at: new Date().toISOString() };
      setMessages((current) => [...current, userMsg]);
      setInput('');
    }
    setFailedQuestion(null);
    setBusy(true);
    let userMessageSaved = retryState?.userMessageSaved ?? false;
    let savedUserMessage = messages.find((message) => message.id === userMessageId) ?? null;
    let pendingAssistant = retryState?.pendingAssistant ?? null;
    try {
      if (!userMessageSaved) {
        savedUserMessage = await addCoachMessage(user.id, 'user', question, userMessageId);
        userMessageSaved = true;
        setMessages((current) => current.map((message) => (
          message.id === userMessageId ? { ...savedUserMessage!, suggestions: message.suggestions } : message
        )));
      }
      if (!pendingAssistant) {
        const history = getRecentConversation(messages, question, user.id);
        const reply = await askBloomAI(question, history);
        pendingAssistant = { id: globalThis.crypto.randomUUID(), content: formatBloomAIAnswer(reply) };
      }

      const savedAssistantMessage = await addCoachMessage(
        user.id,
        'coach',
        pendingAssistant.content,
        pendingAssistant.id,
      );
      // Keep the suggestion chips, but never use a rule-based reply as the answer.
      const suggestions = coachReply(question, {
        profile,
        todayLog: null,
        lastLogs: [],
        lastPeriodStart: null,
      }).suggestions;
      setMessages((current) => {
        const withSavedUser = savedUserMessage
          ? current.map((message) => message.id === userMessageId
            ? { ...savedUserMessage!, suggestions: message.suggestions }
            : message)
          : current;
        return [
          ...withSavedUser.filter((message) => message.id !== savedAssistantMessage.id),
          { ...savedAssistantMessage, suggestions },
        ];
      });
    } catch (e) {
      console.error('BLOOM AI chat request failed', e);
      const errorMessage = e instanceof Error
        ? e.message
        : 'An unexpected error occurred while contacting BLOOM AI.';
      setFailedQuestion({ text: question, userMessageId, userMessageSaved, pendingAssistant, errorMessage });
      setInput(question);
      toast(errorMessage, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function clearChat() {
    if (!user) return;
    try {
      await clearCoachMessages(user.id);
      const greet = COACH_GREETING(firstName(profile?.full_name || ''));
      const savedGreeting = await addCoachMessage(user.id, 'coach', greet.text);
      setMessages([{ ...savedGreeting, suggestions: greet.suggestions }]);
      setFailedQuestion(null);
      setInput('');
      toast('Conversation refreshed', 'info');
    } catch (e) {
      console.error(e);
      toast('Could not refresh conversation — try again', 'error');
    }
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
        ) : loadError ? (
          <ErrorState onRetry={load} />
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
            {failedQuestion && (
              <div role="alert" className="card p-4 border border-[rgb(var(--warning))] space-y-3">
                <p className="text-sm text-soft">{failedQuestion.errorMessage} The question was not replaced with a rule-based answer. Check the BLOOM-AI server and Ollama, then retry.</p>
                <button
                  type="button"
                  onClick={() => { void send(failedQuestion.text, true); }}
                  disabled={busy}
                  className="chip btn-press disabled:opacity-50"
                >
                  Retry question
                </button>
              </div>
            )}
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
            disabled={busy || loadError}
          />
          <Button type="submit" size="md" disabled={busy || loadError || !input.trim()} className="!px-4 !py-3.5">
            <Send size={18} />
          </Button>
        </form>
        <p className="text-[10px] text-center text-faint mt-2 max-w-2xl mx-auto">Bloom offers support and education, not medical advice.</p>
      </div>
    </div>
  );
}

function formatBloomAIAnswer(reply: BloomAIAnswer): string {
  if (reply.sources.length === 0) return reply.answer;
  const citations = reply.sources
    .map((source) => `- ${source.filename} (page ${source.page})`)
    .join('\n');
  return `${reply.answer}\n\nSources:\n${citations}`;
}

function getRecentConversation(messages: UIMessage[], currentQuestion: string, userId: string): BloomAIHistoryMessage[] {
  const userMessages = messages.filter((message) => message.user_id === userId);
  const firstUserMessageIndex = userMessages.findIndex((message) => message.role === 'user');
  if (firstUserMessageIndex < 0) return [];

  const conversation = userMessages.slice(firstUserMessageIndex);
  const lastMessage = conversation[conversation.length - 1];
  if (lastMessage?.role === 'user' && lastMessage.content.trim() === currentQuestion.trim()) {
    conversation.pop();
  }

  return conversation
    .filter((message) => message.content.trim())
    .slice(-6)
    .map((message) => ({
      role: message.role === 'user' ? 'user' : 'assistant',
      content: message.content,
    }));
}

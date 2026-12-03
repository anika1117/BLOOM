import { useState, useMemo } from 'react';
import { useNav } from '@/context/NavContext';
import { ARTICLES } from '@/lib/constants';
import type { EducationArticle } from '@/lib/constants';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Controls';
import { ArrowLeft, ArrowRight, Clock, BookOpen, Search } from 'lucide-react';
import { cn } from '@/lib/cn';

type Cat = 'all' | 'nutrition' | 'movement' | 'mind' | 'cycle' | 'medical' | 'sleep';

export function LibraryScreen() {
  const { params, navigate, back } = useNav();
  const [cat, setCat] = useState<Cat>('all');
  const [query, setQuery] = useState('');

  const openId = params.id;
  const openArticle = openId ? ARTICLES.find((a) => a.id === openId) : null;

  const filtered = useMemo(() => {
    return ARTICLES.filter((a) => {
      if (cat !== 'all' && a.category !== cat) return false;
      if (query) {
        const q = query.toLowerCase();
        return a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q);
      }
      return true;
    });
  }, [cat, query]);

  if (openArticle) return <ArticleView article={openArticle} onBack={() => navigate('/learn')} />;

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Learn</h1>
      </div>

      <p className="text-sm text-soft mb-4">Evidence-based, jargon-free. Every insight is grounded in PCOS research.</p>

      <div className="relative mb-4">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
        <input className="input pl-11" placeholder="Search insights…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className="flex gap-2 mb-5 overflow-x-auto no-scrollbar -mx-1 px-1">
        {(['all', 'nutrition', 'movement', 'mind', 'cycle', 'sleep', 'medical'] as Cat[]).map((c) => (
          <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c}
            className={cn('chip capitalize whitespace-nowrap', cat === c && 'gradient-bloom text-white border-transparent')}>{c}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-10 text-soft text-sm">No insights match that yet. Try another search.</div>
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => (
            <Card key={a.id} interactive onClick={() => navigate(`/learn?id=${a.id}`)} className="flex items-center gap-4">
              <div className="grid place-items-center h-14 w-14 rounded-2xl bg-[rgb(var(--surface-2))] text-3xl shrink-0">{a.emoji}</div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-balance">{a.title}</p>
                <p className="text-xs text-soft mt-1 line-clamp-2">{a.excerpt}</p>
                <div className="flex items-center gap-2 mt-2 text-faint text-[11px]">
                  <Clock size={11} /> {a.readMins} min · <span className="capitalize">{a.category}</span>
                </div>
              </div>
              <ArrowRight size={16} className="text-faint shrink-0" />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ArticleView({ article, onBack }: { article: EducationArticle; onBack: () => void }) {
  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <button onClick={onBack} className="tap-target inline-flex items-center gap-1.5 text-sm text-soft hover:text-[rgb(var(--text))] mb-5">
        <ArrowLeft size={18} /> All insights
      </button>

      <div className="animate-fade-up">
        <div className="text-5xl mb-3">{article.emoji}</div>
        <div className="flex items-center gap-2 mb-2">
          <BookOpen size={14} style={{ color: 'rgb(var(--accent))' }} />
          <span className="text-xs font-semibold uppercase tracking-wide text-faint">{article.category} · {article.readMins} min read</span>
        </div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-balance">{article.title}</h1>
        <p className="text-soft mt-3 text-balance">{article.excerpt}</p>
      </div>

      <div className="mt-6 space-y-4">
        {article.body.map((para, i) => (
          <p key={i} className="text-[15px] leading-relaxed text-soft animate-fade-up" style={{ animationDelay: `${i * 0.05}s` }}>{para}</p>
        ))}
      </div>

      <Card className="mt-8 p-5" >
        <p className="font-display text-lg font-semibold mb-1">A gentle reminder</p>
        <p className="text-sm text-soft">Bloom offers education and encouragement, never a diagnosis. For medical decisions, always talk with your healthcare provider.</p>
      </Card>

      <Button variant="ghost" fullWidth className="mt-5" onClick={onBack}>Back to all insights</Button>
    </div>
  );
}

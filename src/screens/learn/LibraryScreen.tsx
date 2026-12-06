import { useEffect, useMemo, useState } from 'react';
import { useNav } from '@/context/NavContext';
import { useAuth } from '@/context/AuthContext';
import { ARTICLES } from '@/lib/constants';
import type { EducationArticle } from '@/lib/constants';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, ArrowRight, Bookmark, BookOpen, Clock, Search } from 'lucide-react';
import { cn } from '@/lib/cn';

type Cat = 'all' | 'nutrition' | 'movement' | 'mind' | 'cycle' | 'sleep' | 'medical';
const CATEGORIES: Cat[] = ['all', 'nutrition', 'movement', 'mind', 'cycle', 'sleep', 'medical'];
const savedKey = (userId: string) => `bloom_saved_articles_${userId}`;
const NO_SAVED_ARTICLES: string[] = [];

function readSavedArticles(userId: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(savedKey(userId)) || '[]');
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function LibraryScreen() {
  const { params, navigate, back } = useNav();
  const { user } = useAuth();
  const userId = user?.id;
  const [cat, setCat] = useState<Cat>('all');
  const [query, setQuery] = useState('');
  const [showSaved, setShowSaved] = useState(false);
  const [savedState, setSavedState] = useState<{ userId: string; ids: string[] } | null>(null);

  useEffect(() => {
    if (userId) setSavedState({ userId, ids: readSavedArticles(userId) });
    else setSavedState(null);
  }, [userId]);

  const savedIds = savedState && savedState.userId === userId ? savedState.ids : NO_SAVED_ARTICLES;
  const openId = params.id;
  const openArticle = openId ? ARTICLES.find((article) => article.id === openId) : null;

  const toggleSaved = (articleId: string) => {
    if (!user) return;
    const current = savedState?.userId === user.id ? savedState.ids : readSavedArticles(user.id);
    const next = current.includes(articleId) ? current.filter((id) => id !== articleId) : [...current, articleId];
    try {
      localStorage.setItem(savedKey(user.id), JSON.stringify(next));
      setSavedState({ userId: user.id, ids: next });
    } catch (error) {
      console.error('Unable to save Learn bookmarks', error);
    }
  };

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return ARTICLES.filter((article) => {
      if (cat !== 'all' && article.category !== cat) return false;
      if (showSaved && !savedIds.includes(article.id)) return false;
      if (!normalizedQuery) return true;
      const searchableText = [
        article.title,
        article.excerpt,
        ...article.body,
        ...article.takeaways,
        article.evidenceNote,
        ...article.references.flatMap((reference) => [reference.title, reference.detail, reference.knowledgeDocument]),
      ].join(' ').toLocaleLowerCase();
      return searchableText.includes(normalizedQuery);
    });
  }, [cat, query, showSaved, savedIds]);

  if (openArticle) {
    return <ArticleView article={openArticle} saved={savedIds.includes(openArticle.id)} canSave={Boolean(user)} onToggleSaved={() => toggleSaved(openArticle.id)} onOpen={(id) => navigate(`/learn?id=${id}`)} onBack={() => navigate('/learn')} />;
  }

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Learn</h1>
      </div>

      <p className="text-sm text-soft mb-4">Evidence-based, jargon-free. Every insight is grounded in PCOS research.</p>

      <label className="relative mb-4 block">
        <span className="sr-only">Search article titles and content</span>
        <Search size={18} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
        <input className="input pl-11" placeholder="Search articles…" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>

      <div className="flex gap-2 mb-3 overflow-x-auto no-scrollbar -mx-1 px-1" aria-label="Article categories">
        {CATEGORIES.map((category) => (
          <button key={category} onClick={() => setCat(category)} aria-pressed={cat === category}
            className={cn('chip capitalize whitespace-nowrap', cat === category && 'gradient-bloom text-white border-transparent')}>{category}</button>
        ))}
      </div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <button type="button" onClick={() => setShowSaved((value) => !value)} aria-pressed={showSaved} disabled={!user}
          title={user ? 'Show saved articles' : 'Sign in to save articles'}
          className={cn('chip inline-flex items-center gap-1.5', showSaved && 'gradient-bloom text-white border-transparent', !user && 'opacity-60')}>
          <Bookmark size={14} /> Saved for later {user && savedIds.length > 0 ? `(${savedIds.length})` : ''}
        </button>
        {!user && <span className="text-xs text-faint">Sign in to save articles on this device</span>}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-10 text-soft text-sm">{showSaved && !query ? 'You have no saved articles yet.' : 'No articles match that yet. Try another search.'}</div>
      ) : (
        <div className="space-y-3">
          {filtered.map((article) => (
            <Card key={article.id} className="flex items-center gap-3">
              <button type="button" onClick={() => navigate(`/learn?id=${article.id}`)} className="flex flex-1 min-w-0 items-center gap-4 text-left rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--accent))]">
                <span aria-hidden="true" className="grid place-items-center h-14 w-14 rounded-2xl bg-[rgb(var(--surface-2))] text-3xl shrink-0">{article.emoji}</span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-sm text-balance">{article.title}</span>
                  <span className="block text-xs text-soft mt-1 line-clamp-2">{article.excerpt}</span>
                  <span className="flex items-center gap-2 mt-2 text-faint text-[11px]">
                    <Clock size={11} aria-hidden="true" /> {article.readMins} min <span aria-hidden="true">·</span> <span className="capitalize">{article.category}</span>
                  </span>
                </span>
                <ArrowRight size={16} aria-hidden="true" className="text-faint shrink-0" />
              </button>
              <button type="button" onClick={() => toggleSaved(article.id)} disabled={!user} aria-label={savedIds.includes(article.id) ? `Remove ${article.title} from saved articles` : `Save ${article.title} for later`}
                aria-pressed={savedIds.includes(article.id)} title={user ? (savedIds.includes(article.id) ? 'Remove saved article' : 'Save for later') : 'Sign in to save articles'}
                className="tap-target rounded-full p-2 text-soft hover:bg-[rgb(var(--bg-soft))] disabled:opacity-40 shrink-0">
                <Bookmark size={18} fill={savedIds.includes(article.id) ? 'currentColor' : 'none'} />
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ArticleView({ article, saved, canSave, onToggleSaved, onOpen, onBack }: {
  article: EducationArticle;
  saved: boolean;
  canSave: boolean;
  onToggleSaved: () => void;
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  const relatedArticles = article.relatedArticleIds
    .map((id) => ARTICLES.find((candidate) => candidate.id === id))
    .filter((candidate): candidate is EducationArticle => Boolean(candidate));

  return (
    <article className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <button onClick={onBack} className="tap-target inline-flex items-center gap-1.5 text-sm text-soft hover:text-[rgb(var(--text))] mb-5">
        <ArrowLeft size={18} /> All insights
      </button>

      <header className="animate-fade-up">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div aria-hidden="true" className="text-5xl mb-3">{article.emoji}</div>
            <div className="flex items-center gap-2 mb-2">
              <BookOpen size={14} aria-hidden="true" style={{ color: 'rgb(var(--accent))' }} />
              <span className="text-xs font-semibold uppercase tracking-wide text-faint">{article.category} · {article.readMins} min read</span>
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-balance">{article.title}</h1>
          </div>
          <button type="button" onClick={onToggleSaved} disabled={!canSave} aria-pressed={saved} aria-label={saved ? 'Remove from saved articles' : 'Save article for later'} title={canSave ? (saved ? 'Remove saved article' : 'Save for later') : 'Sign in to save articles'}
            className="tap-target rounded-full p-3 text-soft hover:bg-[rgb(var(--bg-soft))] disabled:opacity-40 shrink-0 mt-1">
            <Bookmark size={20} fill={saved ? 'currentColor' : 'none'} />
          </button>
        </div>
        <p className="text-soft mt-3 text-balance">{article.excerpt}</p>
      </header>

      <div className="mt-6 space-y-4">
        {article.body.map((paragraph, index) => (
          <p key={index} className="text-[15px] leading-relaxed text-soft animate-fade-up" style={{ animationDelay: `${index * 0.05}s` }}>{paragraph}</p>
        ))}
      </div>

      <section aria-labelledby="takeaways-heading" className="mt-7">
        <h2 id="takeaways-heading" className="font-display text-xl font-semibold mb-3">Practical takeaways</h2>
        <ul className="space-y-2 list-disc pl-5 text-sm leading-relaxed text-soft">
          {article.takeaways.map((takeaway) => <li key={takeaway}>{takeaway}</li>)}
        </ul>
      </section>

      <Card className="mt-7 p-5">
        <p className="font-display text-lg font-semibold mb-1">What the evidence says</p>
        <p className="text-sm leading-relaxed text-soft">{article.evidenceNote}</p>
      </Card>

      <section aria-labelledby="references-heading" className="mt-7">
        <h2 id="references-heading" className="font-display text-xl font-semibold mb-3">Sources and references</h2>
        <ol className="space-y-3">
          {article.references.map((reference) => (
            <li key={`${reference.title}-${reference.knowledgeDocument}`}>
              <Card className="p-4">
                <a href={reference.url} target="_blank" rel="noreferrer" className="font-semibold text-sm underline decoration-[rgb(var(--accent))] underline-offset-4 hover:text-[rgb(var(--accent))]">{reference.title}</a>
                <p className="text-xs text-soft mt-1">{reference.detail}</p>
                <p className="text-[11px] text-faint mt-2">BLOOM-AI knowledge document: {reference.knowledgeDocument}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <Card className="mt-7 p-5">
        <p className="font-display text-lg font-semibold mb-1">A gentle reminder</p>
        <p className="text-sm text-soft">Bloom offers education and encouragement, never a diagnosis. For medical decisions, talk with your healthcare provider.</p>
      </Card>

      {relatedArticles.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-8">
          <h2 id="related-heading" className="font-display text-xl font-semibold mb-3">Related articles</h2>
          <div className="space-y-3">
            {relatedArticles.map((related) => (
              <Card key={related.id} className="p-0">
                <button type="button" onClick={() => onOpen(related.id)} className="w-full flex items-center gap-3 p-4 text-left rounded-2xl hover:bg-[rgb(var(--bg-soft))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--accent))]">
                  <span aria-hidden="true" className="text-2xl">{related.emoji}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold text-sm">{related.title}</span>
                    <span className="block text-xs text-soft mt-1">{related.readMins} min · <span className="capitalize">{related.category}</span></span>
                  </span>
                  <ArrowRight size={16} aria-hidden="true" className="text-faint" />
                </button>
              </Card>
            ))}
          </div>
        </section>
      )}

      <Button variant="ghost" fullWidth className="mt-5" onClick={onBack}>Back to all insights</Button>
    </article>
  );
}

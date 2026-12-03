import { useMemo } from 'react';
import { Card } from '@/components/ui/Card';
import { Quote, BookOpen, ArrowRight } from 'lucide-react';
import { QUOTES, ARTICLES } from '@/lib/constants';
import { dailyPick } from '@/lib/utils';
import { useNav } from '@/context/NavContext';

export function QuoteCard() {
  const q = useMemo(() => dailyPick(QUOTES, 'quote'), []);
  return (
    <Card className="relative overflow-hidden">
      <div className="absolute -left-4 -top-4 text-7xl font-display opacity-10 select-none" style={{ color: 'rgb(var(--primary))' }}>“</div>
      <Quote size={18} className="text-faint mb-2" />
      <p className="font-display text-lg leading-snug text-balance relative">{q.text}</p>
      <p className="text-xs text-soft mt-2">— {q.author}</p>
    </Card>
  );
}

export function InsightCard() {
  const { navigate } = useNav();
  const article = useMemo(() => dailyPick(ARTICLES, 'insight'), []);
  return (
    <Card interactive onClick={() => navigate(`/learn?id=${article.id}`)} className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
      <div className="flex items-center gap-2 mb-2">
        <BookOpen size={16} style={{ color: 'rgb(var(--accent))' }} />
        <span className="text-xs font-semibold uppercase tracking-wide text-faint">Today’s insight</span>
      </div>
      <div className="flex items-start gap-3">
        <span className="text-3xl">{article.emoji}</span>
        <div className="flex-1">
          <p className="font-display text-base font-semibold text-balance">{article.title}</p>
          <p className="text-sm text-soft mt-1">{article.excerpt}</p>
        </div>
      </div>
      <div className="flex items-center gap-1 text-xs font-semibold mt-3" style={{ color: 'rgb(var(--primary))' }}>
        Read · {article.readMins} min <ArrowRight size={12} />
      </div>
    </Card>
  );
}

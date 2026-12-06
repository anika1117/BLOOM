import { type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-2xl', className)} />;
}

export function SkeletonCard() {
  return (
    <div className="card p-5 space-y-3">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-20 w-full rounded-3xl" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  );
}

interface EmptyStateProps {
  emoji?: string;
  title: string;
  desc?: string;
  action?: ReactNode;
  className?: string;
  illustration?: string;
}

export function EmptyState({ emoji = '🌷', title, desc, action, className, illustration }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center py-12 px-6 animate-fade-up', className)}>
      <div className="relative mb-4">
        <div className="absolute inset-0 rounded-full blur-2xl opacity-20" style={{ background: 'rgb(var(--accent))' }} />
        <div className="text-6xl relative animate-float" aria-hidden>{illustration ?? emoji}</div>
      </div>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {desc && <p className="text-sm text-soft mt-2 max-w-xs text-balance leading-relaxed">{desc}</p>}
      {action && <div className="mt-5 animate-bloom">{action}</div>}
      <p className="text-xs text-faint mt-4 max-w-[200px]">Bloom is here whenever you're ready.</p>
    </div>
  );
}

// Friendly error state
export function ErrorState({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 animate-fade-up">
      <div className="text-5xl mb-3 animate-float" aria-hidden>🌷</div>
      <h3 className="font-display text-lg font-semibold">We couldn't load this right now</h3>
      <p className="text-sm text-soft mt-2 max-w-xs">{message ?? 'Please try again in a moment.'}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 chip btn-press">Try again</button>
      )}
    </div>
  );
}

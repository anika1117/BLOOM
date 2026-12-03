import { type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  interactive?: boolean;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

export function Card({ children, className, onClick, interactive, style, ariaLabel }: CardProps) {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={ariaLabel}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
      style={style}
      className={cn(
        'card p-5 transition-all duration-300 ease-bloom',
        interactive && 'cursor-pointer hover:-translate-y-0.5 hover:shadow-float active:scale-[0.99]',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-3">
      <div>
        <h2 className="text-lg font-display font-semibold text-balance">{title}</h2>
        {subtitle && <p className="text-sm text-soft mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

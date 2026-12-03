import { type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface StepperProps {
  steps: { label: string }[];
  current: number;
}

export function Stepper({ steps, current }: StepperProps) {
  return (
    <div className="flex items-center gap-1.5">
      {steps.map((s, i) => (
        <div key={i} className="flex-1 flex flex-col gap-1.5">
          <div
            className={cn(
              'h-1.5 rounded-full transition-all duration-500 ease-bloom',
              i <= current ? 'gradient-bloom' : 'bg-[rgb(var(--border))]',
            )}
          />
          <span className={cn('text-[10px] font-medium transition-colors', i === current ? 'text-soft' : 'text-faint')}>
            {s.label}
          </span>
        </div>
      ))}
    </div>
  );
}

interface SegmentedProps<T extends string> {
  options: { id: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}

export function Segmented<T extends string>({ options, value, onChange, className }: SegmentedProps<T>) {
  return (
    <div className={cn('flex p-1 surface-2 rounded-2xl border border-soft gap-1', className)}>
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          aria-pressed={value === o.id}
          className={cn(
            'flex-1 tap-target rounded-xl px-3 py-2 text-sm font-semibold transition-all duration-300',
            value === o.id ? 'gradient-bloom text-white shadow-soft' : 'text-soft hover:text-[rgb(var(--text))]',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

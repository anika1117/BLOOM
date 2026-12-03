import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'subtle';
  children: ReactNode;
  fullWidth?: boolean;
  size?: 'md' | 'lg';
}

export function Button({ variant = 'primary', children, className, fullWidth, size = 'lg', ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      className={cn(
        'tap-target inline-flex items-center justify-center gap-2 font-semibold transition-all duration-300 ease-bloom disabled:opacity-60 disabled:cursor-not-allowed',
        size === 'lg' ? 'px-6 py-4 text-base' : 'px-4 py-2.5 text-sm',
        variant === 'primary' && 'btn-primary',
        variant === 'ghost' && 'btn-ghost',
        variant === 'subtle' && 'bg-transparent text-soft hover:bg-[rgb(var(--bg-soft))]',
        fullWidth && 'w-full',
        className,
      )}
    >
      {children}
    </button>
  );
}

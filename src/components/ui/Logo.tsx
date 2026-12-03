import { Flower2 } from 'lucide-react';

export function Logo({ size = 40, withWordmark = false }: { size?: number; withWordmark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="relative grid place-items-center rounded-2xl gradient-bloom text-white shadow-glow"
        style={{ width: size, height: size }}
        aria-hidden
      >
        <Flower2 size={size * 0.55} strokeWidth={2.2} />
      </div>
      {withWordmark && (
        <span className="font-display text-2xl font-semibold tracking-tight">Bloom</span>
      )}
    </div>
  );
}

export function BloomMark({ size = 120 }: { size?: number }) {
  // Decorative soft bloom mark used on splash / welcome
  return (
    <div className="relative" style={{ width: size, height: size }} aria-hidden>
      <div className="absolute inset-0 rounded-full gradient-bloom opacity-30 blur-2xl animate-breathe" />
      <div className="absolute inset-2 rounded-full gradient-bloom opacity-90 animate-breathe" />
      <div className="absolute inset-0 grid place-items-center">
        <Flower2 size={size * 0.5} className="text-white drop-shadow" strokeWidth={1.8} />
      </div>
    </div>
  );
}

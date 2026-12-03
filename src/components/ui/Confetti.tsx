import { useEffect, useMemo, useState } from 'react';

const COLORS = ['#ff85b3', '#a98dff', '#4fc397', '#ffb388', '#ff7335', '#9070ff'];

interface Piece { id: number; left: number; delay: number; color: string; size: number; rot: number }

export function Confetti({ show, count = 36 }: { show: boolean; count?: number }) {
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    if (!show) { setPieces([]); return; }
    const next: Piece[] = Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.5,
      color: COLORS[i % COLORS.length],
      size: 6 + Math.random() * 8,
      rot: Math.random() * 360,
    }));
    setPieces(next);
    const t = setTimeout(() => setPieces([]), 2800);
    return () => clearTimeout(t);
  }, [show, count]);

  const rendered = useMemo(() => pieces, [pieces]);
  if (rendered.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[70] pointer-events-none overflow-hidden" aria-hidden>
      {rendered.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 block animate-confetti-fall"
          style={{
            left: `${p.left}%`,
            width: p.size, height: p.size * 0.6,
            background: p.color,
            transform: `rotate(${p.rot}deg)`,
            animationDelay: `${p.delay}s`,
            borderRadius: 2,
          }}
        />
      ))}
    </div>
  );
}

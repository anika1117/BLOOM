import { useNav } from '@/context/NavContext';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { ShieldCheck, Sparkles, HeartHandshake } from 'lucide-react';

export function WelcomeScreen() {
  const { navigate } = useNav();
  return (
    <div className="min-h-screen gradient-sky flex flex-col">
      <div className="safe-top px-6 pt-8">
        <Logo size={36} withWordmark />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-7 text-center">
        <div className="relative mb-7 animate-fade-up">
          <div className="absolute -inset-6 rounded-full bg-pink-200/40 blur-3xl animate-breathe" />
          <div className="relative w-40 h-40 rounded-[3rem] gradient-bloom grid place-items-center shadow-glow animate-float">
            <Sparkles size={64} className="text-white" strokeWidth={1.6} />
          </div>
        </div>

        <h1 className="font-display text-[2.6rem] leading-[1.1] font-semibold tracking-tight text-balance animate-fade-up" style={{ animationDelay: '0.1s' }}>
          Wellness that feels like <span className="gradient-bloom bg-clip-text text-transparent">bloom</span>ing
        </h1>
        <p className="text-soft mt-4 max-w-sm text-balance animate-fade-up" style={{ animationDelay: '0.2s' }}>
          A calming, evidence-based companion built for young women with PCOS. Build habits, understand your body, and feel supported every day.
        </p>

        <div className="mt-8 space-y-3 w-full max-w-sm animate-fade-up" style={{ animationDelay: '0.3s' }}>
          {[
            { icon: HeartHandshake, t: 'Gentle, never judging', d: 'We celebrate consistency, not perfection.' },
            { icon: ShieldCheck, t: 'Your data is private', d: 'Encrypted and yours alone. Always.' },
            { icon: Sparkles, t: 'Evidence-based guidance', d: 'Grounded in PCOS research, never guessing.' },
          ].map((f) => (
            <div key={f.t} className="glass surface border-soft rounded-2xl p-3.5 flex items-center gap-3 text-left">
              <div className="grid place-items-center h-10 w-10 rounded-xl bg-pink-100 text-pink-600" style={{ background: 'rgb(var(--primary) / 0.15)', color: 'rgb(var(--primary))' }}>
                <f.icon size={20} />
              </div>
              <div>
                <p className="font-semibold text-sm">{f.t}</p>
                <p className="text-xs text-soft">{f.d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 pb-10 safe-bottom space-y-3 animate-fade-up" style={{ animationDelay: '0.4s' }}>
        <Button fullWidth onClick={() => navigate('/auth?mode=signup')}>Begin your journey</Button>
        <Button fullWidth variant="ghost" onClick={() => navigate('/auth?mode=login')}>I already have Bloom</Button>
        <p className="text-center text-xs text-faint mt-2">
          By continuing you agree to Bloom’s kind, private approach to your health.
        </p>
      </div>
    </div>
  );
}

import { useEffect } from 'react';
import { BloomMark } from '@/components/ui/Logo';
import { useNav } from '@/context/NavContext';
import { useAuth } from '@/context/AuthContext';

export function SplashScreen() {
  const { navigate } = useNav();
  const { loading, session, profile } = useAuth();

  useEffect(() => {
    const t = setTimeout(() => {
      if (loading) return;
      if (session && profile?.onboarding_completed) navigate('/home');
      else if (session) navigate('/onboarding');
      else navigate('/welcome');
    }, 1900);
    return () => clearTimeout(t);
  }, [loading, session, profile, navigate]);

  return (
    <div className="min-h-screen gradient-sky flex flex-col items-center justify-center px-8">
      <div className="animate-scale-in flex flex-col items-center">
        <BloomMark size={132} />
        <h1 className="font-display text-4xl font-semibold mt-8 tracking-tight">Bloom</h1>
        <p className="text-soft mt-2 text-sm">Your PCOS wellness companion</p>
      </div>
      <div className="mt-12 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-2 w-2 rounded-full bg-pink-400 animate-breathe"
            style={{ animationDelay: `${i * 0.2}s`, background: 'rgb(var(--primary))' }}
          />
        ))}
      </div>
    </div>
  );
}

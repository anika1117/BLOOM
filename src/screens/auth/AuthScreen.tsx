import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, Mail, Lock, User as UserIcon, Eye, EyeOff, Loader2 } from 'lucide-react';

type Mode = 'login' | 'signup' | 'forgot';
type SentKind = null | 'forgot' | 'signup';

export function AuthScreen() {
  const { params, navigate, back } = useNav();
  const { passwordRecovery, clearPasswordRecovery, signOut } = useAuth();
  const { toast } = useToast();
  const initialMode = (params.mode as Mode) === 'signup' ? 'signup' : 'login';
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<SentKind>(null);

  const redirectUrl = `${window.location.origin}${window.location.pathname}`;

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setError(null);
    setSent(null);
  }

  async function submitRecovery(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Choose a password of at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Try again.');
      return;
    }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) throw err;
      clearPasswordRecovery();
      setPassword('');
      setConfirmPassword('');
      toast('Password updated — welcome back 🌸', 'success');
      navigate('/home');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not update password. Please try again.';
      setError(friendlyAuthError(msg));
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'forgot') {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: redirectUrl,
        });
        if (err) throw err;
        setSent('forgot');
        toast('Reset link sent — check your email', 'info');
        return;
      }
      if (mode === 'signup') {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: redirectUrl,
          },
        });
        if (err) throw err;
        if (data.session) {
          toast('Welcome to Bloom 🌸', 'success');
          navigate('/onboarding');
        } else {
          setSent('signup');
          toast('Account created — check your email to confirm', 'info');
        }
        return;
      }
      // login
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) throw err;
      toast('Welcome back', 'success');
      navigate('/home');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(friendlyAuthError(msg));
    } finally {
      setBusy(false);
    }
  }

  if (passwordRecovery) {
    return (
      <div className="min-h-screen gradient-sky flex flex-col">
        <div className="safe-top px-5 pt-6 flex items-center justify-between">
          <div className="w-11" />
          <Logo size={30} />
          <div className="w-11" />
        </div>

        <div className="flex-1 flex flex-col justify-center px-6 pb-10 max-w-md w-full mx-auto">
          <div className="animate-fade-up">
            <h1 className="font-display text-3xl font-semibold tracking-tight">Set a new password</h1>
            <p className="text-soft mt-1.5 text-sm">Choose a fresh password you’ll remember gently.</p>
          </div>

          <form onSubmit={submitRecovery} className="mt-7 space-y-3 animate-fade-up" style={{ animationDelay: '0.1s' }}>
            <Field icon={<Lock size={18} />}>
              <input
                className="input pl-11 pr-11"
                type={showPw ? 'text' : 'password'}
                placeholder="New password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
                minLength={6}
              />
              <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 tap-target p-1 text-faint">
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </Field>
            <Field icon={<Lock size={18} />}>
              <input
                className="input pl-11"
                type={showPw ? 'text' : 'password'}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
                minLength={6}
              />
            </Field>

            {error && (
              <div className="rounded-xl px-4 py-3 text-sm" style={{ background: 'rgb(var(--warning) / 0.12)', color: 'rgb(var(--warning))' }}>
                {error}
              </div>
            )}

            <Button type="submit" fullWidth disabled={busy}>
              {busy && <Loader2 size={18} className="animate-spin" />}
              {busy ? 'Updating…' : 'Update password'}
            </Button>
          </form>

          <Button
            variant="ghost"
            fullWidth
            className="mt-4"
            onClick={async () => {
              await signOut();
              clearPasswordRecovery();
              setPassword('');
              setConfirmPassword('');
              navigate('/auth?mode=login');
            }}
          >
            Cancel and sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-sky flex flex-col">
      <div className="safe-top px-5 pt-6 flex items-center justify-between">
        <button onClick={() => (mode === 'login' || mode === 'signup' ? navigate('/welcome') : back())} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition">
          <ArrowLeft size={22} />
        </button>
        <Logo size={30} />
        <div className="w-11" />
      </div>

      <div className="flex-1 flex flex-col justify-center px-6 pb-10 max-w-md w-full mx-auto">
        <div className="animate-fade-up">
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {mode === 'signup' && 'Create your Bloom'}
            {mode === 'login' && 'Welcome back'}
            {mode === 'forgot' && 'Reset your password'}
          </h1>
          <p className="text-soft mt-1.5 text-sm">
            {mode === 'signup' && 'Your private, gentle companion starts here.'}
            {mode === 'login' && 'Your habits and your bloom are waiting.'}
            {mode === 'forgot' && 'We’ll email you a kind little link to reset it.'}
          </p>
        </div>

        {sent ? (
          <div className="mt-8 card p-6 text-center animate-scale-in">
            <div className="text-4xl mb-2">💌</div>
            <p className="font-semibold">
              {sent === 'signup' ? 'Confirm your email' : 'Check your inbox'}
            </p>
            <p className="text-sm text-soft mt-1">
              {sent === 'signup'
                ? <>We sent a confirmation link to <span className="font-medium">{email}</span>. Open it to activate your account, then sign in.</>
                : <>We sent a reset link to <span className="font-medium">{email}</span>.</>}
            </p>
            <Button variant="ghost" fullWidth className="mt-5" onClick={() => switchMode('login')}>Back to sign in</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-3 animate-fade-up" style={{ animationDelay: '0.1s' }}>
            {mode === 'signup' && (
              <Field icon={<UserIcon size={18} />}>
                <input className="input pl-11" placeholder="Your name" value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" />
              </Field>
            )}
            <Field icon={<Mail size={18} />}>
              <input className="input pl-11" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </Field>
            {mode !== 'forgot' && (
              <Field icon={<Lock size={18} />}>
                <input className="input pl-11 pr-11" type={showPw ? 'text' : 'password'} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={6} />
                <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 tap-target p-1 text-faint">
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </Field>
            )}

            {mode === 'login' && (
              <div className="flex justify-end">
                <button type="button" onClick={() => switchMode('forgot')} className="text-xs text-soft hover:underline">Forgot password?</button>
              </div>
            )}

            {error && (
              <div className="rounded-xl px-4 py-3 text-sm" style={{ background: 'rgb(var(--warning) / 0.12)', color: 'rgb(var(--warning))' }}>
                {error}
              </div>
            )}

            <Button type="submit" fullWidth disabled={busy}>
              {busy && <Loader2 size={18} className="animate-spin" />}
              {mode === 'signup' && (busy ? 'Creating…' : 'Create account')}
              {mode === 'login' && (busy ? 'Signing in…' : 'Sign in')}
              {mode === 'forgot' && (busy ? 'Sending…' : 'Send reset link')}
            </Button>
          </form>
        )}

        {mode !== 'forgot' && (
          <p className="text-center text-sm text-soft mt-6">
            {mode === 'login' ? 'New to Bloom? ' : 'Already blooming? '}
            <button
              onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
              className="font-semibold text-[rgb(var(--primary))] hover:underline"
            >
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

function Field({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint">{icon}</span>
      {children}
    </div>
  );
}

function friendlyAuthError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'That email or password doesn’t match. Try again.';
  if (m.includes('email not confirmed')) return 'Please confirm your email address using the link we sent you before signing in.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'An account already exists with this email. Try signing in.';
  if (m.includes('rate limit')) return 'Too many attempts. Pause a moment and try again.';
  if (m.includes('password') && m.includes('weak')) return 'Choose a password of at least 6 characters.';
  if (m.includes('network')) return 'Connection trouble — check your internet and try again.';
  return msg;
}

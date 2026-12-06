import { Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { NavProvider, useNav } from '@/context/NavContext';
import { ToastProvider } from '@/components/ui/Toast';
import { supabaseConfigError } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';

import { SplashScreen } from '@/screens/auth/SplashScreen';
import { useNotificationScheduler } from '@/lib/useNotificationScheduler';
import { WelcomeScreen } from '@/screens/auth/WelcomeScreen';
import { AuthScreen } from '@/screens/auth/AuthScreen';
import { OnboardingScreen } from '@/screens/onboarding/OnboardingScreen';

import { AppHeader } from '@/components/AppHeader';
import { OfflineScreen } from '@/components/ui/OfflineScreen';
import { BottomNav } from '@/components/BottomNav';

// Lazy-load heavy screens for faster initial paint
const DashboardScreen = lazy(() => import('@/screens/dashboard/DashboardScreen').then((m) => ({ default: m.DashboardScreen })));
const LogScreen = lazy(() => import('@/screens/log/LogScreen').then((m) => ({ default: m.LogScreen })));
const WaterScreen = lazy(() => import('@/screens/water/WaterScreen').then((m) => ({ default: m.WaterScreen })));
const NutritionScreen = lazy(() => import('@/screens/nutrition/NutritionScreen').then((m) => ({ default: m.NutritionScreen })));
const ActivityScreen = lazy(() => import('@/screens/activity/ActivityScreen').then((m) => ({ default: m.ActivityScreen })));
const SleepScreen = lazy(() => import('@/screens/sleep/SleepScreen').then((m) => ({ default: m.SleepScreen })));
const MoodScreen = lazy(() => import('@/screens/mood/MoodScreen').then((m) => ({ default: m.MoodScreen })));
const WeightScreen = lazy(() => import('@/screens/weight/WeightScreen').then((m) => ({ default: m.WeightScreen })));
const CycleScreen = lazy(() => import('@/screens/cycle/CycleScreen').then((m) => ({ default: m.CycleScreen })));
const MedicationScreen = lazy(() => import('@/screens/meds/MedicationScreen').then((m) => ({ default: m.MedicationScreen })));
const LibraryScreen = lazy(() => import('@/screens/learn/LibraryScreen').then((m) => ({ default: m.LibraryScreen })));
const CoachScreen = lazy(() => import('@/screens/coach/CoachScreen').then((m) => ({ default: m.CoachScreen })));
const ReportsScreen = lazy(() => import('@/screens/reports/ReportsScreen').then((m) => ({ default: m.ReportsScreen })));
const CalendarScreen = lazy(() => import('@/screens/calendar/CalendarScreen').then((m) => ({ default: m.CalendarScreen })));
const AchievementsScreen = lazy(() => import('@/screens/achievements/AchievementsScreen').then((m) => ({ default: m.AchievementsScreen })));
const SettingsScreen = lazy(() => import('@/screens/settings/SettingsScreen').then((m) => ({ default: m.SettingsScreen })));

function Fallback() {
  return (
    <div className="px-5 py-10 space-y-4 max-w-2xl mx-auto">
      <div className="skeleton h-12 w-48 rounded-2xl" />
      <div className="skeleton h-48 rounded-3xl" />
      <div className="skeleton h-32 rounded-3xl" />
    </div>
  );
}

function ConfigErrorScreen({ message }: { message: string }) {
  return (
    <div className="min-h-screen gradient-sky flex flex-col items-center justify-center px-6 text-center">
      <Logo size={40} withWordmark />
      <div className="card p-6 mt-6 max-w-md w-full space-y-3">
        <div className="text-4xl">⚙️</div>
        <h1 className="font-display text-xl font-semibold">Configuration needed</h1>
        <p className="text-sm text-soft">{message}</p>
      </div>
    </div>
  );
}

function ProfileUnavailableScreen({
  missing,
  error,
  onRetry,
  onCreateProfile,
  onSignOut,
}: {
  missing: boolean;
  error: string | null;
  onRetry: () => void;
  onCreateProfile: () => void;
  onSignOut: () => void;
}) {
  return (
    <div className="min-h-screen gradient-sky flex flex-col items-center justify-center px-6 text-center">
      <Logo size={36} withWordmark />
      <div className="card p-6 mt-6 max-w-md w-full space-y-4">
        <div className="text-4xl">🌷</div>
        <h1 className="font-display text-xl font-semibold">
          {missing ? 'Let’s set up your profile' : 'We couldn’t load your profile'}
        </h1>
        <p className="text-sm text-soft">
          {missing
            ? 'Your account doesn’t have a wellness profile yet. Create it now to continue.'
            : error || 'Please check your connection and try again.'}
        </p>
        <div className="space-y-2.5 pt-1">
          {missing && (
            <Button fullWidth onClick={onCreateProfile}>
              Create profile
            </Button>
          )}
          <Button variant={missing ? 'ghost' : 'primary'} fullWidth onClick={onRetry}>
            Try again
          </Button>
          <Button variant="ghost" fullWidth onClick={onSignOut}>
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}

function Router() {
  const { route } = useNav();
  const {
    session,
    profile,
    loading,
    profileLoading,
    profileError,
    passwordRecovery,
    refreshProfile,
    createMissingProfile,
    signOut,
  } = useAuth();

  useNotificationScheduler();

  // Splash on initial auth check
  if (loading) return <SplashScreen />;

  // Active password recovery flow takes priority over onboarding/app shell
  if (passwordRecovery && session) {
    return <AuthScreen />;
  }

  // Unauthenticated
  if (!session) {
    if (route.startsWith('/welcome')) return <WelcomeScreen />;
    if (route.startsWith('/auth')) return <AuthScreen />;
    return <WelcomeScreen />;
  }

  // Never render authenticated app shell before profile loads successfully
  if (profileLoading && !profile) {
    return (
      <div className="min-h-screen gradient-sky flex flex-col justify-center">
        <Fallback />
      </div>
    );
  }

  if (!profile) {
    return (
      <ProfileUnavailableScreen
        missing={!profileError}
        error={profileError}
        onRetry={refreshProfile}
        onCreateProfile={createMissingProfile}
        onSignOut={signOut}
      />
    );
  }

  // Authenticated but onboarding not complete
  if (!profile.onboarding_completed) {
    return <OnboardingScreen />;
  }

  // Coach is a full-screen experience (no header/nav)
  if (route === '/coach') {
    return (
      <Suspense fallback={<Fallback />}>
        <CoachScreen />
      </Suspense>
    );
  }

  // Authenticated app shell
  const showShell = !route.startsWith('/coach');

  return (
    <div className="min-h-screen">
      {showShell && <AppHeader />}
      <main>
        <Suspense fallback={<Fallback />}>
          {route === '/home' && <DashboardScreen />}
          {route.startsWith('/log/') && <LogScreen moduleId={route.split('/')[2]} />}
          {route === '/water' && <WaterScreen />}
          {route.startsWith('/nutrition/') && <NutritionScreen moduleId={route.split('/')[2]} />}
          {route === '/activity' && <ActivityScreen />}
          {route === '/sleep' && <SleepScreen />}
          {route === '/mood' && <MoodScreen />}
          {route === '/weight' && <WeightScreen />}
          {route === '/cycle' && <CycleScreen />}
          {route === '/meds' && <MedicationScreen />}
          {route === '/learn' && <LibraryScreen />}
          {route === '/reports' && <ReportsScreen />}
          {route === '/calendar' && <CalendarScreen />}
          {route === '/achievements' && <AchievementsScreen />}
          {route === '/settings' && <SettingsScreen />}
          {!['/home', '/cycle', '/meds', '/learn', '/reports', '/calendar', '/achievements', '/settings', '/water', '/activity', '/sleep', '/mood', '/weight'].includes(route) && !route.startsWith('/log/') && !route.startsWith('/nutrition/') && <DashboardScreen />}
        </Suspense>
      </main>
      {showShell && <BottomNav />}
      <OfflineScreen />
    </div>
  );
}

export default function App() {
  if (supabaseConfigError) {
    return (
      <ThemeProvider>
        <ConfigErrorScreen message={supabaseConfigError} />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <NavProvider>
          <ToastProvider>
            <Router />
          </ToastProvider>
        </NavProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

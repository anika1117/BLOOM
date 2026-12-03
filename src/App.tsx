import { Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { NavProvider, useNav } from '@/context/NavContext';
import { ToastProvider } from '@/components/ui/Toast';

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

function Router() {
  const { route } = useNav();
  const { session, profile, loading } = useAuth();

  useNotificationScheduler();

  // Splash on initial load
  if (loading && !session) return <SplashScreen />;

  // Unauthenticated
  if (!session) {
    if (route.startsWith('/welcome')) return <WelcomeScreen />;
    if (route.startsWith('/auth')) return <AuthScreen />;
    return <WelcomeScreen />;
  }

  // Authenticated but onboarding not complete
  if (profile && !profile.onboarding_completed) {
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

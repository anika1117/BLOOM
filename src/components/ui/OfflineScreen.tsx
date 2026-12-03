import { useEffect, useState } from 'react';
import { CloudOff, Wifi } from 'lucide-react';
import { Button } from './Button';

export function OfflineScreen() {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    function update() { setIsOnline(navigator.onLine); }
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="offline-overlay animate-fade-in">
      <div className="text-center px-6 max-w-sm">
        <div className="grid place-items-center h-20 w-20 rounded-3xl mx-auto mb-5" style={{ background: 'rgb(var(--surface-2))' }}>
          <CloudOff size={36} className="text-soft" />
        </div>
        <h2 className="font-display text-xl font-semibold">You're offline</h2>
        <p className="text-sm text-soft mt-2">Don't worry — Bloom will be right here when you reconnect. Some features may be unavailable until then.</p>
        <p className="text-xs text-faint mt-4">Your data is safe and will sync automatically.</p>
      </div>
    </div>
  );
}

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  useEffect(() => {
    function update() { setOnline(navigator.onLine); }
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

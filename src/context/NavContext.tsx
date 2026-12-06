import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';

interface NavState {
  route: string;
  params: Record<string, string>;
  navigate: (path: string) => void;
  back: () => void;
}

const NavContext = createContext<NavState | undefined>(undefined);

function isAuthCallbackHash(hash: string): boolean {
  const raw = hash.replace(/^#/, '');
  if (!raw || raw.startsWith('/')) return false;
  return /(?:^|&)(?:access_token|refresh_token|type|error|error_code|error_description)=/.test(raw);
}

function parseHash(): { route: string; params: Record<string, string> } {
  if (isAuthCallbackHash(window.location.hash)) {
    return { route: '/', params: {} };
  }
  const h = window.location.hash.replace(/^#/, '') || '/';
  const [path, query] = h.split('?');
  const params: Record<string, string> = {};
  if (query) {
    new URLSearchParams(query).forEach((v, k) => { params[k] = v; });
  }
  return { route: path || '/', params };
}

export function NavProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(parseHash());

  useEffect(() => {
    const onHash = () => setState(parseHash());
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash) window.location.hash = '#/';
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((path: string) => {
    const target = path.startsWith('#') ? path : `#${path}`;
    if (window.location.hash === target) {
      setState(parseHash());
    } else {
      window.location.hash = target;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const back = useCallback(() => window.history.back(), []);

  return (
    <NavContext.Provider value={{ route: state.route, params: state.params, navigate, back }}>
      {children}
    </NavContext.Provider>
  );
}

export function useNav(): NavState {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error('useNav must be used within NavProvider');
  return ctx;
}

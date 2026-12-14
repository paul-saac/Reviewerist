import { useCallback, useEffect, useState } from 'react';

export type AppRoute =
  | { view: 'home' }
  | { view: 'set'; setId: string }
  | { view: 'learn'; setId: string };

function parseHash(hash: string): AppRoute {
  const cleaned = hash.replace(/^#/, '').replace(/^\/+/, '');
  const parts = cleaned.split('/').filter(Boolean);

  if (parts[0] === 'set' && parts[1]) {
    const setId = decodeURIComponent(parts[1]);
    if (parts[2] === 'learn') {
      return { view: 'learn', setId };
    }
    return { view: 'set', setId };
  }

  return { view: 'home' };
}

function buildHash(route: AppRoute): string {
  if (route.view === 'home') return '#/';
  const encodedId = encodeURIComponent(route.setId);
  if (route.view === 'set') return `#/set/${encodedId}`;
  return `#/set/${encodedId}/learn`;
}

export function useHashRoute() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseHash(window.location.hash),
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    const targetHash = buildHash(nextRoute);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      setRoute(nextRoute);
    }
  }, []);

  return { route, navigate };
}

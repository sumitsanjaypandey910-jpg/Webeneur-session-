import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './lib/firebase';
import { checkUserIsAdmin } from './services/leadsService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { AdminPanel } from './components/AdminPanel';

type ViewMode = 'landing' | 'admin';

function resolveInitialView(): ViewMode {
  if (typeof window === 'undefined') return 'landing';
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  if (hash === '#/admin' || hash === '#admin' || path === '/admin') {
    return 'admin';
  }
  return 'landing';
}

export default function App() {
  const [view, setView] = useState<ViewMode>(resolveInitialView);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckPending, setAdminCheckPending] = useState(false);

  useEffect(() => {
    const handleHashChange = () => {
      setView(resolveInitialView());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        setIsAdmin(false);
        setAdminCheckPending(false);
        return;
      }

      setAdminCheckPending(true);
      checkUserIsAdmin(currentUser)
        .then((allowed) => {
          setIsAdmin(allowed);
        })
        .catch(() => {
          setIsAdmin(false);
        })
        .finally(() => {
          setAdminCheckPending(false);
        });
    });

    return unsubscribe;
  }, []);

  const openAdmin = () => {
    setView('admin');
    if (window.location.hash !== '#/admin') {
      window.location.hash = '#/admin';
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const backToLanding = () => {
    setView('landing');
    if (window.location.hash === '#/admin' || window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname || '/');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <ErrorBoundary>
      {view === 'admin' ? (
        <AdminPanel
          authReady={authReady}
          user={user}
          isAdmin={isAdmin}
          adminCheckPending={adminCheckPending}
          onBackToLanding={backToLanding}
        />
      ) : (
        <LandingPage onOpenAdmin={openAdmin} />
      )}
    </ErrorBoundary>
  );
}

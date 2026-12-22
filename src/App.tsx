import { useCallback, useEffect, useState } from 'react';
import { Navbar, type AppRoute } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { RegisterPage } from './pages/RegisterPage';
import { SuccessPage } from './pages/SuccessPage';
import { AdminDashboard } from './pages/AdminDashboard';
import type { FullRegistrationRecord } from './shared/hackathon';

function parsePathname(pathname: string): AppRoute {
  if (pathname.startsWith('/register')) return '/register';
  if (pathname.startsWith('/success')) return '/success';
  if (pathname.startsWith('/admin')) return '/admin';
  return '/';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parsePathname(window.location.pathname) : '/'
  );
  const [lastSubmitted, setLastSubmitted] = useState<FullRegistrationRecord | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parsePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, anchorId?: string) => {
    const targetPath = nextRoute === '/' && anchorId ? `/#${anchorId}` : nextRoute;
    if (window.location.pathname !== nextRoute || (anchorId && window.location.hash !== `#${anchorId}`)) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(nextRoute);

    if (anchorId) {
      requestAnimationFrame(() => {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleRegistrationSuccess = useCallback(
    (record: FullRegistrationRecord) => {
      setLastSubmitted(record);
      navigate('/success');
    },
    [navigate]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#0A0B0F]">
      <Navbar currentRoute={route} onNavigate={navigate} />

      {route === '/' && <HomePage onNavigate={navigate} />}
      {route === '/register' && <RegisterPage onSuccess={handleRegistrationSuccess} />}
      {route === '/success' && (
        <SuccessPage
          record={lastSubmitted}
          onNavigate={navigate}
          onRegisterAnother={() => {
            setLastSubmitted(null);
            navigate('/register');
          }}
        />
      )}
      {route === '/admin' && <AdminDashboard />}

      <Footer onNavigate={navigate} />
    </div>
  );
}

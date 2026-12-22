import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { EVENT_INFO } from '../shared/hackathon';

export type AppRoute = '/' | '/register' | '/success' | '/admin';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, anchorId?: string) => void;
}

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (route: AppRoute, anchorId?: string) => {
    setMobileOpen(false);
    onNavigate(route, anchorId);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-neutral-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLink('/');
          }}
          className="font-display text-lg font-bold tracking-tight text-[#0A0B0F] whitespace-nowrap shrink-0"
        >
          {EVENT_INFO.brandName}
        </a>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600"
        >
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/', 'overview');
            }}
            className={`transition-colors hover:text-[#0A0B0F] whitespace-nowrap shrink-0 ${
              currentRoute === '/' ? 'text-[#0A0B0F]' : ''
            }`}
          >
            Overview
          </a>
          <a
            href="#tracks"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/', 'tracks');
            }}
            className="transition-colors hover:text-[#0A0B0F] whitespace-nowrap shrink-0"
          >
            Tracks
          </a>
          <a
            href="#schedule"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/', 'schedule');
            }}
            className="transition-colors hover:text-[#0A0B0F] whitespace-nowrap shrink-0"
          >
            Schedule
          </a>
          <a
            href="/admin"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/admin');
            }}
            className={`transition-colors hover:text-[#0A0B0F] whitespace-nowrap shrink-0 ${
              currentRoute === '/admin' ? 'text-[#2563EB]' : ''
            }`}
          >
            Admin
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLink('/register')}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#0A0B0F] px-4 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-[#1E2433] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Register Now
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 transition-colors hover:bg-neutral-50 md:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu panel */}
      {mobileOpen && (
        <div className="border-t border-neutral-200 bg-white px-5 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleLink('/', 'overview')}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => handleLink('/', 'tracks')}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Tracks
            </button>
            <button
              type="button"
              onClick={() => handleLink('/', 'schedule')}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Schedule
            </button>
            <button
              type="button"
              onClick={() => handleLink('/admin')}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Admin Dashboard
            </button>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleLink('/register')}
                className="w-full rounded-lg bg-[#0A0B0F] px-4 py-3 text-sm font-medium text-white hover:bg-[#1E2433] cursor-pointer"
              >
                Register Now
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

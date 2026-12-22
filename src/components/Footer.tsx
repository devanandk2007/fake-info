import { EVENT_INFO } from '../shared/hackathon';
import type { AppRoute } from './Navbar';

interface FooterProps {
  onNavigate: (route: AppRoute, anchorId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="no-print border-t border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <p className="font-display text-base font-bold tracking-tight text-[#0A0B0F]">
            {EVENT_INFO.title}
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            {EVENT_INFO.venue} · {EVENT_INFO.campus}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-neutral-600">
          <a
            href="/register"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/register');
            }}
            className="hover:text-[#0A0B0F] transition-colors whitespace-nowrap"
          >
            Registration
          </a>
          <a
            href="#tracks"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/', 'tracks');
            }}
            className="hover:text-[#0A0B0F] transition-colors whitespace-nowrap"
          >
            Domains
          </a>
          <a
            href="#instructions"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/', 'instructions');
            }}
            className="hover:text-[#0A0B0F] transition-colors whitespace-nowrap"
          >
            Guidelines
          </a>
          <a
            href="/admin"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/admin');
            }}
            className="hover:text-[#0A0B0F] transition-colors whitespace-nowrap"
          >
            Admin
          </a>
        </div>
      </div>

      <div className="border-t border-neutral-100">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-4 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>© 2026 {EVENT_INFO.title}. All rights reserved.</span>
          <span>Organizer desk: {EVENT_INFO.contactEmail}</span>
        </div>
      </div>
    </footer>
  );
}

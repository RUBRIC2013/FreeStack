import React, { useEffect, useState } from 'react';
import { Bookmark, Home, Menu, X } from 'lucide-react';
import { FreeStackLogo } from '../illustrations/TocaStickers';
import { useSavedOffers } from '../../lib/saved/savedOffers';
import { prefetchRouteWithData } from '../../lib/router/routePrefetch';
import { trackFunnelEvent } from '../../lib/analytics/funnel';

interface SiteHeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

const NAV_ITEMS = [
  { label: 'Home', href: '/' },
  { label: 'Explore', href: '/explore' },
  { label: 'Categories', href: '/categories' },
  { label: 'Alternatives', href: '/alternatives' },
  { label: 'Compare', href: '/compare' },
  { label: 'Stacks', href: '/stacks' },
  { label: 'Learning', href: '/learning' },
  { label: 'Students', href: '/students' },
  { label: 'About', href: '/about' },
];

export function SiteHeader({ currentPath, onNavigate }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { savedCount } = useSavedOffers();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(href);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-paper/98 border-b border-midnight-mouth/8">
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 h-[52px] sm:h-[68px] flex items-center justify-between gap-2.5 sm:gap-5">
        {/* Zone 1: Brand mark */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 rounded-full min-h-[44px] sm:min-h-[38px] inline-flex items-center"
          aria-label="FreeStack Home"
        >
          <FreeStackLogo size="sm" />
        </a>

        {/* Zone 2: Desktop Navigation links */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-0.5 xl:gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentPath === item.href ||
              (item.href === '/categories' && currentPath.startsWith('/category/')) ||
              (item.href === '/alternatives' && currentPath.startsWith('/alternatives/')) ||
              (item.href === '/compare' && currentPath.startsWith('/compare/')) ||
              (item.href === '/stacks' && currentPath.startsWith('/stacks/')) ||
              (item.href === '/explore' && currentPath === '/search');
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.href)}
                onMouseEnter={() => prefetchRouteWithData(item.href)}
                onFocus={() => prefetchRouteWithData(item.href)}
                onPointerDown={() => prefetchRouteWithData(item.href)}
                aria-current={isActive ? 'page' : undefined}
                className={`font-[var(--font-wallop)] font-semibold text-[13px] xl:text-[13.5px] leading-none whitespace-nowrap shrink-0 px-2.5 xl:px-3 py-2 rounded-full inline-flex items-center gap-1.5 filter-pill ${
                  isActive
                    ? 'bg-midnight-mouth text-daylight'
                    : 'text-midnight-mouth/85 hover:text-midnight-mouth hover:bg-daylight'
                }`}
              >
                {item.href === '/' && <Home className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Saved Stack + Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <a
            href="/saved"
            data-testid="header-saved-link"
            onClick={(e) => handleLinkClick(e, '/saved')}
            onMouseEnter={() => prefetchRouteWithData('/saved')}
            onFocus={() => prefetchRouteWithData('/saved')}
            onPointerDown={() => prefetchRouteWithData('/saved')}
            aria-label={`Saved tools (${savedCount})`}
            className="inline-flex items-center justify-center gap-1 sm:gap-1.5 font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[13px] leading-none rounded-full px-2.5 sm:px-3.5 py-1.5 sm:py-2 min-h-[44px] sm:min-h-[38px] bg-daylight text-midnight-mouth hover:bg-sunshine-yellow spring-pill"
          >
            <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Saved</span>
            <span className="tabular-nums">({savedCount})</span>
          </a>

          <a
            href="https://github.com/aniketkolse/FreeStack"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="header-github-link"
            aria-label="Star FreeStack on GitHub"
            title="Star FreeStack on GitHub"
            onClick={() => trackFunnelEvent('github_click')}
            className="inline-flex items-center justify-center w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-daylight text-midnight-mouth hover:bg-sunshine-yellow spring-pill shrink-0"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-5 h-5 sm:w-6 sm:h-6"
              aria-hidden="true"
            >
              <path d="M12 0.297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385 0.6 0.113 0.82-0.258 0.82-0.577 0-0.285-0.01-1.04-0.015-2.04-3.338 0.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-0.744 0.084-0.729 0.084-0.729 1.205 0.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495 0.998 0.108-0.776 0.417-1.305 0.76-1.605-2.665-0.3-5.466-1.332-5.466-5.93 0-1.31 0.465-2.38 1.235-3.22-0.135-0.303-0.54-1.523 0.105-3.176 0 0 1.005-0.322 3.3 1.23 0.96-0.267 1.98-0.399 3-0.405 1.02 0.006 2.04 0.138 3 0.405 2.28-1.552 3.285-1.23 3.285-1.23 0.645 1.653 0.24 2.873 0.12 3.176 0.765 0.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92 0.42 0.36 0.81 1.096 0.81 2.22 0 1.606-0.015 2.896-0.015 3.286 0 0.315 0.21 0.69 0.825 0.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
            </svg>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-daylight text-midnight-mouth spring-pill cursor-pointer"
          >
            {mobileOpen ? <X className="w-4.5 h-4.5 sm:w-5 sm:h-5" /> : <Menu className="w-4.5 h-4.5 sm:w-5 sm:h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile Navigation"
          className="lg:hidden max-w-[1360px] mx-auto px-3 sm:px-6 pb-3 sm:pb-4 pt-1 drawer-enter"
        >
          <div className="bg-daylight rounded-[18px] sm:rounded-[22px] p-2.5 sm:p-4 flex flex-col gap-0.5 sm:gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive =
                currentPath === item.href ||
                (item.href === '/categories' && currentPath.startsWith('/category/')) ||
                (item.href === '/alternatives' && currentPath.startsWith('/alternatives/')) ||
                (item.href === '/compare' && currentPath.startsWith('/compare/')) ||
                (item.href === '/stacks' && currentPath.startsWith('/stacks/')) ||
                (item.href === '/explore' && currentPath === '/search');
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item.href)}
                  onPointerDown={() => prefetchRouteWithData(item.href)}
                  onFocus={() => prefetchRouteWithData(item.href)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`font-[var(--font-wallop)] font-semibold text-[14px] sm:text-[15px] text-midnight-mouth px-3 sm:px-3.5 py-2 sm:py-2.5 min-h-[44px] sm:min-h-[42px] flex items-center rounded-[12px] sm:rounded-[14px] ${
                    isActive ? 'bg-paper' : 'hover:bg-paper/60'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <a
              href="/saved"
              onClick={(e) => handleLinkClick(e, '/saved')}
              onPointerDown={() => prefetchRouteWithData('/saved')}
              className="font-[var(--font-wallop)] font-semibold text-[14px] sm:text-[15px] text-midnight-mouth px-3 sm:px-3.5 py-2 sm:py-2.5 min-h-[44px] sm:min-h-[42px] flex items-center justify-between rounded-[12px] sm:rounded-[14px] hover:bg-paper/60"
            >
              <span>Saved Tools</span>
              <span className="tabular-nums">({savedCount})</span>
            </a>
            <a
              href="/explore"
              onClick={(e) => handleLinkClick(e, '/explore')}
              onPointerDown={() => prefetchRouteWithData('/explore')}
              className="mt-1 sm:mt-1.5 inline-flex items-center justify-center bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[13.5px] sm:text-[14px] rounded-full px-4 sm:px-5 py-2 sm:py-2.5 min-h-[44px] sm:min-h-[42px]"
            >
              Browse Directory
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}

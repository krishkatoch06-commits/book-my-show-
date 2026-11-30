import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppView, User } from '../types.ts';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  user: User | null;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onLogout: () => void;
}

export function Navbar({
  activeView,
  onNavigate,
  user,
  onOpenAuth,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'home', label: 'Movies' },
    { id: 'cinemas', label: 'Cinemas' },
    { id: 'my-bookings', label: 'My Bookings' },
    { id: 'support', label: 'Support' },
    { id: 'admin', label: 'Admin' },
  ];

  const handleLinkClick = (id: AppView) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060913]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-500 rounded"
        >
          Cine<span className="text-rose-500">Book</span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => {
            const isActive =
              activeView === item.id ||
              (item.id === 'home' &&
                (activeView === 'movie-detail' || activeView === 'booking'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-0.5 bg-rose-500" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => handleLinkClick('profile')}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#131A2A] border border-white/10 text-slate-100 hover:border-rose-500/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[160px] truncate"
            >
              {user.name}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0B101D] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLinkClick(item.id)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                activeView === item.id
                  ? 'bg-rose-600/15 text-rose-400'
                  : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              {item.label}
            </button>
          ))}
          {user ? (
            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleLinkClick('profile')}
                className="px-3 py-2 text-sm text-slate-200 hover:text-white cursor-pointer"
              >
                Account Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="px-3 py-2 text-sm text-rose-400 hover:text-rose-300 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-white/10 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('register');
                }}
                className="flex-1 py-2.5 text-sm font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/5 cursor-pointer"
              >
                Create Account
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

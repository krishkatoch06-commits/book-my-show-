import React from 'react';
import { AppView } from '../types.ts';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onSelectCity: (city: string) => void;
  cities: string[];
}

export function Footer({ onNavigate, onSelectCity, cities }: FooterProps) {
  return (
    <footer className="border-t border-white/10 bg-[#050811] text-slate-400 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1">
            <div className="font-display text-xl font-extrabold text-white tracking-tight">
              Cine<span className="text-rose-500">Book</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Curated cinema ticketing across IMAX, Dolby Atmos, and boutique screens. Select live seats, manage bookings, and step right into the auditorium.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Explore</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Now Showing Movies
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('cinemas')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Cinemas &amp; Screens
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('my-bookings')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  My Bookings &amp; Passes
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Theater Admin Console
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Active Cities</h3>
            <ul className="space-y-2.5 text-sm">
              {(cities.length > 0
                ? cities.slice(0, 5)
                : ['Mumbai', 'Delhi NCR', 'Bengaluru', 'Pune', 'Hyderabad']
              ).map((c) => (
                <li key={c}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCity(c);
                      onNavigate('cinemas');
                    }}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {c}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">About &amp; Support</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('support')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  About CineBook
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('support')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contact &amp; Concierge
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('support')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Help &amp; Frequently Asked Questions
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} CineBook Entertainment. All rights reserved.</p>
          <p>Simulated checkout environment for academic demonstration.</p>
        </div>
      </div>
    </footer>
  );
}

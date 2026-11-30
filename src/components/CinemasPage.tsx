import React, { useMemo, useState } from 'react';
import { Building2, MapPin, Search, MonitorPlay } from 'lucide-react';
import { Cinema } from '../types.ts';

interface CinemasPageProps {
  cinemas: Cinema[];
  cities: string[];
  selectedCity: string;
  onSelectCity: (city: string) => void;
  onBrowseMovies: () => void;
}

export function CinemasPage({
  cinemas,
  cities,
  selectedCity,
  onSelectCity,
  onBrowseMovies,
}: CinemasPageProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cinemas.filter((c) => {
      if (selectedCity !== 'All' && c.city !== selectedCity) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.city.toLowerCase().includes(q) &&
        !c.address.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [cinemas, selectedCity, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            CineBook Cinemas &amp; Auditoriums
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Explore IMAX Laser, Dolby Atmos, and luxury screens across major cities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <MapPin className="w-4 h-4 text-rose-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedCity}
              onChange={(e) => onSelectCity(e.target.value)}
              aria-label="Filter cinemas by city"
              className="rounded-lg bg-[#0B101D] border border-white/10 pl-9 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500 cursor-pointer"
            >
              <option value="All">All Cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cinema or area..."
              className="rounded-lg bg-[#0B101D] border border-white/10 pl-9 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl bg-[#0B101D] border border-white/10 p-10 text-center">
          <p className="text-base text-slate-200 font-medium">
            No cinemas found matching your selection.
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCity('All');
              setSearch('');
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-rose-600 text-xs font-semibold text-white cursor-pointer"
          >
            Show All Cinemas
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((cinema) => (
            <div
              key={cinema.id}
              className="rounded-xl bg-[#0B101D] border border-white/10 p-6 flex flex-col justify-between space-y-5"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-rose-400">
                      {cinema.city}
                    </div>
                    <h2 className="mt-1 font-display text-xl font-bold text-white">
                      {cinema.name}
                    </h2>
                  </div>
                  <Building2 className="w-5 h-5 text-slate-500 shrink-0" />
                </div>

                <p className="mt-2 text-sm text-slate-400">{cinema.address}</p>

                <div className="mt-4 text-xs text-slate-300">
                  {cinema.facilities.join(' · ')}
                </div>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-white/10">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Screens &amp; Seat Pricing
                </div>
                {cinema.screens.map((scr) => (
                  <div
                    key={scr.id}
                    className="rounded-lg bg-[#131A2A] border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-2 font-semibold text-white">
                      <MonitorPlay className="w-4 h-4 text-rose-400" />
                      {scr.name}
                    </span>
                    <span className="font-mono text-slate-300 tabular-nums">
                      Silver ₹{scr.silverPrice} · Gold ₹{scr.goldPrice} · Platinum ₹{scr.platinumPrice}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={onBrowseMovies}
                className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                Browse Movies Playing Here
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

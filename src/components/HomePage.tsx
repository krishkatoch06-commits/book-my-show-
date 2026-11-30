import React, { useMemo } from 'react';
import {
  MapPin,
  Search,
  Star,
  Clock,
  ArrowRight,
  SlidersHorizontal,
  Building2,
} from 'lucide-react';
import { Cinema, Movie } from '../types.ts';
import { MoviePoster } from './MoviePoster.tsx';

interface HomePageProps {
  movies: Movie[];
  cinemas: Cinema[];
  cities: string[];
  selectedCity: string;
  onSelectCity: (city: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedGenre: string;
  onGenreChange: (g: string) => void;
  selectedLanguage: string;
  onLanguageChange: (l: string) => void;
  sortBy: 'popularity' | 'rating' | 'release_date';
  onSortChange: (s: 'popularity' | 'rating' | 'release_date') => void;
  loading: boolean;
  onOpenMovie: (movie: Movie) => void;
  onBookMovie: (movie: Movie) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  isAuthenticated: boolean;
}

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

export function HomePage({
  movies,
  cinemas,
  cities,
  selectedCity,
  onSelectCity,
  searchQuery,
  onSearchChange,
  selectedGenre,
  onGenreChange,
  selectedLanguage,
  onLanguageChange,
  sortBy,
  onSortChange,
  loading,
  onOpenMovie,
  onBookMovie,
  onOpenAuth,
  isAuthenticated,
}: HomePageProps) {
  const featuredMovie = useMemo(
    () =>
      movies.find((m) => m.isFeatured) ||
      movies.find((m) => m.status === 'now_showing') ||
      movies[0],
    [movies]
  );

  const genres = useMemo(() => {
    const set = new Set(movies.map((m) => m.genre));
    return ['All', ...Array.from(set).sort()];
  }, [movies]);

  const languages = useMemo(() => {
    const set = new Set(movies.map((m) => m.language));
    return ['All', ...Array.from(set).sort()];
  }, [movies]);

  const filteredMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = movies.filter((m) => {
      if (
        q &&
        !m.title.toLowerCase().includes(q) &&
        !m.genre.toLowerCase().includes(q) &&
        !m.language.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (selectedGenre !== 'All' && m.genre !== selectedGenre) return false;
      if (selectedLanguage !== 'All' && m.language !== selectedLanguage) return false;
      return true;
    });

    list = [...list];
    if (sortBy === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'release_date') {
      list.sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    } else {
      list.sort((a, b) => b.popularityScore - a.popularityScore);
    }
    return list;
  }, [movies, searchQuery, selectedGenre, selectedLanguage, sortBy]);

  const nowShowing = useMemo(
    () => filteredMovies.filter((m) => m.status === 'now_showing'),
    [filteredMovies]
  );

  const recommended = useMemo(
    () => movies.filter((m) => m.isRecommended && m.status === 'now_showing'),
    [movies]
  );

  const upcoming = useMemo(
    () => filteredMovies.filter((m) => m.status === 'upcoming'),
    [filteredMovies]
  );

  const matchingCinemas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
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
  }, [cinemas, selectedCity, searchQuery]);

  return (
    <div>
      {/* Hero Promotional Movie Banner */}
      {featuredMovie && (
        <section className="relative overflow-hidden border-b border-white/10 bg-[#060913]">
          <div className="relative h-[460px] sm:h-[520px] max-w-7xl mx-auto">
            <img
              src={featuredMovie.bannerUrl}
              alt={`${featuredMovie.title} promotional scene`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#060913] via-[#060913]/85 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060913] via-transparent to-[#060913]/40" />

            <div className="relative z-10 h-full flex flex-col justify-end sm:justify-center px-4 sm:px-6 lg:px-8 pb-10 sm:pb-0 max-w-2xl">
              <div className="flex items-center gap-2.5 text-xs font-medium text-rose-400 mb-3">
                <span>Featured Premiere</span>
                <span aria-hidden="true">·</span>
                <span>{featuredMovie.certificate}</span>
                <span aria-hidden="true">·</span>
                <span>{featuredMovie.language}</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight headline-balance leading-[1.08]">
                {featuredMovie.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-300 tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <Star className="w-4 h-4 text-rose-500 fill-rose-500" />
                  {featuredMovie.rating.toFixed(1)}/10
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span>{featuredMovie.genre}</span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-400" />
                  {formatDuration(featuredMovie.durationMins)}
                </span>
              </div>

              <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed line-clamp-3 max-w-xl">
                {featuredMovie.description}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onBookMovie(featuredMovie)}
                  className="px-6 py-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  Book Tickets
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenMovie(featuredMovie)}
                  className="px-5 py-3 rounded-lg bg-[#131A2A]/90 border border-white/15 hover:border-white/30 text-sm font-semibold text-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Movie Details
                </button>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className="px-4 py-3 text-sm font-medium text-slate-300 hover:text-white underline-offset-4 hover:underline cursor-pointer"
                  >
                    Create Free Account
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Location, Search & Filter Control Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-20">
        <div className="rounded-xl bg-[#0B101D] border border-white/10 p-4 shadow-xl">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            {/* City Selector */}
            <div className="md:col-span-3 relative">
              <MapPin className="w-4 h-4 text-rose-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Select city"
                value={selectedCity}
                onChange={(e) => onSelectCity(e.target.value)}
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 pl-10 pr-4 py-2.5 text-sm font-medium text-white focus:outline-none focus:border-rose-500 cursor-pointer"
              >
                <option value="All">All Cities</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search movies, genres, or cinemas..."
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
              />
            </div>

            {/* Language Filter */}
            <div className="md:col-span-2">
              <select
                aria-label="Filter by language"
                value={selectedLanguage}
                onChange={(e) => onLanguageChange(e.target.value)}
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-rose-500 cursor-pointer"
              >
                {languages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang === 'All' ? 'All Languages' : lang}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort By */}
            <div className="md:col-span-2 relative">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Sort movies"
                value={sortBy}
                onChange={(e) =>
                  onSortChange(
                    e.target.value as 'popularity' | 'rating' | 'release_date'
                  )
                }
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 pl-9 pr-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-rose-500 cursor-pointer"
              >
                <option value="popularity">Popular</option>
                <option value="rating">Top Rated</option>
                <option value="release_date">Newest</option>
              </select>
            </div>
          </div>

          {/* Genre Filter Segmented Tabs */}
          <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2 overflow-x-auto pb-1">
            {genres.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onGenreChange(g)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedGenre === g
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#131A2A] text-slate-400 hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Catalog Sections */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 space-y-16">
        {/* 1. Now Showing */}
        <section>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Now Showing
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {selectedCity === 'All'
                  ? 'Playing across all CineBook theaters'
                  : `Currently playing in ${selectedCity}`}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {nowShowing.length} {nowShowing.length === 1 ? 'film' : 'films'}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="rounded-xl bg-[#0B101D] border border-white/10 overflow-hidden animate-pulse"
                >
                  <div className="aspect-[3/4] bg-slate-800/60" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-5 w-3/4 bg-slate-800 rounded" />
                    <div className="h-3.5 w-1/2 bg-slate-800 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : nowShowing.length === 0 ? (
            <div className="rounded-xl bg-[#0B101D] border border-white/10 p-10 text-center">
              <p className="text-base font-medium text-slate-200">
                No movies match your active filters.
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Try clearing the search query or switching back to all genres and languages.
              </p>
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onGenreChange('All');
                  onLanguageChange('All');
                }}
                className="mt-4 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {nowShowing.map((movie) => (
                <article
                  key={movie.id}
                  className="group rounded-xl bg-[#0B101D] border border-white/10 overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-1 hover:border-white/20"
                >
                  <button
                    type="button"
                    onClick={() => onOpenMovie(movie)}
                    className="relative aspect-[3/4] w-full overflow-hidden bg-[#111827] text-left cursor-pointer"
                  >
                    <MoviePoster
                      posterUrl={movie.posterUrl}
                      title={movie.title}
                      genre={movie.genre}
                      className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0B101D] via-[#0B101D]/60 to-transparent" />
                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs text-white tabular-nums">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Star className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                        {movie.rating.toFixed(1)}
                      </span>
                      <span className="text-slate-300">{movie.certificate}</span>
                    </div>
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenMovie(movie)}
                        className="text-left font-display text-lg font-bold text-white group-hover:text-rose-400 transition-colors line-clamp-1 cursor-pointer"
                      >
                        {movie.title}
                      </button>
                      <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-400">
                        <span>{movie.genre}</span>
                        <span aria-hidden="true">·</span>
                        <span>{movie.language}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatDuration(movie.durationMins)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenMovie(movie)}
                        className="text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => onBookMovie(movie)}
                        className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Book Tickets
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* 2. Recommended Movies */}
        {recommended.length > 0 && !searchQuery && selectedGenre === 'All' && (
          <section>
            <div className="mb-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Recommended For You
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Audience favorites with top critic ratings this week
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {recommended.slice(0, 4).map((movie) => (
                <article
                  key={`rec-${movie.id}`}
                  onClick={() => onOpenMovie(movie)}
                  className="group rounded-xl bg-[#111827]/70 border border-white/10 p-3 flex items-center gap-4 hover:border-rose-500/40 transition-colors cursor-pointer"
                >
                  <div className="w-20 aspect-[3/4] rounded-lg overflow-hidden shrink-0 bg-[#0B101D]">
                    <MoviePoster
                      posterUrl={movie.posterUrl}
                      title={movie.title}
                      genre={movie.genre}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-rose-400 font-medium">
                      {movie.genre}
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-bold text-white truncate group-hover:text-rose-400 transition-colors">
                      {movie.title}
                    </h3>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-400 tabular-nums">
                      <span className="inline-flex items-center gap-1 text-slate-200 font-semibold">
                        <Star className="w-3 h-3 text-rose-500 fill-rose-500" />
                        {movie.rating.toFixed(1)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{movie.language}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 3. Upcoming Movies */}
        {upcoming.length > 0 && (
          <section>
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  Upcoming Releases
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Arriving soon across CineBook IMAX &amp; Dolby Atmos screens
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {upcoming.map((movie) => (
                <article
                  key={movie.id}
                  onClick={() => onOpenMovie(movie)}
                  className="group rounded-xl bg-[#0B101D] border border-white/10 overflow-hidden flex flex-col sm:flex-row hover:border-white/25 transition-colors cursor-pointer"
                >
                  <div className="sm:w-44 aspect-[3/4] shrink-0 bg-[#111827]">
                    <MoviePoster
                      posterUrl={movie.posterUrl}
                      title={movie.title}
                      genre={movie.genre}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="p-5 flex flex-col justify-between flex-1">
                    <div>
                      <div className="text-xs font-mono text-rose-400 tabular-nums">
                        Releasing {movie.releaseDate}
                      </div>
                      <h3 className="mt-1.5 font-display text-xl font-bold text-white group-hover:text-rose-400 transition-colors">
                        {movie.title}
                      </h3>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                        <span>{movie.genre}</span>
                        <span aria-hidden="true">·</span>
                        <span>{movie.language}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDuration(movie.durationMins)}</span>
                      </div>
                      <p className="mt-3 text-sm text-slate-300 line-clamp-3 leading-relaxed">
                        {movie.description}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                      <span className="text-slate-400">
                        Certificate: {movie.certificate}
                      </span>
                      <span className="text-rose-400 font-semibold inline-flex items-center gap-1">
                        Preview Details <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 4. Cinemas Snapshot */}
        {matchingCinemas.length > 0 && (
          <section>
            <div className="mb-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Featured Cinemas{selectedCity !== 'All' ? ` in ${selectedCity}` : ''}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Laser projection, Dolby Atmos acoustics, and recliner seating
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {matchingCinemas.slice(0, 6).map((cinema) => (
                <div
                  key={cinema.id}
                  className="rounded-xl bg-[#0B101D] border border-white/10 p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-base font-bold text-white">
                        {cinema.name}
                      </h3>
                      <Building2 className="w-4 h-4 text-rose-500 shrink-0 mt-1" />
                    </div>
                    <div className="mt-1 text-xs text-rose-400 font-medium">
                      {cinema.city}
                    </div>
                    <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                      {cinema.address}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                    <span>{cinema.screens.length} Auditorium(s)</span>
                    <span className="text-slate-400 truncate max-w-[160px]">
                      {cinema.facilities.slice(0, 2).join(' · ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

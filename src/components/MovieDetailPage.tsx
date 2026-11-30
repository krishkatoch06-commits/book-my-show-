import React from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Star,
  Ticket,
  Users,
} from 'lucide-react';
import { Movie } from '../types.ts';
import { MoviePoster } from './MoviePoster.tsx';

interface MovieDetailPageProps {
  movie: Movie;
  onBack: () => void;
  onBookTickets: (movie: Movie) => void;
}

export function MovieDetailPage({
  movie,
  onBack,
  onBookTickets,
}: MovieDetailPageProps) {
  const hours = Math.floor(movie.durationMins / 60);
  const mins = movie.durationMins % 60;
  const cast = movie.castCrew.filter((c) => c.type === 'Cast');
  const crew = movie.castCrew.filter((c) => c.type === 'Crew');

  return (
    <div className="pb-16">
      {/* Backdrop Hero */}
      <section className="relative border-b border-white/10 bg-[#060913]">
        <div className="absolute inset-0 overflow-hidden">
          <img
            src={movie.bannerUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-30 blur-sm scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060913] via-[#060913]/85 to-[#060913]/60" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white mb-8 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Movies
          </button>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-4 lg:col-span-3">
              <div className="rounded-xl overflow-hidden border border-white/15 bg-[#0B101D] aspect-[3/4] shadow-2xl">
                <MoviePoster
                  posterUrl={movie.posterUrl}
                  title={movie.title}
                  genre={movie.genre}
                  className="w-full h-full"
                />
              </div>
            </div>

            <div className="md:col-span-8 lg:col-span-9 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-rose-400">
                <span>
                  {movie.status === 'now_showing' ? 'Now Showing' : 'Upcoming Release'}
                </span>
                <span aria-hidden="true">·</span>
                <span>Certificate {movie.certificate}</span>
                <span aria-hidden="true">·</span>
                <span>{movie.language}</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-white tracking-tight headline-balance">
                {movie.title}
              </h1>

              <div className="flex flex-wrap items-center gap-5 text-sm text-slate-200 tabular-nums">
                <div className="inline-flex items-center gap-2">
                  <Star className="w-5 h-5 text-rose-500 fill-rose-500" />
                  <span className="font-bold text-lg text-white">
                    {movie.rating.toFixed(1)}
                  </span>
                  <span className="text-slate-400">
                    / 10 ({movie.votesCount.toLocaleString()} votes)
                  </span>
                </div>
                <span aria-hidden="true" className="text-slate-600">
                  |
                </span>
                <div className="inline-flex items-center gap-2 text-slate-300">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span>
                    {hours}h {mins}m
                  </span>
                </div>
                <span aria-hidden="true" className="text-slate-600">
                  |
                </span>
                <div className="inline-flex items-center gap-2 text-slate-300">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span>Release: {movie.releaseDate}</span>
                </div>
              </div>

              <div className="text-sm text-slate-300">
                <span className="text-slate-400">Genre:</span>{' '}
                <span className="font-medium text-white">{movie.genre}</span>
                <span className="mx-2 text-slate-600">·</span>
                <span className="text-slate-400">Language:</span>{' '}
                <span className="font-medium text-white">{movie.language}</span>
              </div>

              <div className="pt-2">
                <h2 className="text-sm font-semibold text-white mb-2">
                  Synopsis
                </h2>
                <p className="text-base text-slate-300 leading-relaxed max-w-3xl">
                  {movie.description}
                </p>
              </div>

              <div className="pt-4">
                {movie.status === 'now_showing' ? (
                  <button
                    type="button"
                    onClick={() => onBookTickets(movie)}
                    className="px-7 py-3.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white inline-flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Ticket className="w-4 h-4" />
                    Book Tickets
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-3 rounded-lg border border-white/15 bg-[#131A2A] px-5 py-3 text-sm text-slate-200">
                    <Calendar className="w-4 h-4 text-rose-400" />
                    Advance booking opens closer to {movie.releaseDate}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cast & Crew */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex items-center gap-2.5 mb-6">
          <Users className="w-5 h-5 text-rose-500" />
          <h2 className="font-display text-2xl font-bold text-white">
            Cast &amp; Crew
          </h2>
        </div>

        {movie.castCrew.length === 0 ? (
          <p className="text-sm text-slate-400">
            Cast and crew details will be announced soon.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Principal Cast
              </h3>
              <div className="divide-y divide-white/10 rounded-xl bg-[#0B101D] border border-white/10">
                {(cast.length > 0 ? cast : movie.castCrew).map((person, idx) => (
                  <div
                    key={`${person.name}-${idx}`}
                    className="px-4 py-3.5 flex items-center justify-between gap-4"
                  >
                    <span className="font-medium text-white text-sm">
                      {person.name}
                    </span>
                    <span className="text-xs text-slate-400">{person.role}</span>
                  </div>
                ))}
              </div>
            </div>

            {crew.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Creative Crew
                </h3>
                <div className="divide-y divide-white/10 rounded-xl bg-[#0B101D] border border-white/10">
                  {crew.map((person, idx) => (
                    <div
                      key={`${person.name}-${idx}`}
                      className="px-4 py-3.5 flex items-center justify-between gap-4"
                    >
                      <span className="font-medium text-white text-sm">
                        {person.name}
                      </span>
                      <span className="text-xs text-slate-400">{person.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

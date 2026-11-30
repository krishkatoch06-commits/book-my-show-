import React, { useState } from 'react';
import { Film } from 'lucide-react';

interface MoviePosterProps {
  posterUrl: string;
  title: string;
  genre?: string;
  className?: string;
}

function EditorialSvgPoster({
  variant,
  title,
  genre,
  className = '',
}: {
  variant: string;
  title: string;
  genre?: string;
  className?: string;
}) {
  if (variant === 'svg:midnight-frequency') {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-b from-[#0C152B] via-[#0B101D] to-[#1A0D18] flex flex-col justify-between p-5 select-none ${className}`}
      >
        <svg
          viewBox="0 0 300 400"
          className="absolute inset-0 w-full h-full opacity-85"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="mf-glow" cx="50%" cy="42%" r="48%">
              <stop offset="0%" stopColor="#E11D48" stopOpacity="0.45" />
              <stop offset="65%" stopColor="#1E293B" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#060913" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="400" fill="url(#mf-glow)" />
          {[36, 62, 88, 114, 140].map((r, i) => (
            <circle
              key={r}
              cx="150"
              cy="170"
              r={r}
              fill="none"
              stroke={i % 2 === 0 ? '#FB7185' : '#64748B'}
              strokeOpacity={0.28 - i * 0.04}
              strokeWidth="1.2"
              strokeDasharray={i === 2 ? '4 6' : undefined}
            />
          ))}
          <path
            d="M25 290 L80 230 L125 270 L180 205 L230 255 L280 220 L300 400 L0 400 Z"
            fill="#070B14"
            opacity="0.92"
          />
          <line x1="150" y1="115" x2="150" y2="235" stroke="#F43F5E" strokeWidth="2" />
          <circle cx="150" cy="115" r="4" fill="#F43F5E" />
        </svg>
        <div className="relative z-10 text-[11px] font-mono tracking-widest text-rose-300/80">
          SHORTWAVE 104.8 MHZ
        </div>
        <div className="relative z-10">
          <div className="text-[11px] text-slate-400 mb-1">{genre || 'Mystery'}</div>
          <div className="font-display text-xl font-bold text-white leading-tight">
            {title}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'svg:meridian-zero') {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#081226] via-[#0A0F1C] to-[#1D0B14] flex flex-col justify-between p-5 select-none ${className}`}
      >
        <svg
          viewBox="0 0 300 400"
          className="absolute inset-0 w-full h-full opacity-85"
          aria-hidden="true"
        >
          <circle cx="150" cy="175" r="95" fill="none" stroke="#334155" strokeWidth="1" />
          <ellipse cx="150" cy="175" rx="95" ry="34" fill="none" stroke="#475569" strokeWidth="1" />
          <ellipse cx="150" cy="175" rx="44" ry="95" fill="none" stroke="#475569" strokeWidth="1" />
          <line x1="20" y1="175" x2="280" y2="175" stroke="#E11D48" strokeWidth="1.5" strokeOpacity="0.8" />
          <circle cx="195" cy="175" r="6" fill="#E11D48" />
          <circle cx="195" cy="175" r="14" fill="none" stroke="#FB7185" strokeWidth="1" strokeOpacity="0.5" />
        </svg>
        <div className="relative z-10 text-[11px] font-mono tracking-widest text-slate-400">
          00° 00&apos; 00&quot; N
        </div>
        <div className="relative z-10">
          <div className="text-[11px] text-rose-400 mb-1">{genre || 'Thriller'}</div>
          <div className="font-display text-xl font-bold text-white leading-tight">
            {title}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'svg:saffron-silk') {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-b from-[#1F1209] via-[#130D14] to-[#080B14] flex flex-col justify-between p-5 select-none ${className}`}
      >
        <svg
          viewBox="0 0 300 400"
          className="absolute inset-0 w-full h-full opacity-80"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ss-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#E11D48" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#0F172A" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <path
            d="M0 130 Q 150 60 300 140 L 300 220 Q 150 145 0 215 Z"
            fill="url(#ss-gold)"
          />
          <path
            d="M0 190 Q 150 265 300 185 L 300 250 Q 150 325 0 255 Z"
            fill="#F59E0B"
            opacity="0.16"
          />
          <circle cx="150" cy="145" r="46" fill="none" stroke="#FBBF24" strokeOpacity="0.35" strokeWidth="1" />
        </svg>
        <div className="relative z-10 text-[11px] font-mono tracking-widest text-amber-300/80">
          HERITAGE ARCHIVE
        </div>
        <div className="relative z-10">
          <div className="text-[11px] text-amber-300/80 mb-1">{genre || 'Drama'}</div>
          <div className="font-display text-xl font-bold text-white leading-tight">
            {title}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#111827] via-[#0B101D] to-[#1E1018] flex flex-col justify-between p-5 select-none ${className}`}
    >
      <div className="flex items-center justify-between text-slate-500">
        <Film className="w-5 h-5 text-rose-500/80" />
        <span className="text-[11px] font-mono">{genre || 'Feature Film'}</span>
      </div>
      <div>
        <div className="font-display text-xl font-bold text-white leading-tight">
          {title}
        </div>
      </div>
    </div>
  );
}

export function MoviePoster({ posterUrl, title, genre, className = '' }: MoviePosterProps) {
  const [imgError, setImgError] = useState(false);

  if (!posterUrl || posterUrl.startsWith('svg:') || imgError) {
    return (
      <EditorialSvgPoster
        variant={posterUrl}
        title={title}
        genre={genre}
        className={className}
      />
    );
  }

  return (
    <img
      src={posterUrl}
      alt={`${title} movie poster`}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`object-cover ${className}`}
    />
  );
}

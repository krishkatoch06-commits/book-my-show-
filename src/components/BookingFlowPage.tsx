import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  Loader2,
  MapPin,
  ShieldCheck,
  Smartphone,
  Building,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { BookingRecord, Movie, SeatItem, ShowItem } from '../types.ts';
import { MoviePoster } from './MoviePoster.tsx';

interface BookingFlowPageProps {
  movie: Movie;
  cities: string[];
  initialCity: string;
  onBack: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onBookingComplete: (booking: BookingRecord) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onGoToMyBookings: () => void;
}

function getNextDates(count = 5): Array<{ date: string; dayLabel: string; numLabel: string }> {
  const days: Array<{ date: string; dayLabel: string; numLabel: string }> = [];
  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const dayLabel =
      i === 0
        ? 'Today'
        : i === 1
          ? 'Tomorrow'
          : d.toLocaleDateString('en-US', { weekday: 'short' });
    const numLabel = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    days.push({ date: iso, dayLabel, numLabel });
  }
  return days;
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function downloadDigitalTicket(booking: BookingRecord) {
  const seatList = escapeHtml(
    booking.seats.map((s) => `${s.seatCode} (${s.category})`).join(', ')
  );
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>CineBook Ticket - ${escapeHtml(booking.bookingRef)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #060913; color: #f8fafc; padding: 32px; }
  .pass { max-width: 560px; margin: 0 auto; background: #0B101D; border: 1px solid #1e293b; border-radius: 16px; padding: 28px; }
  .brand { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
  .brand span { color: #e11d48; }
  .ref { font-family: monospace; color: #fb7185; font-size: 14px; margin-top: 4px; }
  .title { font-size: 24px; font-weight: 700; margin: 20px 0 6px; }
  .meta { color: #94a3b8; font-size: 14px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 22px; padding-top: 18px; border-top: 1px dashed #334155; }
  .label { font-size: 11px; text-transform: uppercase; color: #64748b; }
  .val { font-size: 15px; font-weight: 600; margin-top: 4px; }
  .total { margin-top: 22px; padding-top: 16px; border-top: 1px solid #1e293b; display: flex; justify-content: space-between; font-size: 16px; font-weight: 700; }
  .note { margin-top: 18px; font-size: 12px; color: #94a3b8; }
</style>
</head>
<body>
  <div class="pass">
    <div class="brand">Cine<span>Book</span> Digital Pass</div>
    <div class="ref">Booking ID: ${escapeHtml(booking.bookingRef)}</div>
    <div class="title">${escapeHtml(booking.movieTitle)}</div>
    <div class="meta">${escapeHtml(booking.movieCertificate)} · ${escapeHtml(booking.language)} · ${escapeHtml(booking.format)}</div>
    <div class="grid">
      <div><div class="label">Cinema</div><div class="val">${escapeHtml(booking.cinemaName)}</div></div>
      <div><div class="label">City &amp; Screen</div><div class="val">${escapeHtml(booking.cinemaCity)} · ${escapeHtml(booking.screenName)}</div></div>
      <div><div class="label">Date &amp; Time</div><div class="val">${escapeHtml(booking.showDate)} at ${escapeHtml(booking.showTime)}</div></div>
      <div><div class="label">Seats</div><div class="val">${seatList}</div></div>
      <div><div class="label">Guest</div><div class="val">${escapeHtml(booking.customerName)}</div></div>
      <div><div class="label">Payment</div><div class="val">${escapeHtml(booking.payment?.paymentMethod || 'Simulated')} (${escapeHtml(booking.payment?.transactionRef || 'N/A')})</div></div>
    </div>
    <div class="total"><span>Total Paid (Simulated)</span><span>₹${booking.totalAmount}</span></div>
    <div class="note">Present this digital pass at the cinema entrance. Simulated payment confirmation for CineBook demonstration.</div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `CineBook-Ticket-${booking.bookingRef}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function BookingFlowPage({
  movie,
  cities,
  initialCity,
  onBack,
  onOpenAuth,
  onBookingComplete,
  onNotify,
  onGoToMyBookings,
}: BookingFlowPageProps) {
  const { user, apiFetch } = useAuth();
  const dateOptions = useMemo(() => getNextDates(5), []);

  const [step, setStep] = useState<'showtime' | 'seats' | 'payment' | 'confirmed'>(
    'showtime'
  );
  const [selectedCity, setSelectedCity] = useState(
    initialCity === 'All' ? cities[0] || 'Mumbai' : initialCity
  );
  const [selectedDate, setSelectedDate] = useState(dateOptions[0].date);
  const [shows, setShows] = useState<ShowItem[]>([]);
  const [loadingShows, setLoadingShows] = useState(true);

  const [selectedShow, setSelectedShow] = useState<ShowItem | null>(null);
  const [seats, setSeats] = useState<SeatItem[]>([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [selectedSeatIds, setSelectedSeatIds] = useState<number[]>([]);

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [paymentMethod, setPaymentMethod] = useState<
    'Simulated UPI' | 'Simulated Card' | 'Simulated NetBanking'
  >('Simulated UPI');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(
    null
  );

  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!customerEmail) setCustomerEmail(user.email);
    }
  }, [user, customerName, customerEmail]);

  useEffect(() => {
    let active = true;
    const loadShows = async () => {
      setLoadingShows(true);
      try {
        const params = new URLSearchParams({
          movieId: String(movie.id),
          city: selectedCity,
          date: selectedDate,
        });
        const res = await fetch(`/api/shows?${params.toString()}`);
        const data = await res.json();
        if (active && res.ok) {
          setShows(data.shows || []);
        }
      } catch (err) {
        console.error('Load shows error:', err);
      } finally {
        if (active) setLoadingShows(false);
      }
    };
    loadShows();
    return () => {
      active = false;
    };
  }, [movie.id, selectedCity, selectedDate]);

  const cinemasGrouped = useMemo(() => {
    const map = new Map<
      number,
      {
        cinemaId: number;
        cinemaName: string;
        cinemaAddress: string;
        facilities: string[];
        shows: ShowItem[];
      }
    >();
    for (const sh of shows) {
      if (!map.has(sh.cinemaId)) {
        map.set(sh.cinemaId, {
          cinemaId: sh.cinemaId,
          cinemaName: sh.cinemaName,
          cinemaAddress: sh.cinemaAddress,
          facilities: sh.cinemaFacilities || [],
          shows: [],
        });
      }
      map.get(sh.cinemaId)!.shows.push(sh);
    }
    return Array.from(map.values());
  }, [shows]);

  const handleSelectShow = async (show: ShowItem) => {
    setSelectedShow(show);
    setSelectedSeatIds([]);
    setStep('seats');
    setLoadingSeats(true);
    try {
      const res = await fetch(`/api/shows/${show.id}/seats`);
      const data = await res.json();
      if (!res.ok) {
        onNotify('error', data.error || 'Could not load seats.');
        setStep('showtime');
        return;
      }
      setSeats(data.seats || []);
    } catch {
      onNotify('error', 'Network error while loading seats.');
      setStep('showtime');
    } finally {
      setLoadingSeats(false);
    }
  };

  const toggleSeat = (seat: SeatItem) => {
    if (seat.status !== 'available') return;
    setSelectedSeatIds((prev) => {
      if (prev.includes(seat.id)) {
        return prev.filter((id) => id !== seat.id);
      }
      if (prev.length >= 10) {
        onNotify('error', 'Maximum 10 seats can be booked in a single transaction.');
        return prev;
      }
      return [...prev, seat.id];
    });
  };

  const selectedSeats = useMemo(
    () => seats.filter((s) => selectedSeatIds.includes(s.id)),
    [seats, selectedSeatIds]
  );

  const subtotal = useMemo(
    () => selectedSeats.reduce((sum, s) => sum + s.price, 0),
    [selectedSeats]
  );
  const convenienceFee = selectedSeats.length * 35;
  const grandTotal = subtotal + convenienceFee;

  // Group seats by category then row for clean cinema seating sections
  const seatingSections = useMemo(() => {
    const categories: Array<'Silver' | 'Gold' | 'Platinum'> = [
      'Silver',
      'Gold',
      'Platinum',
    ];
    return categories
      .map((cat) => {
        const catSeats = seats.filter((s) => s.category === cat);
        const rowMap = new Map<string, SeatItem[]>();
        for (const st of catSeats) {
          if (!rowMap.has(st.rowLabel)) rowMap.set(st.rowLabel, []);
          rowMap.get(st.rowLabel)!.push(st);
        }
        const rows = Array.from(rowMap.entries()).map(([rowLabel, items]) => ({
          rowLabel,
          items: items.sort((a, b) => a.seatNumber - b.seatNumber),
        }));
        return {
          category: cat,
          price: catSeats[0]?.price ?? 0,
          rows,
        };
      })
      .filter((sec) => sec.rows.length > 0);
  }, [seats]);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth('login');
      onNotify('error', 'Please sign in to complete your ticket booking.');
      return;
    }
    if (!selectedShow || selectedSeats.length === 0) return;

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          showId: selectedShow.id,
          seatIds: selectedSeatIds,
          paymentMethod,
          customerName,
          customerEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify('error', data.error || 'Booking failed.');
        if (res.status === 409) {
          // Refresh seat map immediately if seats were taken concurrently
          const refreshRes = await fetch(`/api/shows/${selectedShow.id}/seats`);
          if (refreshRes.ok) {
            const refreshData = await refreshRes.json();
            setSeats(refreshData.seats || []);
            setSelectedSeatIds([]);
          }
          setStep('seats');
        }
        return;
      }

      setConfirmedBooking(data.booking);
      setStep('confirmed');
      onBookingComplete(data.booking);
      onNotify('success', `Booking ${data.booking.bookingRef} confirmed!`);
    } catch {
      onNotify('error', 'Failed to process booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Booking Header & Stepper */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              if (step === 'seats') setStep('showtime');
              else if (step === 'payment') setStep('seats');
              else onBack();
            }}
            className="p-2 rounded-lg bg-[#131A2A] border border-white/10 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              {movie.title}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {movie.certificate} · {movie.genre} · {movie.language}
            </p>
          </div>
        </div>

        {/* Step Indicator */}
        <ol className="flex items-center gap-2 text-xs font-semibold">
          {[
            { id: 'showtime', label: '1. Showtime' },
            { id: 'seats', label: '2. Seats' },
            { id: 'payment', label: '3. Payment' },
            { id: 'confirmed', label: '4. Ticket' },
          ].map((item, index) => {
            const order = ['showtime', 'seats', 'payment', 'confirmed'];
            const currentIdx = order.indexOf(step);
            const active = item.id === step;
            const done = index < currentIdx;
            return (
              <li
                key={item.id}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
                  active
                    ? 'bg-rose-600 text-white'
                    : done
                      ? 'bg-[#131A2A] text-emerald-400 border border-emerald-500/30'
                      : 'bg-[#0B101D] text-slate-500 border border-white/10'
                }`}
              >
                {item.label}
              </li>
            );
          })}
        </ol>
      </div>

      {/* STEP 1: City, Date, Cinema & Showtime */}
      {step === 'showtime' && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-400 mb-2">
                Select City
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-rose-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="w-full rounded-lg bg-[#0B101D] border border-white/10 pl-10 pr-4 py-2.5 text-sm font-medium text-white focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="md:col-span-8">
              <label className="block text-xs font-semibold text-slate-400 mb-2">
                Select Date
              </label>
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {dateOptions.map((d) => (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => setSelectedDate(d.date)}
                    className={`px-4 py-2 rounded-lg border text-left shrink-0 transition-colors cursor-pointer ${
                      selectedDate === d.date
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : 'bg-[#0B101D] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-[11px] opacity-80">{d.dayLabel}</div>
                    <div className="text-sm font-semibold tabular-nums">
                      {d.numLabel}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loadingShows ? (
            <div className="py-16 flex flex-col items-center justify-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-rose-500 mb-3" />
              <p className="text-sm">Loading cinema showtimes...</p>
            </div>
          ) : cinemasGrouped.length === 0 ? (
            <div className="rounded-xl bg-[#0B101D] border border-white/10 p-10 text-center">
              <Calendar className="w-8 h-8 text-slate-500 mx-auto mb-3" />
              <h3 className="font-display text-lg font-bold text-white">
                No shows scheduled in {selectedCity} on {selectedDate}
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Try selecting another city or date above to view available screenings.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {cinemasGrouped.map((cinema) => (
                <div
                  key={cinema.cinemaId}
                  className="rounded-xl bg-[#0B101D] border border-white/10 p-5 sm:p-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
                    <div>
                      <h2 className="font-display text-lg font-bold text-white">
                        {cinema.cinemaName}
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {cinema.cinemaAddress}
                      </p>
                    </div>
                    <div className="text-xs text-slate-400">
                      {cinema.facilities.join(' · ')}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3">
                    {cinema.shows.map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        disabled={sh.availableSeats === 0}
                        onClick={() => handleSelectShow(sh)}
                        className="px-4 py-2.5 rounded-lg bg-[#131A2A] border border-white/15 hover:border-rose-500 text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <div className="font-mono text-sm font-semibold text-white">
                          {sh.showTime}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                          {sh.format} · {sh.availableSeats} seats left
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STEP 2: Interactive Cinema Seat Layout */}
      {step === 'seats' && selectedShow && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 rounded-xl bg-[#0B101D] border border-white/10 p-5 sm:p-8 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  {selectedShow.cinemaName} · {selectedShow.screenName}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                  {selectedShow.showDate} at {selectedShow.showTime} ({selectedShow.format})
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded border border-slate-500 bg-[#131A2A]" />
                  Available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded bg-rose-600" />
                  Selected
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded bg-slate-800 border border-slate-700" />
                  Booked
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded bg-slate-900 border border-dashed border-slate-700" />
                  Blocked
                </span>
              </div>
            </div>

            {loadingSeats ? (
              <div className="py-20 flex flex-col items-center justify-center text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin text-rose-500 mb-3" />
                <p className="text-sm">Loading live auditorium seating...</p>
              </div>
            ) : (
              <div className="mt-8 min-w-[560px]">
                {/* Screen Indicator */}
                <div className="mb-10 flex flex-col items-center">
                  <div className="w-3/4 h-2.5 rounded-t-full bg-gradient-to-r from-transparent via-rose-500/70 to-transparent shadow-[0_8px_24px_rgba(225,29,72,0.35)]" />
                  <span className="mt-2 text-[11px] font-mono tracking-widest text-slate-400">
                    SCREEN THIS WAY
                  </span>
                </div>

                {/* Seat Categories */}
                <div className="space-y-8">
                  {seatingSections.map((sec) => (
                    <div key={sec.category}>
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-3 pb-1.5 border-b border-white/10">
                        <span>{sec.category} Class</span>
                        <span className="font-mono text-slate-200">₹{sec.price}</span>
                      </div>

                      <div className="space-y-2">
                        {sec.rows.map((row) => (
                          <div
                            key={row.rowLabel}
                            className="flex items-center justify-center gap-2"
                          >
                            <span className="w-6 text-xs font-mono text-slate-500 text-right pr-1">
                              {row.rowLabel}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {row.items.map((seat, idx) => {
                                const isSelected = selectedSeatIds.includes(seat.id);
                                const isBooked = seat.status === 'booked';
                                const isBlocked = seat.status === 'blocked';
                                const aisleGap = idx === 5 ? 'mr-4' : '';

                                return (
                                  <button
                                    key={seat.id}
                                    type="button"
                                    disabled={isBooked || isBlocked}
                                    onClick={() => toggleSeat(seat)}
                                    title={`${seat.seatCode} · ${seat.category} · ₹${seat.price} (${seat.status})`}
                                    aria-label={`Seat ${seat.seatCode} ${seat.category} ₹${seat.price} ${
                                      isSelected ? 'selected' : seat.status
                                    }`}
                                    className={`w-8 h-8 rounded-md text-[11px] font-mono font-medium transition-transform duration-100 ${aisleGap} ${
                                      isSelected
                                        ? 'bg-rose-600 text-white scale-105 shadow-md shadow-rose-900/40 cursor-pointer'
                                        : isBooked
                                          ? 'bg-slate-800 text-slate-600 border border-slate-700/60 cursor-not-allowed'
                                          : isBlocked
                                            ? 'bg-slate-900/60 text-slate-700 border border-dashed border-slate-700 cursor-not-allowed'
                                            : 'bg-[#131A2A] text-slate-200 border border-slate-600 hover:border-rose-400 hover:text-white cursor-pointer'
                                    }`}
                                  >
                                    {seat.seatNumber}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Live Booking Summary */}
          <aside className="lg:col-span-4 rounded-xl bg-[#0B101D] border border-white/10 p-6 space-y-5 sticky top-24">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Booking Summary
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Select up to 10 seats to proceed
              </p>
            </div>

            <div className="space-y-2.5 text-sm pt-3 border-t border-white/10">
              <div className="flex justify-between">
                <span className="text-slate-400">Cinema</span>
                <span className="text-white font-medium text-right">
                  {selectedShow.cinemaName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Showtime</span>
                <span className="text-white font-mono">
                  {selectedShow.showDate} · {selectedShow.showTime}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Selected Seats</span>
                <span className="text-rose-400 font-mono font-semibold text-right">
                  {selectedSeats.length > 0
                    ? selectedSeats.map((s) => s.seatCode).join(', ')
                    : 'None'}
                </span>
              </div>
            </div>

            {selectedSeats.length > 0 && (
              <div className="space-y-2 text-sm pt-3 border-t border-white/10 tabular-nums">
                <div className="flex justify-between text-slate-300">
                  <span>Tickets ({selectedSeats.length})</span>
                  <span className="font-mono">₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Convenience Fee (₹35/seat)</span>
                  <span className="font-mono">₹{convenienceFee}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-white pt-2 border-t border-white/10">
                  <span>Total Payable</span>
                  <span className="font-mono text-rose-400">₹{grandTotal}</span>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={selectedSeats.length === 0}
              onClick={() => {
                if (!user) {
                  onOpenAuth('login');
                  onNotify('error', 'Please sign in to proceed to checkout.');
                  return;
                }
                setStep('payment');
              }}
              className="w-full py-3 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {user ? 'Proceed to Checkout' : 'Sign In & Checkout'}
            </button>
          </aside>
        </div>
      )}

      {/* STEP 3: Simulated Payment Page */}
      {step === 'payment' && selectedShow && (
        <div className="mt-8 max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8">
          <form
            onSubmit={handleConfirmBooking}
            className="md:col-span-7 rounded-xl bg-[#0B101D] border border-white/10 p-6 space-y-6"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Checkout &amp; Simulated Payment
              </h2>
              <p className="mt-1 text-xs text-amber-300/90">
                Simulated checkout for demonstration purposes — no real financial transaction is processed.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Ticket Holder Name
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Confirmation Email
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300 mb-2.5">
                Select Simulated Payment Method
              </span>
              <div className="space-y-2.5">
                {[
                  {
                    id: 'Simulated UPI' as const,
                    label: 'Simulated UPI',
                    desc: 'Instant simulated UPI confirmation',
                    icon: Smartphone,
                  },
                  {
                    id: 'Simulated Card' as const,
                    label: 'Simulated Debit / Credit Card',
                    desc: 'Test card checkout (no real charge)',
                    icon: CreditCard,
                  },
                  {
                    id: 'Simulated NetBanking' as const,
                    label: 'Simulated NetBanking',
                    desc: 'Bank portal simulation',
                    icon: Building,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`w-full flex items-center gap-3.5 p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-rose-600/15 border-rose-500 text-white'
                          : 'bg-[#131A2A] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <Icon className="w-5 h-5 text-rose-400 shrink-0" />
                      <div>
                        <div className="text-sm font-semibold">{opt.label}</div>
                        <div className="text-xs text-slate-400">{opt.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Confirming Seats...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  Confirm Simulated Payment · ₹{grandTotal}
                </>
              )}
            </button>
          </form>

          <div className="md:col-span-5 rounded-xl bg-[#0B101D] border border-white/10 p-6 space-y-4 h-fit">
            <div className="flex gap-4">
              <div className="w-20 aspect-[3/4] rounded-lg overflow-hidden shrink-0">
                <MoviePoster
                  posterUrl={movie.posterUrl}
                  title={movie.title}
                  genre={movie.genre}
                  className="w-full h-full"
                />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  {movie.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  {selectedShow.cinemaName}
                </p>
                <p className="text-xs text-slate-400">
                  {selectedShow.screenName} · {selectedShow.format}
                </p>
                <p className="text-xs font-mono text-rose-400 mt-1">
                  {selectedShow.showDate} at {selectedShow.showTime}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2 text-sm tabular-nums">
              {selectedSeats.map((s) => (
                <div key={s.id} className="flex justify-between text-slate-300">
                  <span>
                    Seat {s.seatCode} ({s.category})
                  </span>
                  <span className="font-mono">₹{s.price}</span>
                </div>
              ))}
              <div className="flex justify-between text-slate-400 pt-2 border-t border-white/10">
                <span>Convenience Fee</span>
                <span className="font-mono">₹{convenienceFee}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-white pt-2 border-t border-white/10">
                <span>Grand Total</span>
                <span className="font-mono text-rose-400">₹{grandTotal}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: Confirmed Digital Ticket */}
      {step === 'confirmed' && confirmedBooking && (
        <div className="mt-10 max-w-2xl mx-auto">
          <div className="rounded-2xl bg-[#0B101D] border border-white/15 overflow-hidden shadow-2xl">
            <div className="bg-emerald-500/10 border-b border-emerald-500/20 px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Booking Confirmed
                  </h2>
                  <p className="text-xs text-slate-300">
                    Simulated payment recorded. Your seats are reserved.
                  </p>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-rose-400">
                {confirmedBooking.bookingRef}
              </span>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex items-start gap-5">
                <div className="w-24 aspect-[3/4] rounded-lg overflow-hidden shrink-0 border border-white/10">
                  <MoviePoster
                    posterUrl={movie.posterUrl}
                    title={movie.title}
                    genre={movie.genre}
                    className="w-full h-full"
                  />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-2xl font-bold text-white">
                    {movie.title}
                  </h3>
                  <p className="text-sm text-slate-300">
                    {confirmedBooking.show?.cinemaName || selectedShow?.cinemaName}
                  </p>
                  <p className="text-xs text-slate-400">
                    {confirmedBooking.show?.cinemaCity || selectedShow?.cinemaCity} ·{' '}
                    {confirmedBooking.show?.screenName || selectedShow?.screenName}
                  </p>
                  <p className="text-sm font-mono text-rose-400 pt-1">
                    {confirmedBooking.show?.showDate || selectedShow?.showDate} ·{' '}
                    {confirmedBooking.show?.showTime || selectedShow?.showTime}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-5 border-t border-dashed border-white/15 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Seats</div>
                  <div className="mt-1 font-mono font-bold text-white">
                    {confirmedBooking.seats.map((s) => s.seatCode).join(', ')}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Guest</div>
                  <div className="mt-1 font-medium text-white">
                    {confirmedBooking.customerName}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Total (Simulated)</div>
                  <div className="mt-1 font-mono font-bold text-emerald-400">
                    ₹{confirmedBooking.totalAmount}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#131A2A] border border-white/10 p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-400">
                    Simulated Transaction ID
                  </div>
                  <div className="font-mono text-xs text-slate-200 mt-0.5">
                    {confirmedBooking.payment?.transactionRef}
                  </div>
                </div>
                {/* Vector QR-style Pass Mark */}
                <svg
                  viewBox="0 0 48 48"
                  className="w-12 h-12 text-white shrink-0"
                  aria-label="Digital Ticket Pass Code"
                >
                  <rect x="2" y="2" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" />
                  <rect x="6" y="6" width="6" height="6" fill="currentColor" />
                  <rect x="32" y="2" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" />
                  <rect x="36" y="6" width="6" height="6" fill="currentColor" />
                  <rect x="2" y="32" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" />
                  <rect x="6" y="36" width="6" height="6" fill="currentColor" />
                  <rect x="22" y="8" width="4" height="8" fill="currentColor" />
                  <rect x="20" y="22" width="10" height="6" fill="#E11D48" />
                  <rect x="34" y="24" width="10" height="4" fill="currentColor" />
                  <rect x="24" y="34" width="8" height="10" fill="currentColor" />
                  <rect x="36" y="36" width="8" height="8" fill="currentColor" />
                </svg>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadDigitalTicket({
                      ...confirmedBooking,
                      movieTitle: movie.title,
                      movieCertificate: movie.certificate,
                      moviePosterUrl: movie.posterUrl,
                      language: selectedShow?.language || movie.language,
                      format: selectedShow?.format || '2D',
                      cinemaName: selectedShow?.cinemaName || '',
                      cinemaCity: selectedShow?.cinemaCity || '',
                      cinemaAddress: selectedShow?.cinemaAddress || '',
                      screenName: selectedShow?.screenName || '',
                      showDate: selectedShow?.showDate || '',
                      showTime: selectedShow?.showTime || '',
                    })
                  }
                  className="flex-1 py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Ticket
                </button>
                <button
                  type="button"
                  onClick={onGoToMyBookings}
                  className="flex-1 py-2.5 px-4 rounded-lg bg-[#131A2A] border border-white/15 hover:border-white/30 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Ticket className="w-4 h-4" />
                  My Bookings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

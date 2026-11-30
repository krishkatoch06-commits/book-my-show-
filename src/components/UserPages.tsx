import React, { useEffect, useState } from 'react';
import {
  Download,
  Loader2,
  LogOut,
  Ticket,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { BookingRecord } from '../types.ts';
import { downloadDigitalTicket } from './BookingFlowPage.tsx';
import { MoviePoster } from './MoviePoster.tsx';

export function MyBookingsPage({
  onOpenAuth,
  onBrowseMovies,
  onNotify,
}: {
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onBrowseMovies: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const { user, apiFetch } = useAuth();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const loadBookings = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiFetch('/api/bookings/my');
      const data = await res.json();
      if (res.ok) {
        setBookings(data.bookings || []);
      } else {
        onNotify('error', data.error || 'Failed to load bookings.');
      }
    } catch {
      onNotify('error', 'Network error while loading bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadBookings();
    } else {
      setBookings([]);
    }
  }, [user]);

  const handleCancel = async (bookingId: number) => {
    setCancellingId(bookingId);
    try {
      const res = await apiFetch(`/api/bookings/${bookingId}/cancel`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify('error', data.error || 'Could not cancel booking.');
        return;
      }
      onNotify('success', 'Booking cancelled and seats released.');
      await loadBookings();
    } catch {
      onNotify('error', 'Failed to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="rounded-2xl bg-[#0B101D] border border-white/10 p-10">
          <Ticket className="w-10 h-10 text-rose-500 mx-auto mb-4" />
          <h1 className="font-display text-2xl font-bold text-white">
            Sign in to view your bookings
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Access your confirmed digital passes, seat reservations, and booking history.
          </p>
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="mt-6 px-6 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white cursor-pointer"
          >
            Sign In / Create Account
          </button>
        </div>
      </div>
    );
  }

  const filtered = bookings.filter((b) =>
    filter === 'all' ? true : b.status === filter
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            My Bookings &amp; History
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Showing private reservations for {user.email}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0B101D] border border-white/10 rounded-lg w-fit">
          {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                filter === tab
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin text-rose-500 mb-3" />
          <p className="text-sm">Loading your ticket history...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl bg-[#0B101D] border border-white/10 p-12 text-center">
          <p className="text-base font-medium text-slate-200">
            No bookings found in this category.
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Explore current movies and reserve your favorite seats.
          </p>
          <button
            type="button"
            onClick={onBrowseMovies}
            className="mt-5 px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
          >
            Browse Movies
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((booking) => (
            <div
              key={booking.id}
              className="rounded-xl bg-[#0B101D] border border-white/10 p-5 flex flex-col md:flex-row gap-5 justify-between"
            >
              <div className="flex gap-4">
                <div className="w-20 aspect-[3/4] rounded-lg overflow-hidden shrink-0 bg-[#131A2A]">
                  <MoviePoster
                    posterUrl={booking.moviePosterUrl}
                    title={booking.movieTitle}
                    className="w-full h-full"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-rose-400">
                      {booking.bookingRef}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span
                      className={
                        booking.status === 'confirmed'
                          ? 'text-emerald-400 font-semibold'
                          : 'text-slate-400'
                      }
                    >
                      {booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-white">
                    {booking.movieTitle}
                  </h2>
                  <p className="text-xs text-slate-300">
                    {booking.cinemaName} ({booking.cinemaCity}) · {booking.screenName}
                  </p>
                  <p className="text-xs font-mono text-slate-400">
                    {booking.showDate} at {booking.showTime} · {booking.format}
                  </p>
                  <p className="text-xs text-slate-300 pt-1">
                    Seats:{' '}
                    <span className="font-mono font-semibold text-white">
                      {booking.seats.length > 0
                        ? booking.seats.map((s) => s.seatCode).join(', ')
                        : 'Released'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between md:items-end gap-4 border-t md:border-t-0 pt-4 md:pt-0 border-white/10">
                <div className="md:text-right">
                  <div className="text-xs text-slate-400">Total Amount</div>
                  <div className="font-mono text-lg font-bold text-white tabular-nums">
                    ₹{booking.totalAmount}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {booking.payment?.paymentMethod || 'Simulated Checkout'}
                  </div>
                </div>

                {booking.status === 'confirmed' && (
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => downloadDigitalTicket(booking)}
                      className="px-3.5 py-2 rounded-lg bg-[#131A2A] border border-white/15 hover:border-white/30 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Pass
                    </button>
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="px-3.5 py-2 rounded-lg border border-rose-500/40 text-xs font-semibold text-rose-300 hover:bg-rose-500/10 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProfilePage({
  cities,
  onOpenAuth,
  onNotify,
  onGoToBookings,
  onGoToAdmin,
}: {
  cities: string[];
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onGoToBookings: () => void;
  onGoToAdmin: () => void;
}) {
  const { user, apiFetch, refreshProfile, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || cities[0] || 'Mumbai');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || '');
      setCity(user.city || cities[0] || 'Mumbai');
    }
  }, [user, cities]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="rounded-2xl bg-[#0B101D] border border-white/10 p-10">
          <UserIcon className="w-10 h-10 text-rose-500 mx-auto mb-4" />
          <h1 className="font-display text-2xl font-bold text-white">
            Your CineBook Profile
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in to update your preferred city, contact number, and booking preferences.
          </p>
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="mt-6 px-6 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, phone, city }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify('error', data.error || 'Could not save profile.');
        return;
      }
      await refreshProfile();
      onNotify('success', 'Profile updated.');
    } catch {
      onNotify('error', 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Account Profile
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {user.email} · Role: {user.role === 'admin' ? 'Administrator' : 'Member'}
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            onNotify('success', 'Signed out successfully.');
          }}
          className="px-4 py-2 rounded-lg border border-white/15 bg-[#0B101D] hover:bg-white/5 text-xs font-semibold text-slate-200 inline-flex items-center gap-2 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 text-rose-400" />
          Sign Out
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl bg-[#0B101D] border border-white/10 p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full rounded-lg bg-[#131A2A]/50 border border-white/10 px-3.5 py-2.5 text-sm text-slate-400 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98200 00000"
              className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Preferred City
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500 cursor-pointer"
            >
              {(cities.length > 0 ? cities : ['Mumbai', 'Delhi NCR', 'Bengaluru']).map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onGoToBookings}
              className="text-xs font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
            >
              View My Bookings →
            </button>
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={onGoToAdmin}
                className="text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                Open Admin Console →
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarClock,
  Film,
  Grid,
  Loader2,
  Pencil,
  Plus,
  Shield,
  Ticket,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  AdminStatsResponse,
  Cinema,
  Movie,
  SeatItem,
  ShowItem,
} from '../types.ts';

interface AdminBookingRow {
  id: number;
  bookingRef: string;
  customerName: string;
  customerEmail: string;
  totalAmount: number;
  status: string;
  showDate: string;
  showTime: string;
  movieTitle: string;
  cinemaName: string;
  cinemaCity: string;
  screenName: string;
  seats: Array<{ seatCode: string }>;
}

interface AdminDashboardProps {
  movies: Movie[];
  cinemas: Cinema[];
  onRefreshCatalog: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function AdminDashboard({
  movies,
  cinemas,
  onRefreshCatalog,
  onNotify,
}: AdminDashboardProps) {
  const { user, apiFetch, signInWithGoogle, loginAsAdmin, claimFirstAdmin } =
    useAuth();

  const [adminStatus, setAdminStatus] = useState<{
    hasClaimedAdminPassword: boolean;
    envPasscodeConfigured: boolean;
  } | null>(null);

  const [authName, setAuthName] = useState('CineBook Admin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<
    'overview' | 'movies' | 'cinemas' | 'shows' | 'seats' | 'bookings'
  >('overview');

  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [showsList, setShowsList] = useState<ShowItem[]>([]);
  const [bookingsList, setBookingsList] = useState<AdminBookingRow[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Movie form state
  const [editingMovieId, setEditingMovieId] = useState<number | null>(null);
  const [movieForm, setMovieForm] = useState({
    title: '',
    description: '',
    posterUrl: '/src/assets/images/poster_eclipse_horizon_1796054657891.jpg',
    bannerUrl: '/src/assets/images/hero_banner_odyssey_1796054656560.jpg',
    genre: 'Sci-Fi',
    language: 'English',
    durationMins: 130,
    releaseDate: new Date().toISOString().slice(0, 10),
    rating: 8.5,
    status: 'now_showing' as 'now_showing' | 'upcoming',
    isRecommended: true,
    certificate: 'UA',
  });

  // Cinema form state
  const [cinemaForm, setCinemaForm] = useState({
    name: '',
    city: 'Mumbai',
    address: '',
    screenName: 'Audi 1 Laser',
    silverPrice: 240,
    goldPrice: 360,
    platinumPrice: 520,
  });

  // Showtime form state
  const [showForm, setShowForm] = useState({
    movieId: movies[0]?.id || 0,
    screenId: cinemas[0]?.screens[0]?.id || 0,
    showDate: new Date().toISOString().slice(0, 10),
    showTime: '07:30 PM',
    format: 'Dolby Atmos',
    language: 'English',
  });

  // Seat management state
  const [selectedScreenId, setSelectedScreenId] = useState<number>(
    cinemas[0]?.screens[0]?.id || 0
  );
  const [screenSeats, setScreenSeats] = useState<SeatItem[]>([]);
  const [loadingScreenSeats, setLoadingScreenSeats] = useState(false);

  useEffect(() => {
    fetch('/api/auth/admin-status')
      .then((r) => r.json())
      .then((d) => setAdminStatus(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (movies.length > 0 && !showForm.movieId) {
      setShowForm((p) => ({ ...p, movieId: movies[0].id }));
    }
    if (cinemas.length > 0 && cinemas[0].screens.length > 0) {
      if (!showForm.screenId) {
        setShowForm((p) => ({ ...p, screenId: cinemas[0].screens[0].id }));
      }
      if (!selectedScreenId) {
        setSelectedScreenId(cinemas[0].screens[0].id);
      }
    }
  }, [movies, cinemas]);

  const loadAdminData = async () => {
    if (!user || user.role !== 'admin') return;
    setLoadingData(true);
    try {
      const [statsRes, showsRes, bookingsRes] = await Promise.all([
        apiFetch('/api/admin/stats'),
        fetch('/api/shows'),
        apiFetch('/api/admin/bookings'),
      ]);

      if (statsRes.ok) {
        setStats(await statsRes.json());
      }
      if (showsRes.ok) {
        const sData = await showsRes.json();
        setShowsList(sData.shows || []);
      }
      if (bookingsRes.ok) {
        const bData = await bookingsRes.json();
        setBookingsList(bData.bookings || []);
      }
    } catch {
      onNotify('error', 'Failed to load admin telemetry.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminData();
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'admin' && selectedScreenId) {
      setLoadingScreenSeats(true);
      apiFetch(`/api/admin/screens/${selectedScreenId}/seats`)
        .then((r) => r.json())
        .then((d) => setScreenSeats(d.seats || []))
        .catch(() => {})
        .finally(() => setLoadingScreenSeats(false));
    }
  }, [user, selectedScreenId]);

  // Admin Login / First-Run Claim Gate
  if (!user || user.role !== 'admin') {
    const needsFirstRunClaim =
      adminStatus &&
      !adminStatus.envPasscodeConfigured &&
      !adminStatus.hasClaimedAdminPassword;

    const handleAdminAuthSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setAuthSubmitting(true);
      try {
        if (needsFirstRunClaim) {
          await claimFirstAdmin(authName, authEmail, authPassword);
          onNotify('success', 'Admin account created and signed in.');
        } else {
          await loginAsAdmin(authEmail, authPassword);
          onNotify('success', 'Signed in to Admin Console.');
        }
      } catch (err: unknown) {
        onNotify(
          'error',
          err instanceof Error ? err.message : 'Admin authentication failed.'
        );
      } finally {
        setAuthSubmitting(false);
      }
    };

    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="rounded-2xl bg-[#0B101D] border border-white/10 p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-rose-600/15 border border-rose-500/30">
              <Shield className="w-5 h-5 text-rose-400" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                {needsFirstRunClaim
                  ? 'Initialize Admin Console'
                  : 'Admin Console Sign In'}
              </h1>
              <p className="text-xs text-slate-400">
                Authorized cinema administrators only
              </p>
            </div>
          </div>

          {user && user.role !== 'admin' && (
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-200">
              Signed in as <span className="font-semibold">{user.email}</span> (Standard Member). Sign in with an administrator account below to manage CineBook.
            </div>
          )}

          <button
            type="button"
            onClick={async () => {
              try {
                const signed = await signInWithGoogle();
                if (signed.role === 'admin') {
                  onNotify('success', 'Verified administrator via Google.');
                } else {
                  onNotify('error', 'This Google account does not have admin privileges.');
                }
              } catch (err: unknown) {
                onNotify(
                  'error',
                  err instanceof Error ? err.message : 'Google sign-in failed.'
                );
              }
            }}
            className="w-full py-2.5 px-4 rounded-lg border border-white/15 bg-[#131A2A] hover:bg-[#192236] text-xs font-semibold text-white cursor-pointer"
          >
            Verify with Owner Google Account
          </button>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <div className="h-px flex-1 bg-white/10" />
            <span>or use admin credentials</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={handleAdminAuthSubmit} className="space-y-4">
            {needsFirstRunClaim && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Administrator Name
                </label>
                <input
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-rose-500"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Admin Email
              </label>
              <input
                type="email"
                required={!adminStatus?.envPasscodeConfigured}
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="admin@cinebook.com"
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-rose-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {adminStatus?.envPasscodeConfigured
                  ? 'Admin Passcode'
                  : needsFirstRunClaim
                    ? 'Set Admin Password (min 6 chars)'
                    : 'Admin Password'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {authSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {needsFirstRunClaim
                ? 'Claim & Open Admin Console'
                : 'Sign In as Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const handleSaveMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingMovieId
      ? `/api/admin/movies/${editingMovieId}`
      : '/api/admin/movies';
    const method = editingMovieId ? 'PUT' : 'POST';

    const res = await apiFetch(url, {
      method,
      body: JSON.stringify(movieForm),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify('error', data.error || 'Failed to save movie.');
      return;
    }
    onNotify('success', editingMovieId ? 'Movie updated.' : 'Movie added.');
    setEditingMovieId(null);
    setMovieForm({
      title: '',
      description: '',
      posterUrl: '/src/assets/images/poster_eclipse_horizon_1796054657891.jpg',
      bannerUrl: '/src/assets/images/hero_banner_odyssey_1796054656560.jpg',
      genre: 'Sci-Fi',
      language: 'English',
      durationMins: 130,
      releaseDate: new Date().toISOString().slice(0, 10),
      rating: 8.5,
      status: 'now_showing',
      isRecommended: true,
      certificate: 'UA',
    });
    await onRefreshCatalog();
    await loadAdminData();
  };

  const handleDeleteMovie = async (id: number) => {
    const res = await apiFetch(`/api/admin/movies/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      onNotify('error', 'Failed to delete movie.');
      return;
    }
    onNotify('success', 'Movie deleted.');
    await onRefreshCatalog();
    await loadAdminData();
  };

  const handleAddCinema = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/cinemas', {
      method: 'POST',
      body: JSON.stringify(cinemaForm),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify('error', data.error || 'Failed to add cinema.');
      return;
    }
    onNotify('success', `Added ${cinemaForm.name} in ${cinemaForm.city}.`);
    setCinemaForm({
      name: '',
      city: 'Mumbai',
      address: '',
      screenName: 'Audi 1 Laser',
      silverPrice: 240,
      goldPrice: 360,
      platinumPrice: 520,
    });
    await onRefreshCatalog();
    await loadAdminData();
  };

  const handleDeleteCinema = async (id: number) => {
    const res = await apiFetch(`/api/admin/cinemas/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      onNotify('error', 'Failed to delete cinema.');
      return;
    }
    onNotify('success', 'Cinema removed.');
    await onRefreshCatalog();
    await loadAdminData();
  };

  const handleAddShow = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/shows', {
      method: 'POST',
      body: JSON.stringify(showForm),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify('error', data.error || 'Failed to schedule showtime.');
      return;
    }
    onNotify('success', 'Showtime scheduled.');
    await loadAdminData();
  };

  const handleDeleteShow = async (id: number) => {
    const res = await apiFetch(`/api/admin/shows/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      onNotify('error', 'Failed to delete showtime.');
      return;
    }
    onNotify('success', 'Showtime removed.');
    await loadAdminData();
  };

  const handleToggleSeatBlock = async (seatId: number) => {
    const res = await apiFetch(`/api/admin/seats/${seatId}/toggle-block`, {
      method: 'PATCH',
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify('error', data.error || 'Could not update seat.');
      return;
    }
    setScreenSeats((prev) =>
      prev.map((s) => (s.id === seatId ? data.seat : s))
    );
  };

  const allScreens = cinemas.flatMap((c) =>
    c.screens.map((s) => ({ ...s, cinemaName: c.name, city: c.city }))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            CineBook Theater Administration
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Signed in as {user.email} · Manage catalog, venues, showtimes, seating, and revenue
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'overview' as const, label: 'Overview', icon: BarChart3 },
            { id: 'movies' as const, label: 'Movies', icon: Film },
            { id: 'cinemas' as const, label: 'Cinemas', icon: Building2 },
            { id: 'shows' as const, label: 'Showtimes', icon: CalendarClock },
            { id: 'seats' as const, label: 'Seats', icon: Grid },
            { id: 'bookings' as const, label: 'Bookings', icon: Ticket },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#0B101D] border border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {loadingData && !stats && (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-rose-500" />
        </div>
      )}

      {/* TAB 1: OVERVIEW & REVENUE */}
      {activeTab === 'overview' && stats && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="rounded-xl bg-[#0B101D] border border-white/10 p-5">
              <div className="text-xs text-slate-400">Confirmed Revenue</div>
              <div className="mt-2 font-mono text-3xl font-bold text-white tabular-nums">
                ₹{stats.stats.totalRevenue.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Simulated checkout ledger
              </div>
            </div>
            <div className="rounded-xl bg-[#0B101D] border border-white/10 p-5">
              <div className="text-xs text-slate-400">Total Bookings</div>
              <div className="mt-2 font-mono text-3xl font-bold text-white tabular-nums">
                {stats.stats.totalBookings}
              </div>
              <div className="mt-1 text-xs text-emerald-400 tabular-nums">
                {stats.stats.confirmedBookings} active confirmed
              </div>
            </div>
            <div className="rounded-xl bg-[#0B101D] border border-white/10 p-5">
              <div className="text-xs text-slate-400">Tickets Sold</div>
              <div className="mt-2 font-mono text-3xl font-bold text-white tabular-nums">
                {stats.stats.ticketsSold}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Reserved auditorium seats
              </div>
            </div>
            <div className="rounded-xl bg-[#0B101D] border border-white/10 p-5">
              <div className="text-xs text-slate-400">Catalog &amp; Venues</div>
              <div className="mt-2 font-mono text-3xl font-bold text-white tabular-nums">
                {stats.stats.activeMovies} / {stats.stats.totalCinemas}
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                {stats.stats.totalShows} active showtimes
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#0B101D] border border-white/10 overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10">
              <h2 className="font-display text-lg font-bold text-white">
                Box Office Breakdown by Movie
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#131A2A] text-xs text-slate-400">
                  <tr>
                    <th className="text-left px-6 py-3 font-semibold">Movie Title</th>
                    <th className="text-right px-6 py-3 font-semibold">Bookings</th>
                    <th className="text-right px-6 py-3 font-semibold">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 tabular-nums">
                  {stats.revenueByMovie.map((row) => (
                    <tr key={row.movieId} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-3.5 font-medium text-white">
                        {row.movieTitle}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-slate-300">
                        {row.bookingsCount}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono font-semibold text-emerald-400">
                        ₹{row.revenue.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MOVIES CRUD */}
      {activeTab === 'movies' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveMovie}
            className="lg:col-span-5 rounded-xl bg-[#0B101D] border border-white/10 p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-white">
              {editingMovieId ? 'Edit Movie' : 'Add New Movie'}
            </h2>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Title</label>
              <input
                type="text"
                required
                value={movieForm.title}
                onChange={(e) =>
                  setMovieForm({ ...movieForm, title: e.target.value })
                }
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                required
                value={movieForm.description}
                onChange={(e) =>
                  setMovieForm({ ...movieForm, description: e.target.value })
                }
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Genre</label>
                <input
                  type="text"
                  required
                  value={movieForm.genre}
                  onChange={(e) =>
                    setMovieForm({ ...movieForm, genre: e.target.value })
                  }
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  Language
                </label>
                <input
                  type="text"
                  required
                  value={movieForm.language}
                  onChange={(e) =>
                    setMovieForm({ ...movieForm, language: e.target.value })
                  }
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  Duration (mins)
                </label>
                <input
                  type="number"
                  min={40}
                  required
                  value={movieForm.durationMins}
                  onChange={(e) =>
                    setMovieForm({
                      ...movieForm,
                      durationMins: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  Release Date
                </label>
                <input
                  type="date"
                  required
                  value={movieForm.releaseDate}
                  onChange={(e) =>
                    setMovieForm({ ...movieForm, releaseDate: e.target.value })
                  }
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Status</label>
                <select
                  value={movieForm.status}
                  onChange={(e) =>
                    setMovieForm({
                      ...movieForm,
                      status: e.target.value as 'now_showing' | 'upcoming',
                    })
                  }
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                >
                  <option value="now_showing">Now Showing</option>
                  <option value="upcoming">Upcoming</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Rating</label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="10"
                  value={movieForm.rating}
                  onChange={(e) =>
                    setMovieForm({ ...movieForm, rating: Number(e.target.value) })
                  }
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Poster URL or Built-in Theme
              </label>
              <input
                type="text"
                required
                value={movieForm.posterUrl}
                onChange={(e) =>
                  setMovieForm({ ...movieForm, posterUrl: e.target.value })
                }
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-xs font-mono text-white"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={movieForm.isRecommended}
                onChange={(e) =>
                  setMovieForm({ ...movieForm, isRecommended: e.target.checked })
                }
              />
              Feature in Recommended Section
            </label>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {editingMovieId ? 'Update Movie' : 'Add Movie'}
              </button>
              {editingMovieId && (
                <button
                  type="button"
                  onClick={() => setEditingMovieId(null)}
                  className="px-4 py-2.5 rounded-lg bg-[#131A2A] text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 rounded-xl bg-[#0B101D] border border-white/10 overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10">
              <h2 className="font-display text-lg font-bold text-white">
                Movie Catalog ({movies.length})
              </h2>
            </div>
            <div className="divide-y divide-white/10">
              {movies.map((m) => (
                <div
                  key={m.id}
                  className="px-6 py-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-semibold text-white text-sm">
                      {m.title}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {m.genre} · {m.language} · {m.status === 'now_showing' ? 'Now Showing' : 'Upcoming'} · {m.rating.toFixed(1)}/10
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMovieId(m.id);
                        setMovieForm({
                          title: m.title,
                          description: m.description,
                          posterUrl: m.posterUrl,
                          bannerUrl: m.bannerUrl,
                          genre: m.genre,
                          language: m.language,
                          durationMins: m.durationMins,
                          releaseDate: m.releaseDate,
                          rating: m.rating,
                          status: m.status,
                          isRecommended: m.isRecommended,
                          certificate: m.certificate,
                        });
                      }}
                      className="p-2 rounded-lg bg-[#131A2A] text-slate-300 hover:text-white cursor-pointer"
                      aria-label={`Edit ${m.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMovie(m.id)}
                      className="p-2 rounded-lg bg-[#131A2A] text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                      aria-label={`Delete ${m.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CINEMAS */}
      {activeTab === 'cinemas' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleAddCinema}
            className="lg:col-span-5 rounded-xl bg-[#0B101D] border border-white/10 p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-white">
              Add Cinema &amp; Initial Screen
            </h2>
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Cinema Name
              </label>
              <input
                type="text"
                required
                value={cinemaForm.name}
                onChange={(e) =>
                  setCinemaForm({ ...cinemaForm, name: e.target.value })
                }
                placeholder="CineBook Gold Marathahalli"
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">City</label>
              <input
                type="text"
                required
                value={cinemaForm.city}
                onChange={(e) =>
                  setCinemaForm({ ...cinemaForm, city: e.target.value })
                }
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Address</label>
              <input
                type="text"
                required
                value={cinemaForm.address}
                onChange={(e) =>
                  setCinemaForm({ ...cinemaForm, address: e.target.value })
                }
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Primary Screen Name
              </label>
              <input
                type="text"
                required
                value={cinemaForm.screenName}
                onChange={(e) =>
                  setCinemaForm({ ...cinemaForm, screenName: e.target.value })
                }
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  Silver ₹
                </label>
                <input
                  type="number"
                  required
                  value={cinemaForm.silverPrice}
                  onChange={(e) =>
                    setCinemaForm({
                      ...cinemaForm,
                      silverPrice: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Gold ₹</label>
                <input
                  type="number"
                  required
                  value={cinemaForm.goldPrice}
                  onChange={(e) =>
                    setCinemaForm({
                      ...cinemaForm,
                      goldPrice: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  Platinum ₹
                </label>
                <input
                  type="number"
                  required
                  value={cinemaForm.platinumPrice}
                  onChange={(e) =>
                    setCinemaForm({
                      ...cinemaForm,
                      platinumPrice: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
            >
              Create Cinema &amp; Generate 96 Seats
            </button>
          </form>

          <div className="lg:col-span-7 rounded-xl bg-[#0B101D] border border-white/10 divide-y divide-white/10">
            <div className="px-6 py-4">
              <h2 className="font-display text-lg font-bold text-white">
                Active Venues ({cinemas.length})
              </h2>
            </div>
            {cinemas.map((c) => (
              <div
                key={c.id}
                className="px-6 py-4 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="font-semibold text-white text-sm">
                    {c.name}{' '}
                    <span className="text-rose-400 font-normal">({c.city})</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{c.address}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    {c.screens.map((s) => s.name).join(', ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCinema(c.id)}
                  className="p-2 rounded-lg bg-[#131A2A] text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                  aria-label={`Remove ${c.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SHOWTIMES */}
      {activeTab === 'shows' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleAddShow}
            className="lg:col-span-4 rounded-xl bg-[#0B101D] border border-white/10 p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-white">
              Schedule Showtime
            </h2>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Movie</label>
              <select
                value={showForm.movieId}
                onChange={(e) =>
                  setShowForm({ ...showForm, movieId: Number(e.target.value) })
                }
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
              >
                {movies.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Cinema &amp; Screen
              </label>
              <select
                value={showForm.screenId}
                onChange={(e) =>
                  setShowForm({ ...showForm, screenId: Number(e.target.value) })
                }
                className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
              >
                {allScreens.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.cinemaName} ({s.city}) — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={showForm.showDate}
                  onChange={(e) =>
                    setShowForm({ ...showForm, showDate: e.target.value })
                  }
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Time</label>
                <input
                  type="text"
                  required
                  value={showForm.showTime}
                  onChange={(e) =>
                    setShowForm({ ...showForm, showTime: e.target.value })
                  }
                  placeholder="07:30 PM"
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Format</label>
                <input
                  type="text"
                  required
                  value={showForm.format}
                  onChange={(e) =>
                    setShowForm({ ...showForm, format: e.target.value })
                  }
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  Language
                </label>
                <input
                  type="text"
                  required
                  value={showForm.language}
                  onChange={(e) =>
                    setShowForm({ ...showForm, language: e.target.value })
                  }
                  className="w-full rounded-lg bg-[#131A2A] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
            >
              Add Showtime
            </button>
          </form>

          <div className="lg:col-span-8 rounded-xl bg-[#0B101D] border border-white/10 overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10">
              <h2 className="font-display text-lg font-bold text-white">
                Scheduled Showtimes ({showsList.length})
              </h2>
            </div>
            <div className="max-h-[540px] overflow-y-auto divide-y divide-white/10">
              {showsList.slice(0, 50).map((sh) => (
                <div
                  key={sh.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <div className="font-semibold text-white">
                      {sh.movieTitle}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        ({sh.format})
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      {sh.cinemaName} · {sh.screenName} ·{' '}
                      <span className="font-mono text-rose-400">
                        {sh.showDate} {sh.showTime}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteShow(sh.id)}
                    className="p-2 rounded-lg bg-[#131A2A] text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                    aria-label="Delete showtime"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SEAT AVAILABILITY MANAGEMENT */}
      {activeTab === 'seats' && (
        <div className="mt-8 rounded-xl bg-[#0B101D] border border-white/10 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Manage Seat Availability (Maintenance / VIP Block)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Click any seat below to toggle blocked status across future bookings on that screen.
              </p>
            </div>
            <select
              value={selectedScreenId}
              onChange={(e) => setSelectedScreenId(Number(e.target.value))}
              className="rounded-lg bg-[#131A2A] border border-white/10 px-3.5 py-2 text-sm text-white"
            >
              {allScreens.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.cinemaName} — {s.name}
                </option>
              ))}
            </select>
          </div>

          {loadingScreenSeats ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-rose-500" />
            </div>
          ) : (
            <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
              {screenSeats.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleToggleSeatBlock(st.id)}
                  className={`py-2 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                    st.isBlocked
                      ? 'bg-rose-600/20 border-rose-500 text-rose-300'
                      : 'bg-[#131A2A] border-white/10 text-slate-200 hover:border-white/30'
                  }`}
                >
                  {st.seatCode}
                  <div className="text-[10px] font-sans font-normal opacity-75">
                    {st.isBlocked ? 'Blocked' : st.category}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: CUSTOMER BOOKINGS */}
      {activeTab === 'bookings' && (
        <div className="mt-8 rounded-xl bg-[#0B101D] border border-white/10 overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10">
            <h2 className="font-display text-lg font-bold text-white">
              Customer Bookings ({bookingsList.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#131A2A] text-xs text-slate-400">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Booking ID</th>
                  <th className="text-left px-5 py-3 font-semibold">Guest</th>
                  <th className="text-left px-5 py-3 font-semibold">Movie &amp; Venue</th>
                  <th className="text-left px-5 py-3 font-semibold">Seats</th>
                  <th className="text-left px-5 py-3 font-semibold">Status</th>
                  <th className="text-right px-5 py-3 font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 tabular-nums">
                {bookingsList.map((b) => (
                  <tr key={b.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-mono text-xs text-rose-400">
                      {b.bookingRef}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-white font-medium">{b.customerName}</div>
                      <div className="text-xs text-slate-400">{b.customerEmail}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-white">{b.movieTitle}</div>
                      <div className="text-xs text-slate-400">
                        {b.cinemaName} · {b.showDate} {b.showTime}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-300">
                      {b.seats.map((s) => s.seatCode).join(', ') || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <span
                        className={
                          b.status === 'confirmed'
                            ? 'text-emerald-400 font-semibold'
                            : 'text-slate-500'
                        }
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-white">
                      ₹{b.totalAmount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

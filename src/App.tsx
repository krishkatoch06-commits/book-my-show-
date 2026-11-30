import React, { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { BookingFlowPage } from './components/BookingFlowPage.tsx';
import { CinemasPage } from './components/CinemasPage.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './components/HomePage.tsx';
import { MovieDetailPage } from './components/MovieDetailPage.tsx';
import { Navbar } from './components/Navbar.tsx';
import { SupportPage } from './components/SupportPage.tsx';
import { ToastMessage, ToastStack } from './components/Toast.tsx';
import { MyBookingsPage, ProfilePage } from './components/UserPages.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { AppView, Cinema, Movie } from './types.ts';

function CineBookShell() {
  const { user, logout } = useAuth();

  const [activeView, setActiveView] = useState<AppView>('home');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [cities, setCities] = useState<string[]>([
    'Mumbai',
    'Delhi NCR',
    'Bengaluru',
    'Pune',
    'Hyderabad',
  ]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Filters & navigation selection
  const [selectedCity, setSelectedCity] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [sortBy, setSortBy] = useState<'popularity' | 'rating' | 'release_date'>(
    'popularity'
  );
  const [activeMovie, setActiveMovie] = useState<Movie | null>(null);

  // Auth Modal
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>(
    'login'
  );

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [moviesRes, cinemasRes, citiesRes] = await Promise.all([
        fetch('/api/movies'),
        fetch('/api/cinemas'),
        fetch('/api/cities'),
      ]);

      if (moviesRes.ok) {
        const mData = await moviesRes.json();
        setMovies(mData.movies || []);
      }
      if (cinemasRes.ok) {
        const cData = await cinemasRes.json();
        setCinemas(cData.cinemas || []);
      }
      if (citiesRes.ok) {
        const cityData = await citiesRes.json();
        if (Array.isArray(cityData.cities) && cityData.cities.length > 0) {
          setCities(cityData.cities);
        }
      }
    } catch (err) {
      console.error('Failed to load catalog:', err);
      notify('error', 'Unable to connect to CineBook catalog.');
    } finally {
      setLoadingCatalog(false);
    }
  }, [notify]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const navigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenMovie = (movie: Movie) => {
    setActiveMovie(movie);
    navigate('movie-detail');
  };

  const handleBookMovie = (movie: Movie) => {
    setActiveMovie(movie);
    navigate('booking');
  };

  const handleOpenAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060913] text-slate-100">
      <Navbar
        activeView={activeView}
        onNavigate={navigate}
        user={user}
        onOpenAuth={handleOpenAuth}
        onLogout={async () => {
          await logout();
          notify('success', 'Signed out.');
        }}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <HomePage
            movies={movies}
            cinemas={cinemas}
            cities={cities}
            selectedCity={selectedCity}
            onSelectCity={setSelectedCity}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedGenre={selectedGenre}
            onGenreChange={setSelectedGenre}
            selectedLanguage={selectedLanguage}
            onLanguageChange={setSelectedLanguage}
            sortBy={sortBy}
            onSortChange={setSortBy}
            loading={loadingCatalog}
            onOpenMovie={handleOpenMovie}
            onBookMovie={handleBookMovie}
            onOpenAuth={handleOpenAuth}
            isAuthenticated={Boolean(user)}
          />
        )}

        {activeView === 'movie-detail' && activeMovie && (
          <MovieDetailPage
            movie={activeMovie}
            onBack={() => navigate('home')}
            onBookTickets={handleBookMovie}
          />
        )}

        {activeView === 'booking' && activeMovie && (
          <BookingFlowPage
            movie={activeMovie}
            cities={cities}
            initialCity={selectedCity}
            onBack={() => navigate('movie-detail')}
            onOpenAuth={handleOpenAuth}
            onBookingComplete={() => {}}
            onNotify={notify}
            onGoToMyBookings={() => navigate('my-bookings')}
          />
        )}

        {activeView === 'cinemas' && (
          <CinemasPage
            cinemas={cinemas}
            cities={cities}
            selectedCity={selectedCity}
            onSelectCity={setSelectedCity}
            onBrowseMovies={() => navigate('home')}
          />
        )}

        {activeView === 'my-bookings' && (
          <MyBookingsPage
            onOpenAuth={handleOpenAuth}
            onBrowseMovies={() => navigate('home')}
            onNotify={notify}
          />
        )}

        {activeView === 'profile' && (
          <ProfilePage
            cities={cities}
            onOpenAuth={handleOpenAuth}
            onNotify={notify}
            onGoToBookings={() => navigate('my-bookings')}
            onGoToAdmin={() => navigate('admin')}
          />
        )}

        {activeView === 'support' && <SupportPage onNotify={notify} />}

        {activeView === 'admin' && (
          <AdminDashboard
            movies={movies}
            cinemas={cinemas}
            onRefreshCatalog={loadCatalog}
            onNotify={notify}
          />
        )}
      </main>

      <Footer
        onNavigate={navigate}
        onSelectCity={setSelectedCity}
        cities={cities}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        cities={cities}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(msg) => notify('success', msg)}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CineBookShell />
    </AuthProvider>
  );
}

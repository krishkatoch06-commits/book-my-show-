export interface CastCrewMember {
  name: string;
  role: string;
  type: 'Cast' | 'Crew';
}

export interface User {
  id: number;
  uid: string;
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  role: string;
}

export interface Movie {
  id: number;
  title: string;
  slug: string;
  description: string;
  posterUrl: string;
  bannerUrl: string;
  genre: string;
  language: string;
  durationMins: number;
  releaseDate: string;
  rating: number;
  votesCount: number;
  popularityScore: number;
  status: 'now_showing' | 'upcoming';
  isRecommended: boolean;
  isFeatured: boolean;
  certificate: string;
  castCrew: CastCrewMember[];
}

export interface Screen {
  id: number;
  cinemaId: number;
  name: string;
  totalRows: number;
  seatsPerRow: number;
  silverPrice: number;
  goldPrice: number;
  platinumPrice: number;
}

export interface Cinema {
  id: number;
  name: string;
  city: string;
  address: string;
  facilities: string[];
  screens: Screen[];
}

export interface ShowItem {
  id: number;
  movieId: number;
  screenId: number;
  showDate: string;
  showTime: string;
  format: string;
  language: string;
  isActive: boolean;
  screenName: string;
  totalRows: number;
  seatsPerRow: number;
  silverPrice: number;
  goldPrice: number;
  platinumPrice: number;
  cinemaId: number;
  cinemaName: string;
  cinemaCity: string;
  cinemaAddress: string;
  cinemaFacilities: string[];
  movieTitle: string;
  totalCapacity: number;
  availableSeats: number;
}

export interface SeatItem {
  id: number;
  screenId: number;
  rowLabel: string;
  seatNumber: number;
  seatCode: string;
  category: 'Silver' | 'Gold' | 'Platinum';
  isBlocked: boolean;
  price: number;
  status: 'available' | 'booked' | 'blocked';
}

export interface BookingSeatRecord {
  id?: number;
  seatId: number;
  seatCode: string;
  category: string;
  price: number;
}

export interface PaymentRecord {
  id: number;
  transactionRef: string;
  paymentMethod: string;
  amount: number;
  status: string;
  isSimulated: boolean;
  createdAt: string;
}

export interface BookingRecord {
  id: number;
  bookingRef: string;
  showId: number;
  customerName: string;
  customerEmail: string;
  totalAmount: number;
  convenienceFee: number;
  status: string;
  createdAt: string;
  showDate: string;
  showTime: string;
  format: string;
  language: string;
  screenName: string;
  cinemaName: string;
  cinemaCity: string;
  cinemaAddress: string;
  movieTitle: string;
  moviePosterUrl: string;
  movieCertificate: string;
  seats: BookingSeatRecord[];
  payment: PaymentRecord | null;
  show?: {
    cinemaName: string;
    cinemaCity: string;
    screenName: string;
    showDate: string;
    showTime: string;
  };
}

export interface AdminStatsResponse {
  stats: {
    totalBookings: number;
    confirmedBookings: number;
    totalRevenue: number;
    ticketsSold: number;
    activeMovies: number;
    totalCinemas: number;
    totalShows: number;
  };
  revenueByMovie: Array<{
    movieId: number;
    movieTitle: string;
    bookingsCount: number;
    revenue: number;
  }>;
}

export type AppView =
  | 'home'
  | 'movie-detail'
  | 'booking'
  | 'cinemas'
  | 'my-bookings'
  | 'profile'
  | 'support'
  | 'admin';

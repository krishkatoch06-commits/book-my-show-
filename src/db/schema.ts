import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export interface CastCrewMember {
  name: string;
  role: string;
  type: 'Cast' | 'Crew';
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone'),
  city: text('city').default('Mumbai'),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('user'),
  resetTokenHash: text('reset_token_hash'),
  resetExpiresAt: timestamp('reset_expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const movies = pgTable('movies', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull(),
  posterUrl: text('poster_url').notNull(),
  bannerUrl: text('banner_url').notNull(),
  genre: text('genre').notNull(),
  language: text('language').notNull(),
  durationMins: integer('duration_mins').notNull(),
  releaseDate: text('release_date').notNull(),
  rating: real('rating').notNull().default(8.2),
  votesCount: integer('votes_count').notNull().default(1200),
  popularityScore: integer('popularity_score').notNull().default(80),
  status: text('status').notNull().default('now_showing'),
  isRecommended: boolean('is_recommended').notNull().default(false),
  isFeatured: boolean('is_featured').notNull().default(false),
  certificate: text('certificate').notNull().default('UA'),
  castCrew: jsonb('cast_crew').$type<CastCrewMember[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const cinemas = pgTable('cinemas', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  address: text('address').notNull(),
  facilities: jsonb('facilities').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const screens = pgTable('screens', {
  id: serial('id').primaryKey(),
  cinemaId: integer('cinema_id')
    .references(() => cinemas.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  totalRows: integer('total_rows').notNull().default(8),
  seatsPerRow: integer('seats_per_row').notNull().default(12),
  silverPrice: integer('silver_price').notNull().default(220),
  goldPrice: integer('gold_price').notNull().default(340),
  platinumPrice: integer('platinum_price').notNull().default(490),
});

export const shows = pgTable('shows', {
  id: serial('id').primaryKey(),
  movieId: integer('movie_id')
    .references(() => movies.id, { onDelete: 'cascade' })
    .notNull(),
  screenId: integer('screen_id')
    .references(() => screens.id, { onDelete: 'cascade' })
    .notNull(),
  showDate: text('show_date').notNull(),
  showTime: text('show_time').notNull(),
  format: text('format').notNull().default('2D'),
  language: text('language').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const seats = pgTable(
  'seats',
  {
    id: serial('id').primaryKey(),
    screenId: integer('screen_id')
      .references(() => screens.id, { onDelete: 'cascade' })
      .notNull(),
    rowLabel: text('row_label').notNull(),
    seatNumber: integer('seat_number').notNull(),
    seatCode: text('seat_code').notNull(),
    category: text('category').notNull(),
    isBlocked: boolean('is_blocked').notNull().default(false),
  },
  (table) => [
    uniqueIndex('seats_screen_code_idx').on(table.screenId, table.seatCode),
  ]
);

export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  bookingRef: text('booking_ref').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  showId: integer('show_id')
    .references(() => shows.id, { onDelete: 'cascade' })
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email').notNull(),
  totalAmount: integer('total_amount').notNull(),
  convenienceFee: integer('convenience_fee').notNull().default(0),
  status: text('status').notNull().default('confirmed'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const bookingSeats = pgTable(
  'booking_seats',
  {
    id: serial('id').primaryKey(),
    bookingId: integer('booking_id')
      .references(() => bookings.id, { onDelete: 'cascade' })
      .notNull(),
    showId: integer('show_id')
      .references(() => shows.id, { onDelete: 'cascade' })
      .notNull(),
    seatId: integer('seat_id')
      .references(() => seats.id, { onDelete: 'cascade' })
      .notNull(),
    seatCode: text('seat_code').notNull(),
    category: text('category').notNull(),
    price: integer('price').notNull(),
  },
  (table) => [
    uniqueIndex('booking_seats_show_seat_idx').on(table.showId, table.seatId),
  ]
);

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id')
    .references(() => bookings.id, { onDelete: 'cascade' })
    .notNull(),
  transactionRef: text('transaction_ref').notNull().unique(),
  paymentMethod: text('payment_method').notNull(),
  amount: integer('amount').notNull(),
  status: text('status').notNull().default('simulated_success'),
  isSimulated: boolean('is_simulated').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  bookings: many(bookings),
}));

export const moviesRelations = relations(movies, ({ many }) => ({
  shows: many(shows),
}));

export const cinemasRelations = relations(cinemas, ({ many }) => ({
  screens: many(screens),
}));

export const screensRelations = relations(screens, ({ one, many }) => ({
  cinema: one(cinemas, {
    fields: [screens.cinemaId],
    references: [cinemas.id],
  }),
  shows: many(shows),
  seats: many(seats),
}));

export const showsRelations = relations(shows, ({ one, many }) => ({
  movie: one(movies, {
    fields: [shows.movieId],
    references: [movies.id],
  }),
  screen: one(screens, {
    fields: [shows.screenId],
    references: [screens.id],
  }),
  bookings: many(bookings),
  bookingSeats: many(bookingSeats),
}));

export const seatsRelations = relations(seats, ({ one, many }) => ({
  screen: one(screens, {
    fields: [seats.screenId],
    references: [screens.id],
  }),
  bookingSeats: many(bookingSeats),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  user: one(users, {
    fields: [bookings.userId],
    references: [users.id],
  }),
  show: one(shows, {
    fields: [bookings.showId],
    references: [shows.id],
  }),
  bookingSeats: many(bookingSeats),
  payments: many(payments),
}));

export const bookingSeatsRelations = relations(bookingSeats, ({ one }) => ({
  booking: one(bookings, {
    fields: [bookingSeats.bookingId],
    references: [bookings.id],
  }),
  show: one(shows, {
    fields: [bookingSeats.showId],
    references: [shows.id],
  }),
  seat: one(seats, {
    fields: [bookingSeats.seatId],
    references: [seats.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  booking: one(bookings, {
    fields: [payments.bookingId],
    references: [bookings.id],
  }),
}));

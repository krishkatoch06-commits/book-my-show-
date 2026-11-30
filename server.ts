import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  bookings,
  bookingSeats,
  cinemas,
  contactMessages,
  movies,
  payments,
  screens,
  seats,
  shows,
  users,
} from './src/db/schema.ts';
import { buildSeatDefinitions, ensureSeedData } from './src/db/seed.ts';
import {
  hashPassword,
  hashResetCode,
  signSessionToken,
  verifyPassword,
} from './src/lib/auth-crypto.ts';
import { AuthRequest, requireAdmin, requireAuth } from './src/middleware/auth.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function isValidMediaUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/') || url.startsWith('svg:')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `movie-${Date.now()}`
  );
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'CineBook API' });
});

// ==================== AUTH & PROFILE ROUTES ====================

app.get('/api/auth/admin-status', async (_req, res) => {
  try {
    const adminRows = await db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.role, 'admin'));

    const hasClaimedAdminPassword = adminRows.some((u) => Boolean(u.passwordHash));
    const envPasscodeConfigured = Boolean(
      process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
    );

    res.json({
      hasClaimedAdminPassword,
      envPasscodeConfigured,
    });
  } catch (error) {
    console.error('Failed to check admin status:', error);
    res.status(500).json({ error: 'Unable to check admin status.' });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const phone = String(req.body?.phone ?? '').trim() || null;
    const city = String(req.body?.city ?? 'Mumbai').trim() || 'Mumbai';

    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 6 characters long.' });
    }

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing.length > 0) {
      return res
        .status(409)
        .json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = hashPassword(password);
    const uid = `local:${crypto.randomUUID()}`;

    const inserted = await db
      .insert(users)
      .values({
        uid,
        name,
        email,
        phone,
        city,
        passwordHash,
        role: 'user',
      })
      .returning({
        id: users.id,
        uid: users.uid,
        name: users.name,
        email: users.email,
        phone: users.phone,
        city: users.city,
        role: users.role,
      });

    const user = inserted[0];
    const token = signSessionToken({
      userId: user.id,
      uid: user.uid,
      email: user.email,
      role: user.role,
    });

    res.status(201).json({ token, user });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    const user = rows[0];
    if (!user?.passwordHash || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signSessionToken({
      userId: user.id,
      uid: user.uid,
      email: user.email,
      role: user.role,
    });

    res.json({
      token,
      user: {
        id: user.id,
        uid: user.uid,
        name: user.name,
        email: user.email,
        phone: user.phone,
        city: user.city,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

app.post('/api/auth/admin-claim', async (req, res) => {
  try {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      return res.status(403).json({
        error: 'Admin passcode is configured via environment settings. Use Admin Sign-In.',
      });
    }

    const name = String(req.body?.name ?? 'CineBook Administrator').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Valid admin email is required.' });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: 'Admin password must be at least 6 characters.' });
    }

    const result = await db.transaction(async (tx) => {
      const existingAdmins = await tx
        .select({ id: users.id, passwordHash: users.passwordHash })
        .from(users)
        .where(eq(users.role, 'admin'));

      if (existingAdmins.some((a) => Boolean(a.passwordHash))) {
        return { error: 'Admin access has already been claimed.' as const };
      }

      const passwordHash = hashPassword(password);
      const existingUser = await tx
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (existingUser.length > 0) {
        const updated = await tx
          .update(users)
          .set({
            name: name || existingUser[0].name,
            passwordHash,
            role: 'admin',
          })
          .where(eq(users.id, existingUser[0].id))
          .returning({
            id: users.id,
            uid: users.uid,
            name: users.name,
            email: users.email,
            phone: users.phone,
            city: users.city,
            role: users.role,
          });
        return { user: updated[0] };
      }

      const inserted = await tx
        .insert(users)
        .values({
          uid: `admin:${crypto.randomUUID()}`,
          name,
          email,
          city: 'Mumbai',
          passwordHash,
          role: 'admin',
        })
        .returning({
          id: users.id,
          uid: users.uid,
          name: users.name,
          email: users.email,
          phone: users.phone,
          city: users.city,
          role: users.role,
        });

      return { user: inserted[0] };
    });

    if ('error' in result) {
      return res.status(409).json({ error: result.error });
    }

    const token = signSessionToken({
      userId: result.user.id,
      uid: result.user.uid,
      email: result.user.email,
      role: result.user.role,
    });

    res.status(201).json({ token, user: result.user });
  } catch (error) {
    console.error('Admin claim error:', error);
    res.status(500).json({ error: 'Unable to set up admin credentials.' });
  }
});

app.post('/api/auth/admin-login', async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    if (!password) {
      return res.status(400).json({ error: 'Password or passcode is required.' });
    }

    if (envPasscode) {
      const inputBuf = Buffer.from(password);
      const envBuf = Buffer.from(envPasscode);
      if (
        inputBuf.length === envBuf.length &&
        crypto.timingSafeEqual(inputBuf, envBuf)
      ) {
        const adminEmail =
          email ||
          (process.env.ADMIN_EMAIL || 'krishkatoch025@gmail.com').toLowerCase();
        const existing = await db
          .select()
          .from(users)
          .where(eq(users.email, adminEmail))
          .limit(1);

        let adminUser;
        if (existing.length > 0) {
          const updated = await db
            .update(users)
            .set({ role: 'admin' })
            .where(eq(users.id, existing[0].id))
            .returning({
              id: users.id,
              uid: users.uid,
              name: users.name,
              email: users.email,
              phone: users.phone,
              city: users.city,
              role: users.role,
            });
          adminUser = updated[0];
        } else {
          const inserted = await db
            .insert(users)
            .values({
              uid: `admin:${crypto.randomUUID()}`,
              name: 'CineBook Admin',
              email: adminEmail,
              city: 'Mumbai',
              role: 'admin',
            })
            .returning({
              id: users.id,
              uid: users.uid,
              name: users.name,
              email: users.email,
              phone: users.phone,
              city: users.city,
              role: users.role,
            });
          adminUser = inserted[0];
        }

        const token = signSessionToken({
          userId: adminUser.id,
          uid: adminUser.uid,
          email: adminUser.email,
          role: adminUser.role,
        });
        return res.json({ token, user: adminUser });
      }
      return res.status(401).json({ error: 'Invalid admin passcode.' });
    }

    if (!email) {
      return res.status(400).json({ error: 'Admin email is required.' });
    }

    const rows = await db
      .select()
      .from(users)
      .where(and(eq(users.email, email), eq(users.role, 'admin')))
      .limit(1);

    if (rows.length === 0 || !rows[0].passwordHash) {
      return res.status(401).json({ error: 'Invalid admin email or password.' });
    }

    if (!verifyPassword(password, rows[0].passwordHash)) {
      return res.status(401).json({ error: 'Invalid admin email or password.' });
    }

    const adminUser = rows[0];
    const token = signSessionToken({
      userId: adminUser.id,
      uid: adminUser.uid,
      email: adminUser.email,
      role: adminUser.role,
    });

    res.json({
      token,
      user: {
        id: adminUser.id,
        uid: adminUser.uid,
        name: adminUser.name,
        email: adminUser.email,
        phone: adminUser.phone,
        city: adminUser.city,
        role: adminUser.role,
      },
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ error: 'Admin sign-in failed.' });
  }
});

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ error: 'Email address is required.' });
    }

    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (rows.length === 0 || !rows[0].passwordHash) {
      return res.json({
        message:
          'If an email/password account exists for that address, a reset verification code has been generated.',
      });
    }

    const resetCode = String(crypto.randomInt(100000, 999999));
    const resetTokenHash = hashResetCode(resetCode);
    const resetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await db
      .update(users)
      .set({ resetTokenHash, resetExpiresAt })
      .where(eq(users.id, rows[0].id));

    res.json({
      message:
        'Verification code generated (simulated email delivery for demonstration). Enter the 6-digit code below.',
      demoResetCode: resetCode,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Unable to process password reset request.' });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const code = String(req.body?.code ?? '').trim();
    const newPassword = String(req.body?.newPassword ?? '');

    if (!email || !code || newPassword.length < 6) {
      return res.status(400).json({
        error: 'Email, 6-digit code, and a new password (min 6 chars) are required.',
      });
    }

    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (rows.length === 0) {
      return res.status(400).json({ error: 'Invalid verification code or email.' });
    }

    const user = rows[0];
    if (
      !user.resetTokenHash ||
      !user.resetExpiresAt ||
      user.resetExpiresAt.getTime() < Date.now()
    ) {
      return res.status(400).json({ error: 'Verification code has expired.' });
    }

    if (hashResetCode(code) !== user.resetTokenHash) {
      return res.status(400).json({ error: 'Invalid verification code.' });
    }

    const passwordHash = hashPassword(newPassword);
    await db
      .update(users)
      .set({
        passwordHash,
        resetTokenHash: null,
        resetExpiresAt: null,
      })
      .where(eq(users.id, user.id));

    res.json({ message: 'Password updated successfully. You can now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Unable to reset password.' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.userRecord });
});

app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.userRecord!.id;
    const name = String(req.body?.name ?? '').trim();
    const phone = String(req.body?.phone ?? '').trim() || null;
    const city = String(req.body?.city ?? '').trim() || 'Mumbai';

    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }

    const updated = await db
      .update(users)
      .set({ name, phone, city })
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        uid: users.uid,
        name: users.name,
        email: users.email,
        phone: users.phone,
        city: users.city,
        role: users.role,
      });

    res.json({ user: updated[0] });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// ==================== PUBLIC CATALOG & SHOWS ====================

app.get('/api/movies', async (req, res) => {
  try {
    await ensureSeedData();

    const search = String(req.query.search ?? '').trim().toLowerCase();
    const genre = String(req.query.genre ?? '').trim();
    const language = String(req.query.language ?? '').trim();
    const status = String(req.query.status ?? '').trim();
    const sort = String(req.query.sort ?? 'popularity').trim();

    let allMovies = await db.select().from(movies);

    if (search) {
      allMovies = allMovies.filter(
        (m) =>
          m.title.toLowerCase().includes(search) ||
          m.genre.toLowerCase().includes(search) ||
          m.language.toLowerCase().includes(search)
      );
    }
    if (genre && genre !== 'All') {
      allMovies = allMovies.filter(
        (m) => m.genre.toLowerCase() === genre.toLowerCase()
      );
    }
    if (language && language !== 'All') {
      allMovies = allMovies.filter(
        (m) => m.language.toLowerCase() === language.toLowerCase()
      );
    }
    if (status && status !== 'all') {
      allMovies = allMovies.filter((m) => m.status === status);
    }

    if (sort === 'rating') {
      allMovies.sort((a, b) => b.rating - a.rating);
    } else if (sort === 'release_date') {
      allMovies.sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    } else {
      allMovies.sort((a, b) => b.popularityScore - a.popularityScore);
    }

    res.json({ movies: allMovies });
  } catch (error) {
    console.error('Failed to fetch movies:', error);
    res.status(500).json({ error: 'Failed to load movies.' });
  }
});

app.get('/api/movies/:id', async (req, res) => {
  try {
    await ensureSeedData();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid movie ID.' });
    }

    const rows = await db.select().from(movies).where(eq(movies.id, id)).limit(1);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Movie not found.' });
    }

    res.json({ movie: rows[0] });
  } catch (error) {
    console.error('Failed to load movie detail:', error);
    res.status(500).json({ error: 'Failed to load movie details.' });
  }
});

app.get('/api/cities', async (_req, res) => {
  try {
    await ensureSeedData();
    const rows = await db.select({ city: cinemas.city }).from(cinemas);
    const uniqueCities = Array.from(new Set(rows.map((r) => r.city))).sort();
    res.json({ cities: uniqueCities });
  } catch (error) {
    console.error('Failed to fetch cities:', error);
    res.status(500).json({ error: 'Failed to load cities.' });
  }
});

app.get('/api/cinemas', async (req, res) => {
  try {
    await ensureSeedData();
    const city = String(req.query.city ?? '').trim();
    const search = String(req.query.search ?? '').trim().toLowerCase();

    const allCinemas = await db.select().from(cinemas);
    const allScreens = await db.select().from(screens);

    let filtered = allCinemas;
    if (city && city !== 'All') {
      filtered = filtered.filter(
        (c) => c.city.toLowerCase() === city.toLowerCase()
      );
    }
    if (search) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          c.city.toLowerCase().includes(search) ||
          c.address.toLowerCase().includes(search)
      );
    }

    const result = filtered.map((cinema) => ({
      ...cinema,
      screens: allScreens.filter((s) => s.cinemaId === cinema.id),
    }));

    res.json({ cinemas: result });
  } catch (error) {
    console.error('Failed to fetch cinemas:', error);
    res.status(500).json({ error: 'Failed to load cinemas.' });
  }
});

app.get('/api/shows', async (req, res) => {
  try {
    await ensureSeedData();
    const movieId = req.query.movieId ? Number(req.query.movieId) : null;
    const city = String(req.query.city ?? '').trim();
    const date = String(req.query.date ?? '').trim();
    const cinemaId = req.query.cinemaId ? Number(req.query.cinemaId) : null;

    const showRows = await db
      .select({
        id: shows.id,
        movieId: shows.movieId,
        screenId: shows.screenId,
        showDate: shows.showDate,
        showTime: shows.showTime,
        format: shows.format,
        language: shows.language,
        isActive: shows.isActive,
        screenName: screens.name,
        totalRows: screens.totalRows,
        seatsPerRow: screens.seatsPerRow,
        silverPrice: screens.silverPrice,
        goldPrice: screens.goldPrice,
        platinumPrice: screens.platinumPrice,
        cinemaId: cinemas.id,
        cinemaName: cinemas.name,
        cinemaCity: cinemas.city,
        cinemaAddress: cinemas.address,
        cinemaFacilities: cinemas.facilities,
        movieTitle: movies.title,
      })
      .from(shows)
      .innerJoin(screens, eq(shows.screenId, screens.id))
      .innerJoin(cinemas, eq(screens.cinemaId, cinemas.id))
      .innerJoin(movies, eq(shows.movieId, movies.id))
      .where(eq(shows.isActive, true));

    const bookedCounts = await db
      .select({
        showId: bookingSeats.showId,
        bookedCount: sql<number>`count(*)::int`,
      })
      .from(bookingSeats)
      .groupBy(bookingSeats.showId);

    const bookedMap = new Map(
      bookedCounts.map((b) => [b.showId, b.bookedCount])
    );

    const blockedCounts = await db
      .select({
        screenId: seats.screenId,
        blockedCount: sql<number>`count(*)::int`,
      })
      .from(seats)
      .where(eq(seats.isBlocked, true))
      .groupBy(seats.screenId);

    const blockedMap = new Map(
      blockedCounts.map((b) => [b.screenId, b.blockedCount])
    );

    const filtered = showRows
      .filter((s) => {
        if (movieId && s.movieId !== movieId) return false;
        if (city && city !== 'All' && s.cinemaCity.toLowerCase() !== city.toLowerCase()) {
          return false;
        }
        if (date && s.showDate !== date) return false;
        if (cinemaId && s.cinemaId !== cinemaId) return false;
        return true;
      })
      .map((s) => {
        const totalCapacity = s.totalRows * s.seatsPerRow;
        const unavailable =
          (bookedMap.get(s.id) ?? 0) + (blockedMap.get(s.screenId) ?? 0);
        return {
          ...s,
          totalCapacity,
          availableSeats: Math.max(0, totalCapacity - unavailable),
        };
      });

    res.json({ shows: filtered });
  } catch (error) {
    console.error('Failed to load shows:', error);
    res.status(500).json({ error: 'Failed to load showtimes.' });
  }
});

app.get('/api/shows/:id/seats', async (req, res) => {
  try {
    await ensureSeedData();
    const showId = Number(req.params.id);
    if (!Number.isInteger(showId) || showId <= 0) {
      return res.status(400).json({ error: 'Invalid show ID.' });
    }

    const showRows = await db
      .select({
        id: shows.id,
        movieId: shows.movieId,
        screenId: shows.screenId,
        showDate: shows.showDate,
        showTime: shows.showTime,
        format: shows.format,
        language: shows.language,
        isActive: shows.isActive,
        screenName: screens.name,
        totalRows: screens.totalRows,
        seatsPerRow: screens.seatsPerRow,
        silverPrice: screens.silverPrice,
        goldPrice: screens.goldPrice,
        platinumPrice: screens.platinumPrice,
        cinemaId: cinemas.id,
        cinemaName: cinemas.name,
        cinemaCity: cinemas.city,
        cinemaAddress: cinemas.address,
        movieTitle: movies.title,
        moviePosterUrl: movies.posterUrl,
        movieCertificate: movies.certificate,
        movieDurationMins: movies.durationMins,
      })
      .from(shows)
      .innerJoin(screens, eq(shows.screenId, screens.id))
      .innerJoin(cinemas, eq(screens.cinemaId, cinemas.id))
      .innerJoin(movies, eq(shows.movieId, movies.id))
      .where(eq(shows.id, showId))
      .limit(1);

    if (showRows.length === 0) {
      return res.status(404).json({ error: 'Show not found.' });
    }

    const showInfo = showRows[0];
    const screenSeats = await db
      .select()
      .from(seats)
      .where(eq(seats.screenId, showInfo.screenId));

    const bookedSeatRows = await db
      .select({ seatId: bookingSeats.seatId })
      .from(bookingSeats)
      .where(eq(bookingSeats.showId, showId));

    const bookedSet = new Set(bookedSeatRows.map((b) => b.seatId));

    const mappedSeats = screenSeats
      .sort((a, b) =>
        a.rowLabel === b.rowLabel
          ? a.seatNumber - b.seatNumber
          : a.rowLabel.localeCompare(b.rowLabel)
      )
      .map((st) => {
        const price =
          st.category === 'Silver'
            ? showInfo.silverPrice
            : st.category === 'Gold'
              ? showInfo.goldPrice
              : showInfo.platinumPrice;
        let status: 'available' | 'booked' | 'blocked' = 'available';
        if (st.isBlocked) status = 'blocked';
        else if (bookedSet.has(st.id)) status = 'booked';

        return {
          ...st,
          price,
          status,
        };
      });

    res.json({
      show: showInfo,
      seats: mappedSeats,
    });
  } catch (error) {
    console.error('Failed to fetch seats:', error);
    res.status(500).json({ error: 'Failed to load seat map.' });
  }
});

// ==================== BOOKINGS & SIMULATED PAYMENTS ====================

app.post('/api/bookings', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userRecord = req.userRecord!;
    const showId = Number(req.body?.showId);
    const rawSeatIds: unknown[] = Array.isArray(req.body?.seatIds)
      ? req.body.seatIds
      : [];
    const seatIds: number[] = Array.from(
      new Set<number>(rawSeatIds.map((id) => Number(id)))
    ).filter((id) => Number.isInteger(id) && id > 0);

    const paymentMethod = String(req.body?.paymentMethod ?? 'Simulated Card').trim();
    const customerName =
      String(req.body?.customerName ?? userRecord.name).trim() || userRecord.name;
    const customerEmail =
      String(req.body?.customerEmail ?? userRecord.email).trim() || userRecord.email;

    if (!Number.isInteger(showId) || showId <= 0) {
      return res.status(400).json({ error: 'Valid show selection is required.' });
    }
    if (seatIds.length === 0 || seatIds.length > 10) {
      return res
        .status(400)
        .json({ error: 'Please select between 1 and 10 seats.' });
    }

    const allowedMethods = [
      'Simulated Card',
      'Simulated UPI',
      'Simulated NetBanking',
    ];
    const safePaymentMethod = allowedMethods.includes(paymentMethod)
      ? paymentMethod
      : 'Simulated Card';

    const result = await db.transaction(async (tx) => {
      const showRows = await tx
        .select({
          id: shows.id,
          movieId: shows.movieId,
          screenId: shows.screenId,
          showDate: shows.showDate,
          showTime: shows.showTime,
          format: shows.format,
          language: shows.language,
          isActive: shows.isActive,
          screenName: screens.name,
          silverPrice: screens.silverPrice,
          goldPrice: screens.goldPrice,
          platinumPrice: screens.platinumPrice,
          cinemaName: cinemas.name,
          cinemaCity: cinemas.city,
          cinemaAddress: cinemas.address,
          movieTitle: movies.title,
          moviePosterUrl: movies.posterUrl,
          movieCertificate: movies.certificate,
        })
        .from(shows)
        .innerJoin(screens, eq(shows.screenId, screens.id))
        .innerJoin(cinemas, eq(screens.cinemaId, cinemas.id))
        .innerJoin(movies, eq(shows.movieId, movies.id))
        .where(eq(shows.id, showId))
        .limit(1);

      if (showRows.length === 0 || !showRows[0].isActive) {
        return { status: 404 as const, error: 'Selected showtime is unavailable.' };
      }
      const showInfo = showRows[0];

      // Lock the requested seat rows in this screen
      const selectedSeatRows = await tx
        .select()
        .from(seats)
        .where(
          and(
            eq(seats.screenId, showInfo.screenId),
            inArray(seats.id, seatIds)
          )
        )
        .for('update');

      if (selectedSeatRows.length !== seatIds.length) {
        return {
          status: 400 as const,
          error: 'One or more selected seats do not belong to this screen.',
        };
      }

      if (selectedSeatRows.some((s) => s.isBlocked)) {
        return {
          status: 409 as const,
          error: 'One or more selected seats are blocked by cinema maintenance.',
        };
      }

      const alreadyBooked = await tx
        .select({ seatCode: bookingSeats.seatCode })
        .from(bookingSeats)
        .where(
          and(
            eq(bookingSeats.showId, showId),
            inArray(bookingSeats.seatId, seatIds)
          )
        );

      if (alreadyBooked.length > 0) {
        return {
          status: 409 as const,
          error: `Seats ${alreadyBooked.map((b) => b.seatCode).join(', ')} were just booked by another guest. Please select other seats.`,
        };
      }

      const seatItems = selectedSeatRows.map((st) => {
        const price =
          st.category === 'Silver'
            ? showInfo.silverPrice
            : st.category === 'Gold'
              ? showInfo.goldPrice
              : showInfo.platinumPrice;
        return {
          seatId: st.id,
          seatCode: st.seatCode,
          category: st.category,
          price,
        };
      });

      const subtotal = seatItems.reduce((sum, s) => sum + s.price, 0);
      const convenienceFee = seatItems.length * 35;
      const totalAmount = subtotal + convenienceFee;

      const bookingRef = `CB-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;
      const transactionRef = `SIM-TXN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

      const insertedBooking = await tx
        .insert(bookings)
        .values({
          bookingRef,
          userId: userRecord.id,
          showId,
          customerName,
          customerEmail,
          totalAmount,
          convenienceFee,
          status: 'confirmed',
        })
        .returning();

      const booking = insertedBooking[0];

      await tx.insert(bookingSeats).values(
        seatItems.map((s) => ({
          bookingId: booking.id,
          showId,
          seatId: s.seatId,
          seatCode: s.seatCode,
          category: s.category,
          price: s.price,
        }))
      );

      const insertedPayment = await tx
        .insert(payments)
        .values({
          bookingId: booking.id,
          transactionRef,
          paymentMethod: safePaymentMethod,
          amount: totalAmount,
          status: 'simulated_success',
          isSimulated: true,
        })
        .returning();

      return {
        status: 201 as const,
        booking: {
          ...booking,
          seats: seatItems,
          payment: insertedPayment[0],
          show: showInfo,
        },
      };
    });

    if ('error' in result) {
      return res.status(result.status).json({ error: result.error });
    }

    res.status(201).json({ booking: result.booking });
  } catch (error: unknown) {
    const pgErr = error as { code?: string };
    if (pgErr?.code === '23505') {
      return res.status(409).json({
        error:
          'Those seats were just reserved in a concurrent booking. Please choose different seats.',
      });
    }
    console.error('Booking creation error:', error);
    res.status(500).json({ error: 'Unable to complete booking. Please try again.' });
  }
});

app.get('/api/bookings/my', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.userRecord!.id;

    const userBookings = await db
      .select({
        id: bookings.id,
        bookingRef: bookings.bookingRef,
        showId: bookings.showId,
        customerName: bookings.customerName,
        customerEmail: bookings.customerEmail,
        totalAmount: bookings.totalAmount,
        convenienceFee: bookings.convenienceFee,
        status: bookings.status,
        createdAt: bookings.createdAt,
        showDate: shows.showDate,
        showTime: shows.showTime,
        format: shows.format,
        language: shows.language,
        screenName: screens.name,
        cinemaName: cinemas.name,
        cinemaCity: cinemas.city,
        cinemaAddress: cinemas.address,
        movieTitle: movies.title,
        moviePosterUrl: movies.posterUrl,
        movieCertificate: movies.certificate,
      })
      .from(bookings)
      .innerJoin(shows, eq(bookings.showId, shows.id))
      .innerJoin(screens, eq(shows.screenId, screens.id))
      .innerJoin(cinemas, eq(screens.cinemaId, cinemas.id))
      .innerJoin(movies, eq(shows.movieId, movies.id))
      .where(eq(bookings.userId, userId))
      .orderBy(desc(bookings.createdAt));

    if (userBookings.length === 0) {
      return res.json({ bookings: [] });
    }

    const bookingIds = userBookings.map((b) => b.id);
    const allBookingSeats = await db
      .select()
      .from(bookingSeats)
      .where(inArray(bookingSeats.bookingId, bookingIds));

    const allPayments = await db
      .select()
      .from(payments)
      .where(inArray(payments.bookingId, bookingIds));

    const enriched = userBookings.map((b) => ({
      ...b,
      seats: allBookingSeats.filter((s) => s.bookingId === b.id),
      payment: allPayments.find((p) => p.bookingId === b.id) || null,
    }));

    res.json({ bookings: enriched });
  } catch (error) {
    console.error('Failed to fetch user bookings:', error);
    res.status(500).json({ error: 'Failed to load your bookings.' });
  }
});

app.post('/api/bookings/:id/cancel', requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = Number(req.params.id);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return res.status(400).json({ error: 'Invalid booking ID.' });
    }

    const result = await db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, bookingId))
        .limit(1);

      if (rows.length === 0) {
        return { status: 404 as const, error: 'Booking not found.' };
      }

      const booking = rows[0];
      if (
        booking.userId !== req.userRecord!.id &&
        req.userRecord!.role !== 'admin'
      ) {
        return { status: 403 as const, error: 'Access denied.' };
      }

      if (booking.status === 'cancelled') {
        return { status: 400 as const, error: 'Booking is already cancelled.' };
      }

      await tx
        .update(bookings)
        .set({ status: 'cancelled' })
        .where(eq(bookings.id, bookingId));

      await tx.delete(bookingSeats).where(eq(bookingSeats.bookingId, bookingId));

      return { status: 200 as const };
    });

    if ('error' in result) {
      return res.status(result.status).json({ error: result.error });
    }

    res.json({ message: 'Booking cancelled and seats released.' });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ error: 'Failed to cancel booking.' });
  }
});

// ==================== CONTACT FORM ====================

app.post('/api/contact', async (req, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const subject = String(req.body?.subject ?? '').trim();
    const message = String(req.body?.message ?? '').trim();

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'All contact form fields are required.' });
    }

    const inserted = await db
      .insert(contactMessages)
      .values({ name, email, subject, message })
      .returning();

    res.status(201).json({
      message: 'Your inquiry has been received. Our concierge team will respond shortly.',
      contact: inserted[0],
    });
  } catch (error) {
    console.error('Contact form error:', error);
    res.status(500).json({ error: 'Failed to submit inquiry.' });
  }
});

// ==================== ADMIN ROUTES ====================

app.get('/api/admin/stats', requireAuth, requireAdmin, async (_req, res) => {
  try {
    await ensureSeedData();

    const bookingStats = await db
      .select({
        totalBookings: sql<number>`count(*)::int`,
        confirmedBookings: sql<number>`count(*) filter (where ${bookings.status} = 'confirmed')::int`,
        totalRevenue: sql<number>`coalesce(sum(case when ${bookings.status} = 'confirmed' then ${bookings.totalAmount} else 0 end), 0)::int`,
      })
      .from(bookings);

    const ticketsSoldRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(bookingSeats);

    const movieCountRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(movies);

    const cinemaCountRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(cinemas);

    const showCountRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(shows);

    const revenueByMovie = await db
      .select({
        movieId: movies.id,
        movieTitle: movies.title,
        bookingsCount: sql<number>`count(${bookings.id})::int`,
        revenue: sql<number>`coalesce(sum(case when ${bookings.status} = 'confirmed' then ${bookings.totalAmount} else 0 end), 0)::int`,
      })
      .from(movies)
      .leftJoin(shows, eq(shows.movieId, movies.id))
      .leftJoin(bookings, eq(bookings.showId, shows.id))
      .groupBy(movies.id, movies.title)
      .orderBy(desc(sql`coalesce(sum(case when ${bookings.status} = 'confirmed' then ${bookings.totalAmount} else 0 end), 0)`));

    res.json({
      stats: {
        totalBookings: bookingStats[0]?.totalBookings ?? 0,
        confirmedBookings: bookingStats[0]?.confirmedBookings ?? 0,
        totalRevenue: bookingStats[0]?.totalRevenue ?? 0,
        ticketsSold: ticketsSoldRows[0]?.count ?? 0,
        activeMovies: movieCountRows[0]?.count ?? 0,
        totalCinemas: cinemaCountRows[0]?.count ?? 0,
        totalShows: showCountRows[0]?.count ?? 0,
      },
      revenueByMovie,
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Failed to load dashboard statistics.' });
  }
});

app.post('/api/admin/movies', requireAuth, requireAdmin, async (req, res) => {
  try {
    const title = String(req.body?.title ?? '').trim();
    const description = String(req.body?.description ?? '').trim();
    const posterUrl = String(req.body?.posterUrl ?? 'svg:meridian-zero').trim();
    const bannerUrl = String(
      req.body?.bannerUrl ?? '/src/assets/images/hero_banner_odyssey_1796054656560.jpg'
    ).trim();
    const genre = String(req.body?.genre ?? 'Drama').trim();
    const language = String(req.body?.language ?? 'English').trim();
    const durationMins = Number(req.body?.durationMins ?? 120);
    const releaseDate = String(
      req.body?.releaseDate ?? new Date().toISOString().slice(0, 10)
    ).trim();
    const rating = Number(req.body?.rating ?? 8.0);
    const status =
      req.body?.status === 'upcoming' ? 'upcoming' : 'now_showing';
    const isRecommended = Boolean(req.body?.isRecommended);
    const isFeatured = Boolean(req.body?.isFeatured);
    const certificate = String(req.body?.certificate ?? 'UA').trim();
    const castCrew = Array.isArray(req.body?.castCrew) ? req.body.castCrew : [];

    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required.' });
    }
    if (!isValidMediaUrl(posterUrl) || !isValidMediaUrl(bannerUrl)) {
      return res.status(400).json({ error: 'Invalid poster or banner URL.' });
    }

    const slug = `${slugify(title)}-${crypto.randomInt(100, 999)}`;

    const inserted = await db
      .insert(movies)
      .values({
        title,
        slug,
        description,
        posterUrl,
        bannerUrl,
        genre,
        language,
        durationMins: Number.isFinite(durationMins) && durationMins > 0 ? durationMins : 120,
        releaseDate,
        rating: Number.isFinite(rating) ? Math.min(10, Math.max(1, rating)) : 8.0,
        popularityScore: 85,
        status,
        isRecommended,
        isFeatured,
        certificate,
        castCrew,
      })
      .returning();

    res.status(201).json({ movie: inserted[0] });
  } catch (error) {
    console.error('Admin add movie error:', error);
    res.status(500).json({ error: 'Failed to create movie.' });
  }
});

app.put('/api/admin/movies/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid movie ID.' });
    }

    const title = String(req.body?.title ?? '').trim();
    const description = String(req.body?.description ?? '').trim();
    const posterUrl = String(req.body?.posterUrl ?? '').trim();
    const bannerUrl = String(req.body?.bannerUrl ?? '').trim();
    const genre = String(req.body?.genre ?? '').trim();
    const language = String(req.body?.language ?? '').trim();
    const durationMins = Number(req.body?.durationMins ?? 120);
    const releaseDate = String(req.body?.releaseDate ?? '').trim();
    const rating = Number(req.body?.rating ?? 8.0);
    const status =
      req.body?.status === 'upcoming' ? 'upcoming' : 'now_showing';
    const isRecommended = Boolean(req.body?.isRecommended);
    const isFeatured = Boolean(req.body?.isFeatured);
    const certificate = String(req.body?.certificate ?? 'UA').trim();

    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required.' });
    }
    if (
      (posterUrl && !isValidMediaUrl(posterUrl)) ||
      (bannerUrl && !isValidMediaUrl(bannerUrl))
    ) {
      return res.status(400).json({ error: 'Invalid poster or banner URL.' });
    }

    const updated = await db
      .update(movies)
      .set({
        title,
        description,
        ...(posterUrl ? { posterUrl } : {}),
        ...(bannerUrl ? { bannerUrl } : {}),
        genre: genre || 'Drama',
        language: language || 'English',
        durationMins: Number.isFinite(durationMins) && durationMins > 0 ? durationMins : 120,
        releaseDate: releaseDate || new Date().toISOString().slice(0, 10),
        rating: Number.isFinite(rating) ? Math.min(10, Math.max(1, rating)) : 8.0,
        status,
        isRecommended,
        isFeatured,
        certificate,
      })
      .where(eq(movies.id, id))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: 'Movie not found.' });
    }

    res.json({ movie: updated[0] });
  } catch (error) {
    console.error('Admin update movie error:', error);
    res.status(500).json({ error: 'Failed to update movie.' });
  }
});

app.delete('/api/admin/movies/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid movie ID.' });
    }
    const deleted = await db
      .delete(movies)
      .where(eq(movies.id, id))
      .returning({ id: movies.id });

    if (deleted.length === 0) {
      return res.status(404).json({ error: 'Movie not found.' });
    }
    res.json({ message: 'Movie deleted.' });
  } catch (error) {
    console.error('Admin delete movie error:', error);
    res.status(500).json({ error: 'Failed to delete movie.' });
  }
});

app.post('/api/admin/cinemas', requireAuth, requireAdmin, async (req, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const city = String(req.body?.city ?? '').trim();
    const address = String(req.body?.address ?? '').trim();
    const screenName = String(req.body?.screenName ?? 'Audi 1 Laser').trim();
    const silverPrice = Number(req.body?.silverPrice ?? 240);
    const goldPrice = Number(req.body?.goldPrice ?? 360);
    const platinumPrice = Number(req.body?.platinumPrice ?? 520);
    const facilities = Array.isArray(req.body?.facilities)
      ? req.body.facilities.map(String)
      : ['4K Laser', 'Dolby Atmos'];

    if (!name || !city || !address) {
      return res.status(400).json({ error: 'Cinema name, city, and address are required.' });
    }

    const created = await db.transaction(async (tx) => {
      const insertedCinema = await tx
        .insert(cinemas)
        .values({ name, city, address, facilities })
        .returning();

      const cinema = insertedCinema[0];

      const insertedScreen = await tx
        .insert(screens)
        .values({
          cinemaId: cinema.id,
          name: screenName,
          totalRows: 8,
          seatsPerRow: 12,
          silverPrice: Number.isFinite(silverPrice) ? silverPrice : 240,
          goldPrice: Number.isFinite(goldPrice) ? goldPrice : 360,
          platinumPrice: Number.isFinite(platinumPrice) ? platinumPrice : 520,
        })
        .returning();

      const screen = insertedScreen[0];
      await tx
        .insert(seats)
        .values(buildSeatDefinitions(screen.id, screen.totalRows, screen.seatsPerRow));

      return { ...cinema, screens: [screen] };
    });

    res.status(201).json({ cinema: created });
  } catch (error) {
    console.error('Admin add cinema error:', error);
    res.status(500).json({ error: 'Failed to create cinema.' });
  }
});

app.delete('/api/admin/cinemas/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid cinema ID.' });
    }
    const deleted = await db
      .delete(cinemas)
      .where(eq(cinemas.id, id))
      .returning({ id: cinemas.id });

    if (deleted.length === 0) {
      return res.status(404).json({ error: 'Cinema not found.' });
    }
    res.json({ message: 'Cinema removed.' });
  } catch (error) {
    console.error('Admin delete cinema error:', error);
    res.status(500).json({ error: 'Failed to remove cinema.' });
  }
});

app.post('/api/admin/shows', requireAuth, requireAdmin, async (req, res) => {
  try {
    const movieId = Number(req.body?.movieId);
    const screenId = Number(req.body?.screenId);
    const showDate = String(req.body?.showDate ?? '').trim();
    const showTime = String(req.body?.showTime ?? '').trim();
    const format = String(req.body?.format ?? '2D').trim();
    const language = String(req.body?.language ?? 'English').trim();

    if (!movieId || !screenId || !showDate || !showTime) {
      return res.status(400).json({
        error: 'Movie, screen, date, and showtime are required.',
      });
    }

    const inserted = await db
      .insert(shows)
      .values({
        movieId,
        screenId,
        showDate,
        showTime,
        format,
        language,
        isActive: true,
      })
      .returning();

    res.status(201).json({ show: inserted[0] });
  } catch (error) {
    console.error('Admin add show error:', error);
    res.status(500).json({ error: 'Failed to schedule showtime.' });
  }
});

app.delete('/api/admin/shows/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid show ID.' });
    }
    const deleted = await db
      .delete(shows)
      .where(eq(shows.id, id))
      .returning({ id: shows.id });

    if (deleted.length === 0) {
      return res.status(404).json({ error: 'Show not found.' });
    }
    res.json({ message: 'Show deleted.' });
  } catch (error) {
    console.error('Admin delete show error:', error);
    res.status(500).json({ error: 'Failed to delete show.' });
  }
});

app.get('/api/admin/screens/:id/seats', requireAuth, requireAdmin, async (req, res) => {
  try {
    const screenId = Number(req.params.id);
    if (!Number.isInteger(screenId) || screenId <= 0) {
      return res.status(400).json({ error: 'Invalid screen ID.' });
    }
    const screenSeats = await db
      .select()
      .from(seats)
      .where(eq(seats.screenId, screenId));

    screenSeats.sort((a, b) =>
      a.rowLabel === b.rowLabel
        ? a.seatNumber - b.seatNumber
        : a.rowLabel.localeCompare(b.rowLabel)
    );

    res.json({ seats: screenSeats });
  } catch (error) {
    console.error('Admin screen seats error:', error);
    res.status(500).json({ error: 'Failed to load screen seats.' });
  }
});

app.patch('/api/admin/seats/:id/toggle-block', requireAuth, requireAdmin, async (req, res) => {
  try {
    const seatId = Number(req.params.id);
    if (!Number.isInteger(seatId) || seatId <= 0) {
      return res.status(400).json({ error: 'Invalid seat ID.' });
    }

    const existing = await db
      .select()
      .from(seats)
      .where(eq(seats.id, seatId))
      .limit(1);

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Seat not found.' });
    }

    const updated = await db
      .update(seats)
      .set({ isBlocked: !existing[0].isBlocked })
      .where(eq(seats.id, seatId))
      .returning();

    res.json({ seat: updated[0] });
  } catch (error) {
    console.error('Admin toggle seat block error:', error);
    res.status(500).json({ error: 'Failed to update seat availability.' });
  }
});

app.get('/api/admin/bookings', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: bookings.id,
        bookingRef: bookings.bookingRef,
        customerName: bookings.customerName,
        customerEmail: bookings.customerEmail,
        totalAmount: bookings.totalAmount,
        convenienceFee: bookings.convenienceFee,
        status: bookings.status,
        createdAt: bookings.createdAt,
        showDate: shows.showDate,
        showTime: shows.showTime,
        movieTitle: movies.title,
        cinemaName: cinemas.name,
        cinemaCity: cinemas.city,
        screenName: screens.name,
      })
      .from(bookings)
      .innerJoin(shows, eq(bookings.showId, shows.id))
      .innerJoin(screens, eq(shows.screenId, screens.id))
      .innerJoin(cinemas, eq(screens.cinemaId, cinemas.id))
      .innerJoin(movies, eq(shows.movieId, movies.id))
      .orderBy(desc(bookings.createdAt))
      .limit(100);

    const bookingIds = rows.map((r) => r.id);
    const seatRows =
      bookingIds.length > 0
        ? await db
            .select()
            .from(bookingSeats)
            .where(inArray(bookingSeats.bookingId, bookingIds))
        : [];

    const enriched = rows.map((b) => ({
      ...b,
      seats: seatRows.filter((s) => s.bookingId === b.id),
    }));

    res.json({ bookings: enriched });
  } catch (error) {
    console.error('Admin bookings error:', error);
    res.status(500).json({ error: 'Failed to fetch customer bookings.' });
  }
});

// ==================== VITE / STATIC SERVER ====================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CineBook server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

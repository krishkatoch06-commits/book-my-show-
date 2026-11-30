import { sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  bookings,
  bookingSeats,
  cinemas,
  movies,
  payments,
  screens,
  seats,
  shows,
  users,
} from './schema.ts';

let isSeeded = false;
let seedPromise: Promise<void> | null = null;

export function buildSeatDefinitions(
  screenId: number,
  totalRows: number,
  seatsPerRow: number
) {
  const rows: Array<{
    screenId: number;
    rowLabel: string;
    seatNumber: number;
    seatCode: string;
    category: 'Silver' | 'Gold' | 'Platinum';
    isBlocked: boolean;
  }> = [];

  const silverCutoff = Math.max(1, Math.floor(totalRows * 0.375));
  const goldCutoff = Math.max(silverCutoff + 1, Math.floor(totalRows * 0.75));

  for (let r = 0; r < totalRows; r++) {
    const rowLabel = String.fromCharCode(65 + r);
    let category: 'Silver' | 'Gold' | 'Platinum' = 'Platinum';
    if (r < silverCutoff) {
      category = 'Silver';
    } else if (r < goldCutoff) {
      category = 'Gold';
    }

    for (let s = 1; s <= seatsPerRow; s++) {
      rows.push({
        screenId,
        rowLabel,
        seatNumber: s,
        seatCode: `${rowLabel}${s}`,
        category,
        isBlocked: false,
      });
    }
  }
  return rows;
}

function getDateOffset(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

export async function ensureSeedData(): Promise<void> {
  if (isSeeded) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const existingCount = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(movies);

      if ((existingCount[0]?.count ?? 0) > 0) {
        isSeeded = true;
        return;
      }

      await db.transaction(async (tx) => {
        const doubleCheck = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(movies);
        if ((doubleCheck[0]?.count ?? 0) > 0) {
          return;
        }

        const insertedMovies = await tx
          .insert(movies)
          .values([
            {
              title: 'Eclipse Horizon',
              slug: 'eclipse-horizon',
              description:
                'When a rogue gravitational anomaly threatens an outer-rim research station orbiting a dying ringed planet, Commander Elena Vance leads a perilous descent into the corona to restore humanity’s deep-space lifeline.',
              posterUrl: '/src/assets/images/poster_eclipse_horizon_1796054657891.jpg',
              bannerUrl: '/src/assets/images/hero_banner_odyssey_1796054656560.jpg',
              genre: 'Sci-Fi',
              language: 'English',
              durationMins: 148,
              releaseDate: getDateOffset(-12),
              rating: 9.1,
              votesCount: 48200,
              popularityScore: 99,
              status: 'now_showing',
              isRecommended: true,
              isFeatured: true,
              certificate: 'UA',
              castCrew: [
                { name: 'Clara Mercer', role: 'Commander Elena Vance', type: 'Cast' },
                { name: 'Arjun Kapoor', role: 'Dr. Kabir Sen', type: 'Cast' },
                { name: 'Marcus Thorne', role: 'Flight Director Sato', type: 'Cast' },
                { name: 'Vikramaditya Rao', role: 'Director', type: 'Crew' },
                { name: 'Hans Lindqvist', role: 'Original Score', type: 'Crew' },
              ],
            },
            {
              title: 'The Velvet Alibi',
              slug: 'the-velvet-alibi',
              description:
                'Across rain-slicked midnight boulevards and smoky jazz cellars, a disgraced forensic archivist uncovers an encrypted reel linking a vanished diplomat to the city’s most elusive syndicate.',
              posterUrl: '/src/assets/images/poster_velvet_alibi_1796054657770.jpg',
              bannerUrl: '/src/assets/images/poster_velvet_alibi_1796054657770.jpg',
              genre: 'Thriller',
              language: 'English',
              durationMins: 126,
              releaseDate: getDateOffset(-6),
              rating: 8.7,
              votesCount: 29400,
              popularityScore: 92,
              status: 'now_showing',
              isRecommended: true,
              isFeatured: false,
              certificate: 'A',
              castCrew: [
                { name: 'Julian Moreau', role: 'Inspector Henri Laurent', type: 'Cast' },
                { name: 'Nadia Varma', role: 'Claire Delacroix', type: 'Cast' },
                { name: 'Siddharth Menon', role: 'Director', type: 'Crew' },
                { name: 'Rhea D’Souza', role: 'Cinematography', type: 'Crew' },
              ],
            },
            {
              title: 'Monsoon Rhapsody',
              slug: 'monsoon-rhapsody',
              description:
                'Two estranged conservatory musicians reunite during an unforgettable coastal monsoon week in Mumbai, racing against an expiring residency visa to finish the symphony they abandoned five years ago.',
              posterUrl: '/src/assets/images/poster_monsoon_rhapsody_1796054658281.jpg',
              bannerUrl: '/src/assets/images/poster_monsoon_rhapsody_1796054658281.jpg',
              genre: 'Romance',
              language: 'Hindi',
              durationMins: 134,
              releaseDate: getDateOffset(-9),
              rating: 8.9,
              votesCount: 36100,
              popularityScore: 95,
              status: 'now_showing',
              isRecommended: true,
              isFeatured: false,
              certificate: 'U',
              castCrew: [
                { name: 'Rohan Malhotra', role: 'Aarav Deshmukh', type: 'Cast' },
                { name: 'Meera Iyer', role: 'Tara Kulkarni', type: 'Cast' },
                { name: 'Ananya Sen', role: 'Director', type: 'Crew' },
                { name: 'Pritam Chakraborty', role: 'Music Director', type: 'Crew' },
              ],
            },
            {
              title: 'The Iron Chronicle',
              slug: 'the-iron-chronicle',
              description:
                'Set along storm-battered western sea forts in the 17th century, an exiled naval tactician rallies coastal defenders against an armada laying siege to the peninsula.',
              posterUrl: '/src/assets/images/poster_iron_chronicle_1796054658014.jpg',
              bannerUrl: '/src/assets/images/poster_iron_chronicle_1796054658014.jpg',
              genre: 'Action',
              language: 'Hindi',
              durationMins: 158,
              releaseDate: getDateOffset(-14),
              rating: 8.5,
              votesCount: 51800,
              popularityScore: 94,
              status: 'now_showing',
              isRecommended: false,
              isFeatured: false,
              certificate: 'UA',
              castCrew: [
                { name: 'Vikram Singhania', role: 'Senapati Rudra', type: 'Cast' },
                { name: 'Kavya Nair', role: 'Rani Devika', type: 'Cast' },
                { name: 'Karthik Subramanian', role: 'Director', type: 'Crew' },
                { name: 'A. S. Murthy', role: 'Production Design', type: 'Crew' },
              ],
            },
            {
              title: 'The Glass Garden',
              slug: 'the-glass-garden',
              description:
                'A young botanist discovers a drifting stained-glass conservatory suspended above the cloud line, where every rare blossom preserves a forgotten memory of the earth below.',
              posterUrl: '/src/assets/images/poster_glass_garden_1796054658712.jpg',
              bannerUrl: '/src/assets/images/poster_glass_garden_1796054658712.jpg',
              genre: 'Animation',
              language: 'English',
              durationMins: 112,
              releaseDate: getDateOffset(-4),
              rating: 9.0,
              votesCount: 22900,
              popularityScore: 90,
              status: 'now_showing',
              isRecommended: true,
              isFeatured: false,
              certificate: 'U',
              castCrew: [
                { name: 'Hana Takahashi', role: 'Sora (Voice)', type: 'Cast' },
                { name: 'Dev Patel', role: 'Keeper Orion (Voice)', type: 'Cast' },
                { name: 'Kenji Watanabe', role: 'Director', type: 'Crew' },
              ],
            },
            {
              title: 'Midnight Frequency',
              slug: 'midnight-frequency',
              description:
                'A late-night radio host in Shimla begins receiving shortwave transmissions from a mountain observatory abandoned thirty winters ago, unravelling a town-wide silence.',
              posterUrl: 'svg:midnight-frequency',
              bannerUrl: '/src/assets/images/hero_banner_odyssey_1796054656560.jpg',
              genre: 'Mystery',
              language: 'Hindi',
              durationMins: 121,
              releaseDate: getDateOffset(-2),
              rating: 8.4,
              votesCount: 14500,
              popularityScore: 84,
              status: 'now_showing',
              isRecommended: false,
              isFeatured: false,
              certificate: 'UA',
              castCrew: [
                { name: 'Ishaan Verma', role: 'Kabir Raina', type: 'Cast' },
                { name: 'Zoya Akhtar', role: 'Meenakshi', type: 'Cast' },
                { name: 'Prakash Jha', role: 'Director', type: 'Crew' },
              ],
            },
            {
              title: 'Meridian Zero',
              slug: 'meridian-zero',
              description:
                'When global submarine fiber corridors go dark simultaneously, a crisis cartographer has twelve hours to trace the signal across three continents before international markets reopen.',
              posterUrl: 'svg:meridian-zero',
              bannerUrl: '/src/assets/images/hero_banner_odyssey_1796054656560.jpg',
              genre: 'Thriller',
              language: 'English',
              durationMins: 140,
              releaseDate: getDateOffset(18),
              rating: 8.8,
              votesCount: 11200,
              popularityScore: 87,
              status: 'upcoming',
              isRecommended: true,
              isFeatured: false,
              certificate: 'UA',
              castCrew: [
                { name: 'Elena Rostova', role: 'Dr. Mara Vance', type: 'Cast' },
                { name: 'Raghav Menon', role: 'Nikhil Rao', type: 'Cast' },
                { name: 'Neeraj Pandey', role: 'Director', type: 'Crew' },
              ],
            },
            {
              title: 'Saffron & Silk',
              slug: 'saffron-and-silk',
              description:
                'Three generations of Banarasi master weavers fight to protect an heirloom loom archive from industrial buyout while preparing a collection for a global heritage showcase.',
              posterUrl: 'svg:saffron-silk',
              bannerUrl: '/src/assets/images/poster_monsoon_rhapsody_1796054658281.jpg',
              genre: 'Drama',
              language: 'Hindi',
              durationMins: 132,
              releaseDate: getDateOffset(26),
              rating: 8.6,
              votesCount: 8900,
              popularityScore: 82,
              status: 'upcoming',
              isRecommended: false,
              isFeatured: false,
              certificate: 'U',
              castCrew: [
                { name: 'Shabana Mirza', role: 'Amma Begum', type: 'Cast' },
                { name: 'Aditi Rao', role: 'Noor', type: 'Cast' },
                { name: 'Mira Nair', role: 'Director', type: 'Crew' },
              ],
            },
          ])
          .returning();

        const insertedCinemas = await tx
          .insert(cinemas)
          .values([
            {
              name: 'CineBook IMAX Phoenix Palladium',
              city: 'Mumbai',
              address: 'High Street Phoenix, Lower Parel, Mumbai 400013',
              facilities: ['IMAX Laser', 'Dolby Atmos', 'Recliners', 'Gourmet Lounge'],
            },
            {
              name: 'CineBook Luxe Bandra',
              city: 'Mumbai',
              address: 'Linking Road, Bandra West, Mumbai 400050',
              facilities: ['4K Laser', 'Dolby Atmos', 'Valet Parking'],
            },
            {
              name: 'CineBook Director’s Cut Ambience',
              city: 'Delhi NCR',
              address: 'Ambience Mall, Vasant Kunj, New Delhi 110070',
              facilities: ['Dolby Vision', 'Atmos Sound', 'VIP Lounge'],
            },
            {
              name: 'CineBook Orion Grand',
              city: 'Bengaluru',
              address: 'Brigade Gateway, Rajajinagar, Bengaluru 560055',
              facilities: ['IMAX Laser', 'Onyx LED', 'Wheelchair Access'],
            },
            {
              name: 'CineBook Pavillion Premiere',
              city: 'Pune',
              address: 'Senapati Bapat Road, Shivajinagar, Pune 411016',
              facilities: ['4K Laser', 'Dolby Atmos', 'Recliners'],
            },
            {
              name: 'CineBook Jubilee Hills',
              city: 'Hyderabad',
              address: 'Road No. 36, Jubilee Hills, Hyderabad 500033',
              facilities: ['IMAX Laser', 'Dolby Atmos', 'Cafe Bar'],
            },
          ])
          .returning();

        const screenSpecs = [
          {
            cinemaId: insertedCinemas[0].id,
            name: 'IMAX Laser Hall 1',
            totalRows: 8,
            seatsPerRow: 12,
            silverPrice: 280,
            goldPrice: 420,
            platinumPrice: 640,
          },
          {
            cinemaId: insertedCinemas[0].id,
            name: 'Audi 2 Dolby Atmos',
            totalRows: 8,
            seatsPerRow: 12,
            silverPrice: 240,
            goldPrice: 360,
            platinumPrice: 520,
          },
          {
            cinemaId: insertedCinemas[1].id,
            name: 'Royale Screen 1',
            totalRows: 8,
            seatsPerRow: 12,
            silverPrice: 260,
            goldPrice: 390,
            platinumPrice: 580,
          },
          {
            cinemaId: insertedCinemas[2].id,
            name: 'Atmos Premiere 1',
            totalRows: 8,
            seatsPerRow: 12,
            silverPrice: 250,
            goldPrice: 380,
            platinumPrice: 560,
          },
          {
            cinemaId: insertedCinemas[3].id,
            name: 'IMAX Onyx Hall',
            totalRows: 8,
            seatsPerRow: 12,
            silverPrice: 270,
            goldPrice: 410,
            platinumPrice: 610,
          },
          {
            cinemaId: insertedCinemas[4].id,
            name: 'Dolby Vision 1',
            totalRows: 8,
            seatsPerRow: 12,
            silverPrice: 210,
            goldPrice: 320,
            platinumPrice: 480,
          },
          {
            cinemaId: insertedCinemas[5].id,
            name: 'Laser 4K Audi 1',
            totalRows: 8,
            seatsPerRow: 12,
            silverPrice: 220,
            goldPrice: 340,
            platinumPrice: 490,
          },
        ];

        const insertedScreens = await tx
          .insert(screens)
          .values(screenSpecs)
          .returning();

        for (const scr of insertedScreens) {
          const seatDefs = buildSeatDefinitions(
            scr.id,
            scr.totalRows,
            scr.seatsPerRow
          );
          await tx.insert(seats).values(seatDefs).onConflictDoNothing();
        }

        const nowShowingMovies = insertedMovies.filter(
          (m) => m.status === 'now_showing'
        );

        const timeSlots = [
          { time: '10:30 AM', format: '2D' },
          { time: '01:45 PM', format: 'Dolby Atmos' },
          { time: '05:15 PM', format: 'IMAX 2D' },
          { time: '08:30 PM', format: 'Dolby Atmos' },
          { time: '10:45 PM', format: '2D' },
        ];

        const showValues: Array<{
          movieId: number;
          screenId: number;
          showDate: string;
          showTime: string;
          format: string;
          language: string;
          isActive: boolean;
        }> = [];

        for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
          const showDate = getDateOffset(dayOffset);
          for (let mIdx = 0; mIdx < nowShowingMovies.length; mIdx++) {
            const movie = nowShowingMovies[mIdx];
            for (let sIdx = 0; sIdx < insertedScreens.length; sIdx++) {
              const scr = insertedScreens[sIdx];
              const slotA = timeSlots[(mIdx + sIdx) % timeSlots.length];
              const slotB = timeSlots[(mIdx + sIdx + 2) % timeSlots.length];

              showValues.push({
                movieId: movie.id,
                screenId: scr.id,
                showDate,
                showTime: slotA.time,
                format: scr.name.includes('IMAX') ? 'IMAX 2D' : slotA.format,
                language: movie.language,
                isActive: true,
              });

              if ((mIdx + sIdx) % 2 === 0) {
                showValues.push({
                  movieId: movie.id,
                  screenId: scr.id,
                  showDate,
                  showTime: slotB.time,
                  format: slotB.format,
                  language: movie.language,
                  isActive: true,
                });
              }
            }
          }
        }

        const insertedShows = await tx.insert(shows).values(showValues).returning();

        // Create a demo guest user + initial confirmed bookings so seat availability & admin analytics show realistic pre-booked seats
        const demoUserRows = await tx
          .insert(users)
          .values({
            uid: 'demo-guest-001',
            name: 'Aarav Sharma',
            email: 'aarav.guest@cinebook.demo',
            phone: '+91 98201 44210',
            city: 'Mumbai',
            role: 'user',
          })
          .onConflictDoNothing()
          .returning();

        const demoUser = demoUserRows[0];
        if (demoUser && insertedShows.length > 0) {
          const sampleShows = insertedShows.slice(0, 6);
          for (let i = 0; i < sampleShows.length; i++) {
            const sh = sampleShows[i];
            const scr = insertedScreens.find((s) => s.id === sh.screenId);
            if (!scr) continue;

            const screenSeats = await tx
              .select()
              .from(seats)
              .where(sql`${seats.screenId} = ${scr.id}`);

            const pickedSeats = screenSeats.filter((st) =>
              ['D5', 'D6', 'E6', 'E7'].includes(st.seatCode)
            );
            if (pickedSeats.length === 0) continue;

            const ticketTotal = pickedSeats.reduce((acc, st) => {
              if (st.category === 'Silver') return acc + scr.silverPrice;
              if (st.category === 'Gold') return acc + scr.goldPrice;
              return acc + scr.platinumPrice;
            }, 0);
            const fee = pickedSeats.length * 35;
            const totalAmount = ticketTotal + fee;

            const bookingRows = await tx
              .insert(bookings)
              .values({
                bookingRef: `CB-2026-100${i + 1}`,
                userId: demoUser.id,
                showId: sh.id,
                customerName: demoUser.name,
                customerEmail: demoUser.email,
                totalAmount,
                convenienceFee: fee,
                status: 'confirmed',
              })
              .returning();

            const createdBooking = bookingRows[0];
            await tx.insert(bookingSeats).values(
              pickedSeats.map((st) => ({
                bookingId: createdBooking.id,
                showId: sh.id,
                seatId: st.id,
                seatCode: st.seatCode,
                category: st.category,
                price:
                  st.category === 'Silver'
                    ? scr.silverPrice
                    : st.category === 'Gold'
                      ? scr.goldPrice
                      : scr.platinumPrice,
              }))
            );

            await tx.insert(payments).values({
              bookingId: createdBooking.id,
              transactionRef: `SIM-TXN-2026-880${i + 1}`,
              paymentMethod: 'Simulated UPI',
              amount: totalAmount,
              status: 'simulated_success',
              isSimulated: true,
            });
          }
        }
      });

      isSeeded = true;
    } catch (error) {
      seedPromise = null;
      console.error('Database seeding failed:', error);
      throw new Error('Failed to initialize catalog data.', { cause: error });
    }
  })();

  return seedPromise;
}

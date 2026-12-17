import bcrypt from 'bcrypt';
import { pool } from './pool.js';

function isoOffset(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function seed() {
  const { rows: existing } = await pool.query('SELECT COUNT(*)::int AS cnt FROM users');
  if (existing[0].cnt > 0) {
    console.log('Database already seeded. Skipping.');
    await pool.end();
    return;
  }

  const hash = await bcrypt.hash('demo1234', 10);

  const { rows: users } = await pool.query(
    `INSERT INTO users (name, email, password_hash, phone, community) VALUES
      ('Aarav Mehta', 'aarav@campus.edu', $1, '+91 98765 11111', 'Hostel A'),
      ('Priya Sharma', 'priya@campus.edu', $1, '+91 98765 22222', 'Hostel A'),
      ('Rohan Verma', 'rohan@campus.edu', $1, '+91 98765 33333', 'Hostel B'),
      ('Neha Kapoor', 'neha@greenres.org', $1, '+91 98765 44444', 'Green Residency')
     RETURNING id, name`,
    [hash]
  );

  const [aarav, priya, rohan, neha] = users;

  const { rows: items } = await pool.query(
    `INSERT INTO items (owner_id, title, category, description, condition_note, image_url) VALUES
      ($1, 'Bosch Cordless Drill Kit', 'Tools', '12V drill with Phillips, flathead, and masonry bits in a carry case.', 'Fully charged, works like new', 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=600'),
      ($1, 'Decathlon 2-Person Camping Tent', 'Sports & Outdoors', 'Lightweight waterproof dome tent, easy 5-minute pitch.', 'Clean, all pegs and poles included', 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=600'),
      ($1, 'Casio fx-991EX Scientific Calculator', 'Books & Study', 'ClassWiz scientific calculator, permitted for engineering exams.', 'Fresh battery, no scratches', 'https://images.unsplash.com/photo-1587145820266-a5951ee6f620?w=600'),
      ($1, 'USB-C to HDMI & Ethernet Hub', 'Electronics', 'Multiport adapter for Mac/Windows laptops, great for presentations.', 'Minor scuffs, works reliably', NULL),
      ($2, 'Philips Hand Blender', 'Kitchen', '250W immersion blender for smoothies, soups, and cold coffee.', 'Washed and sanitized after every use', 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=600'),
      ($2, 'Navy Blazer (Size M)', 'Clothing & Formal Wear', 'Tailored slim-fit blazer for placements, interviews, and formal dinners.', 'Dry-cleaned, please return on hanger', 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=600'),
      ($2, 'Badminton Racket Pair + Shuttlecocks', 'Sports & Outdoors', 'Two Yonex carbon rackets with a tube of nylon shuttles.', 'Fresh grip tape on both', 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=600'),
      ($2, 'Introduction to Algorithms (CLRS)', 'Books & Study', '4th edition hardcover, helpful for interview prep and coursework.', 'Clean pages, no highlights', 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=600'),
      ($3, 'Folding Step Ladder (4-Step)', 'Tools', 'Sturdy aluminum ladder for hanging lights, curtains, or shelf access.', 'Rubber feet intact', NULL),
      ($3, 'JBL Flip 5 Bluetooth Speaker', 'Electronics', 'Portable waterproof speaker for hostel movie nights or picnics.', 'Holds 8+ hours of charge', 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600'),
      ($3, 'Electric Kettle (1.5L)', 'Kitchen', 'Stainless steel fast-boil kettle for tea, coffee, or noodles.', 'Descaled recently', NULL),
      ($4, 'Yoga Mat + Foam Roller', 'Sports & Outdoors', '6mm non-slip mat with carrying strap and medium-density roller.', 'Wiped down, very clean', 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600'),
      ($4, 'Black Formal Saree & Blouse', 'Clothing & Formal Wear', 'Classic georgette saree for cultural events and farewells.', 'Pressed and ready to wear', NULL)
     RETURNING id, title`,
    [aarav.id, priya.id, rohan.id, neha.id]
  );

  // 2 returned loans with reviews + 1 active overdue loan + 1 pending request
  const { rows: loans } = await pool.query(
    `INSERT INTO loans (item_id, borrower_id, start_date, end_date, status, request_message, handover_note, return_note) VALUES
      ($1, $5, $7::date, $8::date, 'returned', 'Need to mount a bookshelf in my room.', 'Charged battery and 4 bits included.', 'Returned clean and fully charged!'),
      ($2, $6, $9::date, $10::date, 'returned', 'Weekend trek with friends.', 'All 8 pegs and rainfly packed.', 'Dried and folded neatly, thanks!'),
      ($3, $5, $11::date, $12::date, 'active', 'Midterm exam prep.', 'Cover included.', NULL),
      ($4, $6, $13::date, $14::date, 'requested', 'Need for Friday project demo.', NULL, NULL)
     RETURNING id`,
    [
      items[0].id, // Bosch Drill (Aarav)
      items[1].id, // Tent (Aarav)
      items[2].id, // Casio Calculator (Aarav)
      items[3].id, // USB-C Hub (Aarav)
      priya.id,    // borrower 1
      rohan.id,    // borrower 2
      isoOffset(-20), isoOffset(-17),
      isoOffset(-12), isoOffset(-10),
      isoOffset(-5), isoOffset(-2),
      isoOffset(1), isoOffset(3),
    ]
  );

  await pool.query(
    `INSERT INTO reviews (loan_id, reviewer_id, reviewee_id, rating, comment) VALUES
      ($1, $3, $4, 5, 'Super helpful and the drill worked great!'),
      ($1, $4, $3, 5, 'Returned on time and in perfect condition.'),
      ($2, $5, $4, 5, 'Tent was clean and easy to set up.'),
      ($2, $4, $5, 4, 'Took great care of the gear.')`,
    [loans[0].id, loans[1].id, priya.id, aarav.id, rohan.id]
  );

  console.log('Seed complete: 4 users, 13 items, 4 loans, 4 reviews.');
  await pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});

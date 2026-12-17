import bcrypt from 'bcrypt';
import { pool } from '../../db/pool.js';
import { AppError } from '../../middleware/error.js';
import { cleanString, isValidEmail } from '../../middleware/validate.js';

export async function signup({ name, email, password, phone, community }) {
  const cleanName = cleanString(name, 100);
  const cleanEmail = cleanString(email, 200).toLowerCase();
  const cleanPhone = cleanString(phone, 30);
  const cleanCommunity = cleanString(community, 100);

  if (!cleanName) throw new AppError(400, 'Name is required');
  if (!isValidEmail(cleanEmail)) throw new AppError(400, 'Valid email is required');
  if (typeof password !== 'string' || password.length < 6) {
    throw new AppError(400, 'Password must be at least 6 characters');
  }
  if (!cleanPhone) throw new AppError(400, 'Phone number is required');
  if (!cleanCommunity) throw new AppError(400, 'Community is required');

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, phone, community)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, community, created_at`,
      [cleanName, cleanEmail, passwordHash, cleanPhone, cleanCommunity]
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError(409, 'An account with this email already exists');
    }
    throw err;
  }
}

export async function login({ email, password }) {
  const cleanEmail = cleanString(email, 200).toLowerCase();
  if (!isValidEmail(cleanEmail) || typeof password !== 'string' || !password) {
    throw new AppError(400, 'Email and password are required');
  }

  const { rows } = await pool.query(
    `SELECT id, name, email, password_hash, community, created_at
     FROM users WHERE email = $1`,
    [cleanEmail]
  );
  const user = rows[0];
  if (!user) throw new AppError(401, 'Invalid email or password');

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) throw new AppError(401, 'Invalid email or password');

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    community: user.community,
    created_at: user.created_at,
  };
}

export async function getMe(userId) {
  const { rows } = await pool.query(
    `SELECT id, name, email, community, created_at
     FROM users WHERE id = $1`,
    [userId]
  );
  if (!rows[0]) throw new AppError(404, 'User not found');
  return rows[0];
}

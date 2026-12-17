import { pool } from '../../db/pool.js';
import { AppError } from '../../middleware/error.js';

export async function getTrustStats(userId) {
  const { rows } = await pool.query(
    `SELECT
       (SELECT ROUND(AVG(rating)::numeric, 1)::float FROM reviews WHERE reviewee_id = $1) AS avg_rating,
       (SELECT COUNT(*)::int FROM reviews WHERE reviewee_id = $1) AS review_count,
       (SELECT COUNT(*)::int FROM loans l
        JOIN items i ON i.id = l.item_id
        WHERE l.status = 'returned' AND (l.borrower_id = $1 OR i.owner_id = $1)) AS completed_loans`,
    [userId]
  );
  return rows[0] || { avg_rating: null, review_count: 0, completed_loans: 0 };
}

export async function getPublicProfile(userId) {
  const { rows: userRows } = await pool.query(
    `SELECT id, name, community, created_at FROM users WHERE id = $1`,
    [userId]
  );
  if (!userRows[0]) throw new AppError(404, 'User not found');

  const stats = await getTrustStats(userId);

  const { rows: items } = await pool.query(
    `SELECT id, title, category, condition_note, image_url, is_active, created_at
     FROM items
     WHERE owner_id = $1 AND is_active = true
     ORDER BY created_at DESC`,
    [userId]
  );

  const { rows: reviews } = await pool.query(
    `SELECT r.id, r.rating, r.comment, r.created_at,
            u.id AS reviewer_id, u.name AS reviewer_name,
            i.id AS item_id, i.title AS item_title
     FROM reviews r
     JOIN users u ON u.id = r.reviewer_id
     JOIN loans l ON l.id = r.loan_id
     JOIN items i ON i.id = l.item_id
     WHERE r.reviewee_id = $1
     ORDER BY r.created_at DESC
     LIMIT 20`,
    [userId]
  );

  return {
    ...userRows[0],
    ...stats,
    items,
    reviews,
  };
}

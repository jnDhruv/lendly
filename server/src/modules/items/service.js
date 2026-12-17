import { config } from '../../config.js';
import { pool } from '../../db/pool.js';
import { AppError } from '../../middleware/error.js';
import { cleanString, todayUTC } from '../../middleware/validate.js';
import { getTrustStats } from '../users/service.js';

export async function listItems({ q, category, scope, page = 1, userCommunity }) {
  const conditions = ['i.is_active = true'];
  const params = [];

  if (q && cleanString(q, 100)) {
    params.push(`%${cleanString(q, 100)}%`);
    conditions.push(`(i.title ILIKE $${params.length} OR COALESCE(i.description, '') ILIKE $${params.length})`);
  }

  if (category && category !== 'All') {
    params.push(category);
    conditions.push(`i.category = $${params.length}`);
  }

  if (scope !== 'all' && userCommunity) {
    params.push(userCommunity);
    conditions.push(`u.community = $${params.length}`);
  }

  const today = todayUTC();
  params.push(today);
  const todayIdx = params.length;

  const pageNum = Math.max(1, Number(page) || 1);
  const limit = config.pageSize;
  const offset = (pageNum - 1) * limit;

  params.push(limit, offset);
  const limitIdx = params.length - 1;
  const offsetIdx = params.length;

  const whereClause = conditions.join(' AND ');

  const { rows } = await pool.query(
    `SELECT
       i.id, i.owner_id, i.title, i.category, i.description, i.condition_note,
       i.image_url, i.is_active, i.created_at,
       u.name AS owner_name, u.community AS owner_community,
       (SELECT ROUND(AVG(r.rating)::numeric, 1)::float FROM reviews r WHERE r.reviewee_id = u.id) AS owner_avg_rating,
       (SELECT COUNT(*)::int FROM loans l2 JOIN items i2 ON i2.id = l2.item_id
        WHERE l2.status = 'returned' AND (l2.borrower_id = u.id OR i2.owner_id = u.id)) AS owner_completed_loans,
       EXISTS (
         SELECT 1 FROM loans l3
         WHERE l3.item_id = i.id
           AND l3.status IN ('approved', 'active')
           AND l3.start_date <= $${todayIdx}::date
           AND l3.end_date >= $${todayIdx}::date
       ) AS is_on_loan
     FROM items i
     JOIN users u ON u.id = i.owner_id
     WHERE ${whereClause}
     ORDER BY i.created_at DESC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    params
  );

  return rows;
}

export async function listMyItems(ownerId) {
  const today = todayUTC();
  const { rows } = await pool.query(
    `SELECT
       i.id, i.owner_id, i.title, i.category, i.description, i.condition_note,
       i.image_url, i.is_active, i.created_at,
       EXISTS (
         SELECT 1 FROM loans l
         WHERE l.item_id = i.id
           AND l.status IN ('approved', 'active')
           AND l.start_date <= $2::date
           AND l.end_date >= $2::date
       ) AS is_on_loan
     FROM items i
     WHERE i.owner_id = $1
     ORDER BY i.created_at DESC`,
    [ownerId, today]
  );
  return rows;
}

export async function getItemById(itemId) {
  const today = todayUTC();
  const { rows } = await pool.query(
    `SELECT
       i.id, i.owner_id, i.title, i.category, i.description, i.condition_note,
       i.image_url, i.is_active, i.created_at,
       u.name AS owner_name, u.community AS owner_community, u.created_at AS owner_created_at,
       EXISTS (
         SELECT 1 FROM loans l
         WHERE l.item_id = i.id
           AND l.status IN ('approved', 'active')
           AND l.start_date <= $2::date
           AND l.end_date >= $2::date
       ) AS is_on_loan
     FROM items i
     JOIN users u ON u.id = i.owner_id
     WHERE i.id = $1`,
    [itemId, today]
  );
  const item = rows[0];
  if (!item) throw new AppError(404, 'Item not found');

  const ownerStats = await getTrustStats(item.owner_id);

  const { rows: ownerReviews } = await pool.query(
    `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS reviewer_name
     FROM reviews r
     JOIN users u ON u.id = r.reviewer_id
     WHERE r.reviewee_id = $1
     ORDER BY r.created_at DESC
     LIMIT 5`,
    [item.owner_id]
  );

  const { rows: blockedDates } = await pool.query(
    `SELECT start_date::text, end_date::text, status
     FROM loans
     WHERE item_id = $1 AND status IN ('approved', 'active') AND end_date >= $2::date
     ORDER BY start_date ASC`,
    [itemId, today]
  );

  return {
    ...item,
    owner: {
      id: item.owner_id,
      name: item.owner_name,
      community: item.owner_community,
      created_at: item.owner_created_at,
      ...ownerStats,
    },
    owner_reviews: ownerReviews,
    blocked_dates: blockedDates,
  };
}

export async function createItem(ownerId, body) {
  const title = cleanString(body.title, 120);
  const category = cleanString(body.category, 60);
  const description = cleanString(body.description, 1000) || null;
  const conditionNote = cleanString(body.condition_note, 300) || null;
  const imageUrl = cleanString(body.image_url, 500) || null;

  if (!title) throw new AppError(400, 'Title is required');
  if (!category || !config.categories.includes(category)) {
    throw new AppError(400, 'Please select a valid category');
  }

  const { rows } = await pool.query(
    `INSERT INTO items (owner_id, title, category, description, condition_note, image_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [ownerId, title, category, description, conditionNote, imageUrl]
  );
  return rows[0];
}

export async function updateItem(itemId, userId, body) {
  const { rows: existing } = await pool.query(`SELECT * FROM items WHERE id = $1`, [itemId]);
  if (!existing[0]) throw new AppError(404, 'Item not found');
  if (existing[0].owner_id !== userId) {
    throw new AppError(403, 'Only the item owner can edit this item');
  }

  const cur = existing[0];
  const title = body.title !== undefined ? cleanString(body.title, 120) : cur.title;
  const category = body.category !== undefined ? cleanString(body.category, 60) : cur.category;
  const description = body.description !== undefined ? (cleanString(body.description, 1000) || null) : cur.description;
  const conditionNote = body.condition_note !== undefined ? (cleanString(body.condition_note, 300) || null) : cur.condition_note;
  const imageUrl = body.image_url !== undefined ? (cleanString(body.image_url, 500) || null) : cur.image_url;
  const isActive = body.is_active !== undefined ? Boolean(body.is_active) : cur.is_active;

  if (!title) throw new AppError(400, 'Title is required');
  if (!config.categories.includes(category)) {
    throw new AppError(400, 'Please select a valid category');
  }

  const { rows } = await pool.query(
    `UPDATE items
     SET title = $1, category = $2, description = $3, condition_note = $4, image_url = $5, is_active = $6
     WHERE id = $7
     RETURNING *`,
    [title, category, description, conditionNote, imageUrl, isActive, itemId]
  );
  return rows[0];
}

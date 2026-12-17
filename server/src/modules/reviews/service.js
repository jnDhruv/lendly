import { pool } from '../../db/pool.js';
import { AppError } from '../../middleware/error.js';
import { cleanString } from '../../middleware/validate.js';

export async function createReview(loanId, reviewerId, body) {
  const rating = Number(body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new AppError(400, 'Rating must be a whole number between 1 and 5');
  }
  const comment = cleanString(body?.comment, 500) || null;

  const { rows: loanRows } = await pool.query(
    `SELECT l.id, l.status, l.borrower_id, i.owner_id
     FROM loans l
     JOIN items i ON i.id = l.item_id
     WHERE l.id = $1`,
    [loanId]
  );
  const loan = loanRows[0];
  if (!loan) throw new AppError(404, 'Loan not found');
  if (loan.owner_id !== reviewerId && loan.borrower_id !== reviewerId) {
    throw new AppError(403, 'You are not a party to this loan');
  }
  if (loan.status !== 'returned') {
    throw new AppError(409, 'Reviews can only be left after the item is returned');
  }

  const revieweeId = reviewerId === loan.owner_id ? loan.borrower_id : loan.owner_id;

  try {
    const { rows } = await pool.query(
      `INSERT INTO reviews (loan_id, reviewer_id, reviewee_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [loanId, reviewerId, revieweeId, rating, comment]
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError(409, 'You have already reviewed this loan');
    }
    throw err;
  }
}

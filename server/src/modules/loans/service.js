import { pool } from '../../db/pool.js';
import { AppError } from '../../middleware/error.js';
import { cleanString, todayUTC } from '../../middleware/validate.js';
import { getTrustStats } from '../users/service.js';
import { canRevealContact, canTransition, isLoanOverdue, validateRequestDates } from './rules.js';

function formatLoanRow(row, today) {
  const reveal = canRevealContact(row);
  return {
    id: row.id,
    item_id: row.item_id,
    item_title: row.item_title,
    item_category: row.item_category,
    item_image_url: row.item_image_url,
    item_condition_note: row.item_condition_note,
    owner_id: row.owner_id,
    owner_name: row.owner_name,
    owner_community: row.owner_community,
    owner_phone: reveal ? row.owner_phone : null,
    borrower_id: row.borrower_id,
    borrower_name: row.borrower_name,
    borrower_community: row.borrower_community,
    borrower_phone: reveal ? row.borrower_phone : null,
    start_date: String(row.start_date).slice(0, 10),
    end_date: String(row.end_date).slice(0, 10),
    status: row.status,
    is_overdue: isLoanOverdue(row, today),
    request_message: row.request_message,
    handover_note: row.handover_note,
    return_note: row.return_note,
    issue_note: row.issue_note,
    issue_reported_by: row.issue_reported_by,
    issue_reported_by_name: row.issue_reported_by_name || null,
    issue_reported_at: row.issue_reported_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function requestLoan(itemId, borrowerId, body) {
  const { start_date, end_date, message } = body || {};
  const dateErr = validateRequestDates(start_date, end_date);
  if (dateErr) throw new AppError(400, dateErr);

  const cleanMsg = cleanString(message, 500) || null;

  const { rows: itemRows } = await pool.query(
    `SELECT id, owner_id, is_active FROM items WHERE id = $1`,
    [itemId]
  );
  const item = itemRows[0];
  if (!item) throw new AppError(404, 'Item not found');
  if (!item.is_active) throw new AppError(400, 'This item is currently inactive');
  if (item.owner_id === borrowerId) {
    throw new AppError(400, 'You cannot request your own item');
  }

  const { rows: bookedOverlap } = await pool.query(
    `SELECT id FROM loans
     WHERE item_id = $1
       AND status IN ('approved', 'active')
       AND start_date <= $3::date
       AND end_date >= $2::date
     LIMIT 1`,
    [itemId, start_date, end_date]
  );
  if (bookedOverlap.length > 0) {
    throw new AppError(409, 'These dates overlap with an existing booking');
  }

  const { rows: selfOverlap } = await pool.query(
    `SELECT id FROM loans
     WHERE item_id = $1
       AND borrower_id = $2
       AND status = 'requested'
       AND start_date <= $4::date
       AND end_date >= $3::date
     LIMIT 1`,
    [itemId, borrowerId, start_date, end_date]
  );
  if (selfOverlap.length > 0) {
    throw new AppError(409, 'You already have a pending request for overlapping dates');
  }

  const { rows } = await pool.query(
    `INSERT INTO loans (item_id, borrower_id, start_date, end_date, status, request_message)
     VALUES ($1, $2, $3::date, $4::date, 'requested', $5)
     RETURNING *`,
    [itemId, borrowerId, start_date, end_date, cleanMsg]
  );
  return rows[0];
}

export async function listMyLoans(userId, role) {
  const today = todayUTC();
  const isLender = role === 'lender';
  const where = isLender ? 'i.owner_id = $1' : 'l.borrower_id = $1';

  const { rows } = await pool.query(
    `SELECT l.*,
            i.title AS item_title, i.category AS item_category, i.image_url AS item_image_url,
            i.condition_note AS item_condition_note, i.owner_id,
            owner.name AS owner_name, owner.community AS owner_community, owner.phone AS owner_phone,
            borrower.name AS borrower_name, borrower.community AS borrower_community, borrower.phone AS borrower_phone,
            rep.name AS issue_reported_by_name
     FROM loans l
     JOIN items i ON i.id = l.item_id
     JOIN users owner ON owner.id = i.owner_id
     JOIN users borrower ON borrower.id = l.borrower_id
     LEFT JOIN users rep ON rep.id = l.issue_reported_by
     WHERE ${where}
     ORDER BY l.created_at DESC`,
    [userId]
  );

  const formatted = rows.map((r) => formatLoanRow(r, today));

  if (isLender) {
    const borrowerIds = [...new Set(formatted.map((l) => l.borrower_id))];
    const statsMap = {};
    await Promise.all(
      borrowerIds.map(async (bid) => {
        statsMap[bid] = await getTrustStats(bid);
      })
    );
    return formatted.map((l) => ({ ...l, borrower_trust: statsMap[l.borrower_id] }));
  }

  return formatted;
}

export async function getLoanById(loanId, userId) {
  const today = todayUTC();
  const { rows } = await pool.query(
    `SELECT l.*,
            i.title AS item_title, i.category AS item_category, i.image_url AS item_image_url,
            i.condition_note AS item_condition_note, i.owner_id,
            owner.name AS owner_name, owner.community AS owner_community, owner.phone AS owner_phone,
            borrower.name AS borrower_name, borrower.community AS borrower_community, borrower.phone AS borrower_phone,
            rep.name AS issue_reported_by_name
     FROM loans l
     JOIN items i ON i.id = l.item_id
     JOIN users owner ON owner.id = i.owner_id
     JOIN users borrower ON borrower.id = l.borrower_id
     LEFT JOIN users rep ON rep.id = l.issue_reported_by
     WHERE l.id = $1`,
    [loanId]
  );
  const row = rows[0];
  if (!row) throw new AppError(404, 'Loan not found');
  if (row.owner_id !== userId && row.borrower_id !== userId) {
    throw new AppError(403, 'You are not a party to this loan');
  }

  const [ownerTrust, borrowerTrust, reviewsRes] = await Promise.all([
    getTrustStats(row.owner_id),
    getTrustStats(row.borrower_id),
    pool.query(
      `SELECT r.*, u.name AS reviewer_name
       FROM reviews r
       JOIN users u ON u.id = r.reviewer_id
       WHERE r.loan_id = $1`,
      [loanId]
    ),
  ]);

  return {
    ...formatLoanRow(row, today),
    owner_trust: ownerTrust,
    borrower_trust: borrowerTrust,
    reviews: reviewsRes.rows,
  };
}

export async function approveLoan(loanId, lenderId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: loanRows } = await client.query(
      `SELECT l.*, i.owner_id
       FROM loans l
       JOIN items i ON i.id = l.item_id
       WHERE l.id = $1`,
      [loanId]
    );
    const loan = loanRows[0];
    if (!loan) throw new AppError(404, 'Loan not found');

    // Lock the item row so concurrent approvals serialize cleanly
    await client.query(`SELECT id FROM items WHERE id = $1 FOR UPDATE`, [loan.item_id]);

    const check = canTransition(loan, 'approve', lenderId);
    if (!check.ok) throw new AppError(check.status, check.error);

    const { rows: overlap } = await client.query(
      `SELECT id FROM loans
       WHERE item_id = $1
         AND id <> $2
         AND status IN ('approved', 'active')
         AND start_date <= $4::date
         AND end_date >= $3::date
       LIMIT 1`,
      [loan.item_id, loan.id, loan.start_date, loan.end_date]
    );
    if (overlap.length > 0) {
      throw new AppError(409, 'These dates overlap with an existing booking');
    }

    const { rows: updated } = await client.query(
      `UPDATE loans SET status = 'approved', updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [loanId]
    );

    await client.query('COMMIT');
    return updated[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function transitionLoan(loanId, userId, action, note) {
  const { rows } = await pool.query(
    `SELECT l.*, i.owner_id
     FROM loans l
     JOIN items i ON i.id = l.item_id
     WHERE l.id = $1`,
    [loanId]
  );
  const loan = rows[0];
  if (!loan) throw new AppError(404, 'Loan not found');

  const check = canTransition(loan, action, userId);
  if (!check.ok) throw new AppError(check.status, check.error);

  const cleanNote = cleanString(note, 500) || null;

  if (action === 'handover') {
    const { rows: updated } = await pool.query(
      `UPDATE loans SET status = $1, handover_note = $2, updated_at = now()
       WHERE id = $3 RETURNING *`,
      [check.to, cleanNote, loanId]
    );
    return updated[0];
  }

  if (action === 'return') {
    const { rows: updated } = await pool.query(
      `UPDATE loans SET status = $1, return_note = $2, updated_at = now()
       WHERE id = $3 RETURNING *`,
      [check.to, cleanNote, loanId]
    );
    return updated[0];
  }

  const { rows: updated } = await pool.query(
    `UPDATE loans SET status = $1, updated_at = now()
     WHERE id = $2 RETURNING *`,
    [check.to, loanId]
  );
  return updated[0];
}

export async function reportIssue(loanId, userId, note) {
  const cleanNote = cleanString(note, 500);
  if (!cleanNote) throw new AppError(400, 'Please describe the issue');

  const { rows } = await pool.query(
    `SELECT l.*, i.owner_id
     FROM loans l
     JOIN items i ON i.id = l.item_id
     WHERE l.id = $1`,
    [loanId]
  );
  const loan = rows[0];
  if (!loan) throw new AppError(404, 'Loan not found');
  if (loan.owner_id !== userId && loan.borrower_id !== userId) {
    throw new AppError(403, 'You are not a party to this loan');
  }
  if (!['approved', 'active', 'returned'].includes(loan.status)) {
    throw new AppError(409, 'Issues can only be reported on approved, active, or returned loans');
  }

  const { rows: updated } = await pool.query(
    `UPDATE loans
     SET issue_note = $1, issue_reported_by = $2, issue_reported_at = now(), updated_at = now()
     WHERE id = $3
     RETURNING *`,
    [cleanNote, userId, loanId]
  );
  return updated[0];
}

import { config } from '../../config.js';
import { isValidDateStr, todayUTC } from '../../middleware/validate.js';

export const TRANSITIONS = {
  approve: { from: ['requested'], to: 'approved', actor: 'lender' },
  decline: { from: ['requested'], to: 'declined', actor: 'lender' },
  cancel: { from: ['requested', 'approved'], to: 'cancelled', actor: 'borrower' },
  handover: { from: ['approved'], to: 'active', actor: 'lender' },
  return: { from: ['active'], to: 'returned', actor: 'lender' },
};

export function datesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && aEnd >= bStart;
}

export function validateRequestDates(startDate, endDate, today = todayUTC()) {
  if (!isValidDateStr(startDate) || !isValidDateStr(endDate)) {
    return 'Valid start and end dates (YYYY-MM-DD) are required';
  }
  if (startDate < today) {
    return 'Start date must be today or later';
  }
  if (endDate < startDate) {
    return 'End date must be on or after start date';
  }
  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const endMs = Date.parse(`${endDate}T00:00:00Z`);
  const days = Math.round((endMs - startMs) / 86400000) + 1;
  if (days > config.maxLoanDays) {
    return `Maximum loan length is ${config.maxLoanDays} days`;
  }
  return null;
}

export function canTransition(loan, action, userId) {
  const rule = TRANSITIONS[action];
  if (!rule) return { ok: false, status: 400, error: 'Invalid action' };

  const expectedActorId = rule.actor === 'lender' ? loan.owner_id : loan.borrower_id;
  if (userId !== expectedActorId) {
    return {
      ok: false,
      status: 403,
      error: `Only the ${rule.actor} can ${action} this loan`,
    };
  }
  if (!rule.from.includes(loan.status)) {
    return {
      ok: false,
      status: 409,
      error: `Cannot ${action} a loan that is currently ${loan.status}`,
    };
  }
  return { ok: true, to: rule.to };
}

export function toDateStr(val) {
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

export function isLoanOverdue(loan, today = todayUTC()) {
  return loan.status === 'active' && toDateStr(loan.end_date) < today;
}

export function canRevealContact(loan) {
  return ['approved', 'active', 'returned'].includes(loan.status);
}

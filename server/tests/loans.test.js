import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  canRevealContact,
  canTransition,
  datesOverlap,
  isLoanOverdue,
  validateRequestDates,
} from '../src/modules/loans/rules.js';

describe('Loan state machine and overlap rules', () => {
  it('detects overlapping date ranges including boundary touches', () => {
    assert.equal(datesOverlap('2026-12-20', '2026-12-22', '2026-12-22', '2026-12-24'), true);
    assert.equal(datesOverlap('2026-12-20', '2026-12-25', '2026-12-21', '2026-12-23'), true);
    assert.equal(datesOverlap('2026-12-20', '2026-12-22', '2026-12-23', '2026-12-25'), false);
  });

  it('validates request dates and 14-day maximum length', () => {
    assert.equal(validateRequestDates('2026-12-16', '2026-12-18', '2026-12-17'), 'Start date must be today or later');
    assert.equal(validateRequestDates('2026-12-20', '2026-12-19', '2026-12-17'), 'End date must be on or after start date');
    assert.equal(validateRequestDates('2026-12-17', '2026-12-31', '2026-12-17'), 'Maximum loan length is 14 days');
    assert.equal(validateRequestDates('2026-12-17', '2026-12-30', '2026-12-17'), null);
  });

  it('allows lender to approve/decline requested loan and blocks borrower', () => {
    const loan = { status: 'requested', owner_id: 1, borrower_id: 2 };
    assert.equal(canTransition(loan, 'approve', 1).ok, true);
    assert.equal(canTransition(loan, 'approve', 2).status, 403);
    assert.equal(canTransition(loan, 'decline', 1).to, 'declined');
  });

  it('allows borrower to cancel requested or approved, but not active', () => {
    assert.equal(canTransition({ status: 'requested', owner_id: 1, borrower_id: 2 }, 'cancel', 2).ok, true);
    assert.equal(canTransition({ status: 'approved', owner_id: 1, borrower_id: 2 }, 'cancel', 2).ok, true);
    assert.equal(canTransition({ status: 'active', owner_id: 1, borrower_id: 2 }, 'cancel', 2).status, 409);
  });

  it('enforces handover -> active -> returned lifecycle by lender only', () => {
    assert.equal(canTransition({ status: 'approved', owner_id: 1, borrower_id: 2 }, 'handover', 1).to, 'active');
    assert.equal(canTransition({ status: 'requested', owner_id: 1, borrower_id: 2 }, 'handover', 1).status, 409);
    assert.equal(canTransition({ status: 'active', owner_id: 1, borrower_id: 2 }, 'return', 1).to, 'returned');
    assert.equal(canTransition({ status: 'active', owner_id: 1, borrower_id: 2 }, 'return', 2).status, 403);
  });

  it('computes overdue only when active and end_date is before today', () => {
    assert.equal(isLoanOverdue({ status: 'active', end_date: '2026-12-16' }, '2026-12-17'), true);
    assert.equal(isLoanOverdue({ status: 'active', end_date: '2026-12-17' }, '2026-12-17'), false);
    assert.equal(isLoanOverdue({ status: 'returned', end_date: '2026-12-16' }, '2026-12-17'), false);
  });

  it('reveals contact info only after approval', () => {
    assert.equal(canRevealContact({ status: 'requested' }), false);
    assert.equal(canRevealContact({ status: 'declined' }), false);
    assert.equal(canRevealContact({ status: 'approved' }), true);
    assert.equal(canRevealContact({ status: 'active' }), true);
    assert.equal(canRevealContact({ status: 'returned' }), true);
  });
});

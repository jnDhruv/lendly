import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api.js';
import { LoanActions } from '../components/LoanActions.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { TrustCard } from '../components/TrustCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function nextStepCopy(loan, isLender) {
  if (loan.status === 'requested') {
    return isLender
      ? 'Your turn: review the borrower’s profile and approve or decline this request.'
      : 'Waiting on lender: the lender will review your request soon.';
  }
  if (loan.status === 'approved') {
    return isLender
      ? 'Coordinate pickup using the phone number below, then mark as handed over.'
      : 'Approved! Coordinate pickup with the lender using their phone number below.';
  }
  if (loan.status === 'active') {
    return isLender
      ? 'Item is with the borrower. Mark as returned once you get it back and check its condition.'
      : 'You have this item. Return it on time and in the same condition.';
  }
  if (loan.status === 'returned') {
    return 'Loan complete! Leave a review below to build trust in the community.';
  }
  if (loan.status === 'declined') return 'This request was declined by the lender.';
  if (loan.status === 'cancelled') return 'This request was cancelled by the borrower.';
  return '';
}

export function LoanDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [loan, setLoan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [issueNote, setIssueNote] = useState('');
  const [issueBusy, setIssueBusy] = useState(false);
  const [issueErr, setIssueErr] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewErr, setReviewErr] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    api.get(`/loans/${id}`)
      .then((res) => setLoan(res.loan))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleReportIssue(e) {
    e.preventDefault();
    setIssueErr('');
    setIssueBusy(true);
    try {
      await api.post(`/loans/${id}/report`, { note: issueNote });
      setIssueNote('');
      load();
    } catch (err) {
      setIssueErr(err.message);
    } finally {
      setIssueBusy(false);
    }
  }

  async function handleReview(e) {
    e.preventDefault();
    setReviewErr('');
    setReviewBusy(true);
    try {
      await api.post(`/loans/${id}/review`, { rating, comment });
      setComment('');
      load();
    } catch (err) {
      setReviewErr(err.message);
    } finally {
      setReviewBusy(false);
    }
  }

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />;
  if (error || !loan) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || 'Loan not found'}
      </div>
    );
  }

  const isLender = user.id === loan.owner_id;
  const otherPartyName = isLender ? loan.borrower_name : loan.owner_name;
  const otherPartyPhone = isLender ? loan.borrower_phone : loan.owner_phone;
  const myReview = loan.reviews?.find((r) => r.reviewer_id === user.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link to={`/items/${loan.item_id}`} className="text-xl font-bold text-slate-900 hover:text-emerald-700 hover:underline">
              {loan.item_title}
            </Link>
            <p className="mt-1 text-sm text-slate-600">
              Dates: <span className="font-medium text-slate-900">{loan.start_date}</span> to{' '}
              <span className="font-medium text-slate-900">{loan.end_date}</span>
            </p>
          </div>
          <StatusBadge status={loan.status} isOverdue={loan.is_overdue} hasIssue={Boolean(loan.issue_note)} />
        </div>

        <div className={`rounded-xl border p-3 text-sm ${
          loan.is_overdue ? 'border-red-300 bg-red-50 text-red-900' : 'border-slate-200 bg-slate-50 text-slate-700'
        }`}>
          <span className="font-semibold">What’s next: </span>
          {loan.is_overdue
            ? 'This loan is overdue! Please coordinate the return right away.'
            : nextStepCopy(loan, isLender)}
        </div>

        <LoanActions loan={loan} userId={user.id} onUpdated={load} withNotes />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {isLender ? 'Borrower' : 'Lender'}
          </h2>
          {isLender ? (
            <TrustCard
              userId={loan.borrower_id}
              name={loan.borrower_name}
              community={loan.borrower_community}
              avgRating={loan.borrower_trust?.avg_rating}
              reviewCount={loan.borrower_trust?.review_count}
              completedLoans={loan.borrower_trust?.completed_loans}
            />
          ) : (
            <TrustCard
              userId={loan.owner_id}
              name={loan.owner_name}
              community={loan.owner_community}
              avgRating={loan.owner_trust?.avg_rating}
              reviewCount={loan.owner_trust?.review_count}
              completedLoans={loan.owner_trust?.completed_loans}
            />
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Contact details</h2>
          {otherPartyPhone ? (
            <div>
              <p className="text-sm text-slate-600">{otherPartyName}’s phone:</p>
              <a href={`tel:${otherPartyPhone}`} className="mt-1 inline-block text-lg font-bold text-emerald-700 hover:underline">
                {otherPartyPhone}
              </a>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Phone numbers are hidden until the lender approves this request.
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Notes &amp; condition record</h2>
        <div className="space-y-2 text-sm">
          <p>
            <span className="font-medium text-slate-700">Request message: </span>
            <span className="text-slate-600">{loan.request_message || '—'}</span>
          </p>
          <p>
            <span className="font-medium text-slate-700">Handover note: </span>
            <span className="text-slate-600">{loan.handover_note || '—'}</span>
          </p>
          <p>
            <span className="font-medium text-slate-700">Return note: </span>
            <span className="text-slate-600">{loan.return_note || '—'}</span>
          </p>
        </div>

        {loan.issue_note && (
          <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-semibold">Issue reported by {loan.issue_reported_by_name}</p>
            <p className="mt-1">{loan.issue_note}</p>
          </div>
        )}
      </div>

      {['approved', 'active', 'returned'].includes(loan.status) && !loan.issue_note && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Report an issue</h2>
          <p className="text-xs text-slate-500">Flag damage, missing parts, or a late return so both parties have a clear record.</p>
          {issueErr && <p className="text-xs text-red-600">{issueErr}</p>}
          <form onSubmit={handleReportIssue} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              required
              maxLength={500}
              value={issueNote}
              onChange={(e) => setIssueNote(e.target.value)}
              placeholder="Describe the issue..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={issueBusy}
              className="min-h-[44px] rounded-lg border border-amber-400 bg-amber-50 px-4 text-sm font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              {issueBusy ? 'Submitting...' : 'Flag issue'}
            </button>
          </form>
        </div>
      )}

      {loan.status === 'returned' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Reviews</h2>

          {loan.reviews?.length > 0 && (
            <div className="space-y-2">
              {loan.reviews.map((r) => (
                <div key={r.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-800">{r.reviewer_name}</span>
                    <span className="font-semibold text-amber-600">★ {r.rating}/5</span>
                  </div>
                  {r.comment && <p className="mt-1 text-xs text-slate-600">{r.comment}</p>}
                </div>
              ))}
            </div>
          )}

          {!myReview && (
            <form onSubmit={handleReview} className="space-y-3 border-t border-slate-100 pt-4">
              <p className="text-sm font-medium text-slate-800">Rate your experience with {otherPartyName}</p>
              {reviewErr && <p className="text-xs text-red-600">{reviewErr}</p>}
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`min-h-[44px] min-w-[44px] rounded-lg border text-sm font-semibold cursor-pointer ${
                      rating >= star
                        ? 'border-amber-400 bg-amber-50 text-amber-700'
                        : 'border-slate-200 bg-white text-slate-400'
                    }`}
                  >
                    ★ {star}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Optional comment..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={reviewBusy}
                className="min-h-[44px] rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                {reviewBusy ? 'Submitting...' : 'Submit review'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

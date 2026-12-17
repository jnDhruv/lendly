import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.js';
import { LoanActions } from '../components/LoanActions.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { TrustCard } from '../components/TrustCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function DashboardPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('lender');
  const [lenderLoans, setLenderLoans] = useState([]);
  const [borrowerLoans, setBorrowerLoans] = useState([]);
  const [myItems, setMyItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [lRes, bRes, iRes] = await Promise.all([
        api.get('/loans/mine?role=lender'),
        api.get('/loans/mine?role=borrower'),
        api.get('/items/mine'),
      ]);
      setLenderLoans(lRes.loans || []);
      setBorrowerLoans(bRes.loans || []);
      setMyItems(iRes.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function toggleItemActive(item) {
    try {
      await api.patch(`/items/${item.id}`, { is_active: !item.is_active });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const tabs = [
    { id: 'lender', label: `Requests for my items (${lenderLoans.length})` },
    { id: 'borrower', label: `My borrowings (${borrowerLoans.length})` },
    { id: 'items', label: `My items (${myItems.length})` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <Link
          to="/items/new"
          className="min-h-[44px] inline-flex items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          + Lend an item
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[44px] rounded-lg px-4 text-sm font-medium transition cursor-pointer ${
              tab === t.id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : tab === 'lender' ? (
        lenderLoans.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            No borrow requests for your items yet.
          </div>
        ) : (
          <div className="space-y-3">
            {lenderLoans.map((loan) => (
              <div
                key={loan.id}
                className={`rounded-xl border bg-white p-4 shadow-sm space-y-3 ${
                  loan.is_overdue ? 'border-red-300 bg-red-50/30' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link to={`/loans/${loan.id}`} className="text-base font-semibold text-slate-900 hover:text-emerald-700 hover:underline">
                      {loan.item_title}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {loan.start_date} to {loan.end_date}
                    </p>
                  </div>
                  <StatusBadge status={loan.status} isOverdue={loan.is_overdue} hasIssue={Boolean(loan.issue_note)} />
                </div>

                {loan.borrower_trust && (
                  <TrustCard
                    userId={loan.borrower_id}
                    name={loan.borrower_name}
                    community={loan.borrower_community}
                    avgRating={loan.borrower_trust.avg_rating}
                    reviewCount={loan.borrower_trust.review_count}
                    completedLoans={loan.borrower_trust.completed_loans}
                    compact
                  />
                )}

                {loan.request_message && (
                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 italic">
                    “{loan.request_message}”
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <LoanActions loan={loan} userId={user.id} onUpdated={loadAll} />
                  <Link to={`/loans/${loan.id}`} className="min-h-[44px] inline-flex items-center text-sm font-medium text-emerald-700 hover:underline">
                    View details →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )
      ) : tab === 'borrower' ? (
        borrowerLoans.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            You haven’t requested any items yet.{' '}
            <Link to="/" className="font-semibold text-emerald-700 hover:underline">Browse items</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {borrowerLoans.map((loan) => (
              <div
                key={loan.id}
                className={`rounded-xl border bg-white p-4 shadow-sm space-y-3 ${
                  loan.is_overdue ? 'border-red-300 bg-red-50/30' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link to={`/loans/${loan.id}`} className="text-base font-semibold text-slate-900 hover:text-emerald-700 hover:underline">
                      {loan.item_title}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Lender: {loan.owner_name} ({loan.owner_community}) · {loan.start_date} to {loan.end_date}
                    </p>
                  </div>
                  <StatusBadge status={loan.status} isOverdue={loan.is_overdue} hasIssue={Boolean(loan.issue_note)} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <LoanActions loan={loan} userId={user.id} onUpdated={loadAll} />
                  <Link to={`/loans/${loan.id}`} className="min-h-[44px] inline-flex items-center text-sm font-medium text-emerald-700 hover:underline">
                    View details →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )
      ) : myItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          You haven’t listed any items yet.{' '}
          <Link to="/items/new" className="font-semibold text-emerald-700 hover:underline">Lend your first item</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {myItems.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div>
                <Link to={`/items/${item.id}`} className="text-base font-semibold text-slate-900 hover:text-emerald-700 hover:underline">
                  {item.title}
                </Link>
                <p className="text-xs text-slate-500 mt-0.5">
                  {item.category} · {item.is_active ? (item.is_on_loan ? 'On loan' : 'Active') : 'Inactive (hidden from browse)'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to={`/items/${item.id}/edit`}
                  className="min-h-[44px] inline-flex items-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => toggleItemActive(item)}
                  className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {item.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

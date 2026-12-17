import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api.js';
import { TrustCard } from '../components/TrustCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function ItemDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [startDate, setStartDate] = useState(todayStr());
  const [endDate, setEndDate] = useState(todayStr());
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reqError, setReqError] = useState('');

  useEffect(() => {
    setLoading(true);
    api.get(`/items/${id}`)
      .then((res) => setItem(res.item))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleRequest(e) {
    e.preventDefault();
    setReqError('');
    setSubmitting(true);
    try {
      const res = await api.post(`/items/${id}/request`, {
        start_date: startDate,
        end_date: endDate,
        message,
      });
      navigate(`/loans/${res.loan.id}`);
    } catch (err) {
      setReqError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />;
  if (error || !item) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || 'Item not found'}
      </div>
    );
  }

  const isOwner = user?.id === item.owner_id;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="aspect-[16/10] w-full bg-slate-100">
            {item.image_url ? (
              <img src={item.image_url} alt={item.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-slate-400">No photo provided</div>
            )}
          </div>
          <div className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                {item.category}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  !item.is_active
                    ? 'bg-slate-200 text-slate-700'
                    : item.is_on_loan
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-emerald-600 text-white'
                }`}
              >
                {!item.is_active ? 'Inactive' : item.is_on_loan ? 'Currently on loan' : 'Available'}
              </span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900">{item.title}</h1>

            {item.description && (
              <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">{item.description}</p>
            )}

            {item.condition_note && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm">
                <span className="font-semibold text-slate-800">Condition note: </span>
                <span className="text-slate-700">{item.condition_note}</span>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900">About the lender</h2>
          <TrustCard
            userId={item.owner.id}
            name={item.owner.name}
            community={item.owner.community}
            avgRating={item.owner.avg_rating}
            reviewCount={item.owner.review_count}
            completedLoans={item.owner.completed_loans}
          />
          <p className="text-xs text-slate-500">
            Member since {new Date(item.owner.created_at).toLocaleDateString()}
          </p>

          {item.owner_reviews?.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Recent reviews</h3>
              {item.owner_reviews.map((r) => (
                <div key={r.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-800">{r.reviewer_name}</span>
                    <span className="text-amber-600 font-semibold">★ {r.rating}/5</span>
                  </div>
                  {r.comment && <p className="mt-1 text-slate-600 text-xs">{r.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          {isOwner ? (
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900">This is your item</h2>
              <Link
                to={`/items/${item.id}/edit`}
                className="min-h-[44px] w-full inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Edit or deactivate item
              </Link>
            </div>
          ) : !user ? (
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900">Want to borrow this?</h2>
              <p className="text-sm text-slate-600">Log in or sign up to request dates from {item.owner.name}.</p>
              <Link
                to="/login"
                className="min-h-[44px] w-full inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Log in to request
              </Link>
            </div>
          ) : !item.is_active ? (
            <p className="text-sm text-slate-600">This item is currently inactive and cannot be requested.</p>
          ) : (
            <form onSubmit={handleRequest} className="space-y-4">
              <h2 className="text-base font-semibold text-slate-900">Request to borrow</h2>
              <p className="text-xs text-slate-500">Free community lending · up to 14 days</p>

              {reqError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {reqError}
                </div>
              )}

              <div>
                <label htmlFor="req-start" className="block text-xs font-medium text-slate-700">Start date</label>
                <input
                  id="req-start"
                  type="date"
                  required
                  min={todayStr()}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="req-end" className="block text-xs font-medium text-slate-700">End date</label>
                <input
                  id="req-end"
                  type="date"
                  required
                  min={startDate || todayStr()}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="req-msg" className="block text-xs font-medium text-slate-700">
                  Message to {item.owner.name} <span className="text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="req-msg"
                  rows={3}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Briefly share what you need it for and when you can pick it up."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-lg bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Sending request...' : 'Send borrow request'}
              </button>
            </form>
          )}

          {item.blocked_dates?.length > 0 && (
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-slate-700">Booked dates (unavailable)</p>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                {item.blocked_dates.map((b, i) => (
                  <li key={i} className="rounded bg-amber-50 px-2 py-1 border border-amber-200">
                    {b.start_date} to {b.end_date}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api.js';
import { TrustCard } from '../components/TrustCard.jsx';

export function ProfilePage() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api.get(`/users/${id}`)
      .then((res) => setProfile(res.user))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />;
  if (error || !profile) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || 'User not found'}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{profile.name}</h1>
            <p className="text-sm text-slate-500">
              {profile.community} · Member since {new Date(profile.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>

        <TrustCard
          name={profile.name}
          community={profile.community}
          avgRating={profile.avg_rating}
          reviewCount={profile.review_count}
          completedLoans={profile.completed_loans}
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Items listed ({profile.items?.length || 0})
        </h2>
        {profile.items?.length === 0 ? (
          <p className="text-sm text-slate-500">No active items listed.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {profile.items.map((item) => (
              <Link
                key={item.id}
                to={`/items/${item.id}`}
                className="rounded-xl border border-slate-200 p-3 hover:border-emerald-300 transition"
              >
                <p className="font-semibold text-slate-900 text-sm">{item.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{item.category}</p>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Reviews received ({profile.reviews?.length || 0})
        </h2>
        {profile.reviews?.length === 0 ? (
          <p className="text-sm text-slate-500">No reviews yet.</p>
        ) : (
          <div className="space-y-3">
            {profile.reviews.map((r) => (
              <div key={r.id} className="rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">{r.reviewer_name}</span>
                  <span className="font-semibold text-amber-600">★ {r.rating}/5</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Item: {r.item_title}</p>
                {r.comment && <p className="mt-2 text-slate-700">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

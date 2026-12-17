import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api, CATEGORIES } from '../api.js';
import { ItemCard } from '../components/ItemCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function BrowsePage() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const [scope, setScope] = useState(user ? 'community' : 'all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setScope(user ? 'community' : 'all');
  }, [user]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category !== 'All') params.set('category', category);
    params.set('scope', scope);

    api.get(`/items?${params.toString()}`)
      .then((res) => {
        if (active) setItems(res.items || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [q, category, scope]);

  return (
    <div className="space-y-6">
      {!user && (
        <div className="rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-600 p-6 text-white shadow-sm">
          <h1 className="text-2xl font-bold sm:text-3xl">Borrow from neighbours, lend what sits idle.</h1>
          <p className="mt-2 max-w-2xl text-sm text-emerald-50">
            Drills, tents, calculators, formal wear, and kitchen gear — shared free within your campus or residential community.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/signup" className="min-h-[44px] inline-flex items-center rounded-lg bg-white px-4 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
              Get started
            </Link>
            <Link to="/login" className="min-h-[44px] inline-flex items-center rounded-lg border border-white/40 px-4 text-sm font-semibold text-white hover:bg-white/10">
              Log in
            </Link>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search drills, tents, calculators..."
            aria-label="Search items"
            className="w-full sm:max-w-sm rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none"
          />

          {user && (
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-medium shadow-sm self-start">
              <button
                type="button"
                onClick={() => setScope('community')}
                className={`min-h-[36px] rounded-lg px-3 cursor-pointer ${
                  scope === 'community' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                My community ({user.community})
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`min-h-[36px] rounded-lg px-3 cursor-pointer ${
                  scope === 'all' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All communities
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[36px] rounded-full px-3.5 text-xs font-medium transition cursor-pointer ${
                category === cat
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-medium text-slate-800">No items match your filters.</p>
          <p className="mt-1 text-sm text-slate-500">
            {scope === 'community'
              ? 'Try another category, clear your search, or browse all communities.'
              : 'Try clearing your search or choosing another category.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {(q || category !== 'All') && (
              <button
                type="button"
                onClick={() => { setQ(''); setCategory('All'); }}
                className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Reset filters
              </button>
            )}
            {scope === 'community' && (
              <button
                type="button"
                onClick={() => setScope('all')}
                className="min-h-[44px] rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 cursor-pointer"
              >
                Browse all communities
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

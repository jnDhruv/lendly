import { Link } from 'react-router';

export function TrustCard({ userId, name, community, avgRating, reviewCount, completedLoans, compact = false }) {
  const isNew = !completedLoans && !reviewCount;

  return (
    <div className={compact ? 'text-xs text-slate-600' : 'rounded-xl border border-slate-200 bg-slate-50 p-4'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          {userId ? (
            <Link to={`/users/${userId}`} className="font-semibold text-slate-900 hover:text-emerald-700 hover:underline">
              {name}
            </Link>
          ) : (
            <span className="font-semibold text-slate-900">{name}</span>
          )}
          {community && <span className="ml-2 text-slate-500">· {community}</span>}
        </div>
        <div className="flex items-center gap-2">
          {isNew ? (
            <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              New member
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">
              <span>★ {avgRating ?? '—'}</span>
              <span className="text-amber-600">({reviewCount || 0})</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-700">{completedLoans || 0} loans</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

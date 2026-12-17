import { Link } from 'react-router';
import { TrustCard } from './TrustCard.jsx';

export function ItemCard({ item }) {
  return (
    <Link
      to={`/items/${item.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-emerald-300 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400 text-sm">
            No photo
          </div>
        )}
        <span
          className={`absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm ${
            item.is_on_loan
              ? 'bg-amber-100 text-amber-900 border border-amber-200'
              : 'bg-emerald-600 text-white'
          }`}
        >
          {item.is_on_loan ? 'On loan' : 'Available'}
        </span>
      </div>
      <div className="flex flex-1 flex-col justify-between p-4 gap-3">
        <div>
          <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {item.category}
          </span>
          <h3 className="mt-1.5 text-base font-semibold text-slate-900 line-clamp-1">
            {item.title}
          </h3>
          {item.condition_note && (
            <p className="mt-1 text-xs text-slate-500 line-clamp-1">{item.condition_note}</p>
          )}
        </div>
        <TrustCard
          name={item.owner_name}
          community={item.owner_community}
          avgRating={item.owner_avg_rating}
          completedLoans={item.owner_completed_loans}
          reviewCount={item.owner_completed_loans}
          compact
        />
      </div>
    </Link>
  );
}

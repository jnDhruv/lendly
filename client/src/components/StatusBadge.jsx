const STYLES = {
  requested: 'bg-blue-50 text-blue-800 border-blue-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  active: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  returned: 'bg-slate-100 text-slate-700 border-slate-300',
  declined: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
};

const LABELS = {
  requested: 'Requested',
  approved: 'Approved',
  active: 'Borrowed (Active)',
  returned: 'Returned',
  declined: 'Declined',
  cancelled: 'Cancelled',
};

export function StatusBadge({ status, isOverdue, hasIssue }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STYLES[status] || STYLES.requested}`}>
        {LABELS[status] || status}
      </span>
      {isOverdue && (
        <span className="inline-flex items-center rounded-full border border-red-300 bg-red-600 px-2.5 py-0.5 text-xs font-semibold text-white">
          Overdue
        </span>
      )}
      {hasIssue && (
        <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
          Issue flagged
        </span>
      )}
    </div>
  );
}

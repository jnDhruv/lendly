import { useState } from 'react';
import { api } from '../api.js';

export function LoanActions({ loan, userId, onUpdated, withNotes = false }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isLender = userId === loan.owner_id;
  const isBorrower = userId === loan.borrower_id;

  async function act(action) {
    setBusy(true);
    setError('');
    try {
      await api.post(`/loans/${loan.id}/${action}`, note ? { note } : {});
      setNote('');
      onUpdated?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const showNoteInput =
    withNotes && isLender && (loan.status === 'approved' || loan.status === 'active');

  return (
    <div className="space-y-2">
      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 border border-red-200">
          {error}
        </p>
      )}

      {showNoteInput && (
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          placeholder={
            loan.status === 'approved'
              ? 'Optional handover condition note (e.g. battery full, minor scratch)'
              : 'Optional return condition note (e.g. returned clean, all parts intact)'
          }
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        />
      )}

      <div className="flex flex-wrap gap-2">
        {isLender && loan.status === 'requested' && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => act('approve')}
              className="min-h-[44px] rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              Approve
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => act('decline')}
              className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              Decline
            </button>
          </>
        )}

        {isLender && loan.status === 'approved' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => act('handover')}
            className="min-h-[44px] rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            Mark handed over
          </button>
        )}

        {isLender && loan.status === 'active' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => act('return')}
            className="min-h-[44px] rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            Mark returned
          </button>
        )}

        {isBorrower && (loan.status === 'requested' || loan.status === 'approved') && (
          <button
            type="button"
            disabled={busy}
            onClick={() => act('cancel')}
            className="min-h-[44px] rounded-lg border border-rose-300 bg-white px-4 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
          >
            Cancel request
          </button>
        )}
      </div>
    </div>
  );
}

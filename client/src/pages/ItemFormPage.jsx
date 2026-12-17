import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api, CATEGORIES } from '../api.js';

export function ItemFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    category: CATEGORIES[0],
    condition_note: '',
    description: '',
    image_url: '',
    is_active: true,
  });
  const [loading, setLoading] = useState(isEdit);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/items/${id}`)
      .then((res) => {
        const it = res.item;
        setForm({
          title: it.title || '',
          category: it.category || CATEGORIES[0],
          condition_note: it.condition_note || '',
          description: it.description || '',
          image_url: it.image_url || '',
          is_active: Boolean(it.is_active),
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isEdit) {
        await api.patch(`/items/${id}`, form);
        navigate(`/items/${id}`);
      } else {
        const res = await api.post('/items', form);
        navigate(`/items/${res.item.id}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />;

  return (
    <div className="mx-auto max-w-xl">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          {isEdit ? 'Edit item' : 'Lend an item'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEdit ? 'Update details or toggle availability.' : 'List something you rarely use — takes under a minute.'}
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="item-title" className="block text-sm font-medium text-slate-700">Title</label>
            <input
              id="item-title"
              type="text"
              required
              maxLength={120}
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="e.g. Bosch Cordless Drill Kit"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="item-category" className="block text-sm font-medium text-slate-700">Category</label>
            <select
              id="item-category"
              value={form.category}
              onChange={(e) => update('category', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="item-condition" className="block text-sm font-medium text-slate-700">
              Condition note <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="item-condition"
              type="text"
              maxLength={300}
              value={form.condition_note}
              onChange={(e) => update('condition_note', e.target.value)}
              placeholder="e.g. Fully charged, minor scuff on handle"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="item-desc" className="block text-sm font-medium text-slate-700">
              Description <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="item-desc"
              rows={3}
              maxLength={1000}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="What's included, any care tips..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="item-image" className="block text-sm font-medium text-slate-700">
              Photo URL <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="item-image"
              type="url"
              maxLength={500}
              value={form.image_url}
              onChange={(e) => update('image_url', e.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {isEdit && (
            <label className="flex items-center gap-2.5 pt-1 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => update('is_active', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              <span>Active (visible in Browse and available to borrow)</span>
            </label>
          )}

          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] w-full rounded-lg bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Saving...' : isEdit ? 'Save changes' : 'Publish item'}
          </button>
        </form>
      </div>
    </div>
  );
}

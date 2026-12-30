import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, money } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import Modal from '../../components/Modal';
import Field from '../../components/Field';
import ImageUploader from '../../components/ImageUploader';
import Pagination from '../../components/Pagination';
import { ErrorState, Spinner } from '../../components/Feedback';

const BLANK = {
  title: '',
  brand: '',
  category: '',
  attribute: '',
  badge: '',
  price: '',
  oldPrice: '',
  stock: 0,
  description: '',
  images: [],
};

const BADGES = ['', 'BESTSELLER', 'DEAL', 'NEW', 'LIMITED'];
const PAGE_SIZE = 20;

export default function AdminProducts() {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  const products = useAsync(() => {
    const qs = new URLSearchParams({ size: String(PAGE_SIZE), page: String(page), sort: 'newest' });
    if (query) qs.set('q', query);
    return api('/products?' + qs.toString(), { auth: false });
  }, [page, query]);

  const categories = useAsync(() => api('/products/categories', { auth: false }), []);

  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const openNew = () => {
    setEditing({ ...BLANK });
    setErrors({});
  };

  const openEdit = (p) => {
    setEditing({
      id: p.id,
      title: p.title,
      brand: p.brand || '',
      category: p.category,
      attribute: p.attribute || '',
      badge: p.badge || '',
      price: String(p.price),
      oldPrice: p.oldPrice == null ? '' : String(p.oldPrice),
      stock: p.stock,
      description: p.description || '',
      images: p.images || [],
    });
    setErrors({});
  };

  const set = (key) => (e) => setEditing({ ...editing, [key]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const body = {
      title: editing.title,
      brand: editing.brand || null,
      category: editing.category,
      attribute: editing.attribute || null,
      badge: editing.badge || null,
      price: Number(editing.price),
      oldPrice: editing.oldPrice === '' ? null : Number(editing.oldPrice),
      stock: Number(editing.stock),
      description: editing.description || null,
      images: editing.images,
    };
    try {
      if (editing.id) await api('/admin/products/' + editing.id, { method: 'PUT', body });
      else await api('/admin/products', { method: 'POST', body });
      toast.success(editing.id ? 'Product updated' : 'Product added to the shop');
      setEditing(null);
      products.reload();
      categories.reload();
    } catch (err) {
      setErrors(err.details || {});
      if (!err.details) toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await api('/admin/products/' + deleting.id, { method: 'DELETE' });
      toast.success('Product deleted');
      setDeleting(null);
      products.reload();
    } catch (err) {
      toast.error(err.message);
      setDeleting(null);
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(0);
            setQuery(search.trim());
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              className="field !py-2 !pl-8 text-sm"
              placeholder="Search products"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search products"
            />
          </div>
          <button className="btn-outline !py-2 text-sm">Search</button>
          {query && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setQuery('');
                setPage(0);
              }}
              className="btn-ghost !py-2 text-sm"
            >
              Clear
            </button>
          )}
        </form>

        <button onClick={openNew} className="btn-primary">
          <Plus className="h-4 w-4" /> Add product
        </button>
      </div>

      {products.loading && <Spinner label="Loading products" />}
      {products.error && <ErrorState error={products.error} onRetry={products.reload} />}

      {!products.loading && products.data && (
        <>
          <div className="panel overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Product</th>
                  <th className="px-4 py-2.5 font-semibold">Category</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Price</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Stock</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Rating</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {products.data.content.map((p) => (
                  <tr key={p.id} className="hover:bg-ink-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.imageUrl}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded border border-ink-200 bg-white object-contain p-0.5"
                        />
                        <div className="min-w-0">
                          <Link
                            to={'/products/' + p.id}
                            className="line-clamp-1 font-medium text-ink-900 hover:text-link hover:underline"
                          >
                            {p.title}
                          </Link>
                          <p className="text-xs text-ink-500">
                            {p.brand || '—'}
                            {p.images.length > 1 ? ' · ' + p.images.length + ' photos' : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-600">{p.category}</td>
                    <td className="tabular px-4 py-3 text-right font-semibold">{money(p.price)}</td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={
                          'chip ' +
                          (p.stock === 0
                            ? 'bg-danger-50 text-danger-700'
                            : p.stock <= 5
                              ? 'bg-accent-50 text-accent-700'
                              : 'bg-success-50 text-success-700')
                        }
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="tabular px-4 py-3 text-right text-ink-600">
                      {p.ratingCount > 0 ? Number(p.avgRating).toFixed(1) + ' (' + p.ratingCount + ')' : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => openEdit(p)}
                          className="rounded p-1.5 text-ink-600 hover:bg-ink-200"
                          aria-label={'Edit ' + p.title}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleting(p)}
                          className="rounded p-1.5 text-danger-600 hover:bg-danger-50"
                          aria-label={'Delete ' + p.title}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={products.data.totalPages} onChange={setPage} />
        </>
      )}

      {/* Create / edit */}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit product' : 'Add a product'}
        wide
      >
        {editing && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Title" id="title" error={errors.title} required>
              <input
                id="title"
                required
                className={'field ' + (errors.title ? 'field-error' : '')}
                value={editing.title}
                onChange={set('title')}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Brand" id="brand" error={errors.brand}>
                <input id="brand" className="field" value={editing.brand} onChange={set('brand')} />
              </Field>
              <Field label="Category" id="category" error={errors.category} required>
                <input
                  id="category"
                  required
                  list="admin-categories"
                  className={'field ' + (errors.category ? 'field-error' : '')}
                  value={editing.category}
                  onChange={set('category')}
                />
                <datalist id="admin-categories">
                  {(categories.data || []).map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Variant label" id="attribute" error={errors.attribute}
                     hint="For example: 256 GB, Deep Purple">
                <input id="attribute" className="field" value={editing.attribute} onChange={set('attribute')} />
              </Field>
              <Field label="Badge" id="badge" error={errors.badge}>
                <select id="badge" className="field" value={editing.badge} onChange={set('badge')}>
                  {BADGES.map((b) => (
                    <option key={b} value={b}>
                      {b || 'No badge'}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Price" id="price" error={errors.price} required>
                <input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  className={'field tabular ' + (errors.price ? 'field-error' : '')}
                  value={editing.price}
                  onChange={set('price')}
                />
              </Field>
              <Field label="Was price" id="oldPrice" error={errors.oldPrice} hint="Leave blank if not on offer">
                <input
                  id="oldPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  className="field tabular"
                  value={editing.oldPrice}
                  onChange={set('oldPrice')}
                />
              </Field>
              <Field label="Stock" id="stock" error={errors.stock} required>
                <input
                  id="stock"
                  type="number"
                  min="0"
                  required
                  className={'field tabular ' + (errors.stock ? 'field-error' : '')}
                  value={editing.stock}
                  onChange={set('stock')}
                />
              </Field>
            </div>

            <Field label="Description" id="description" error={errors.description}>
              <textarea
                id="description"
                rows={4}
                className="field"
                value={editing.description}
                onChange={set('description')}
              />
            </Field>

            <ImageUploader
              images={editing.images}
              onChange={(images) => setEditing({ ...editing, images })}
              max={8}
              label="Product photos"
            />

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setEditing(null)} className="btn-outline">
                Cancel
              </button>
              <button disabled={saving} className="btn-primary">
                {saving ? 'Saving…' : editing.id ? 'Save changes' : 'Add product'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete */}
      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete this product?"
        footer={
          <>
            <button onClick={() => setDeleting(null)} className="btn-outline">
              Keep it
            </button>
            <button onClick={remove} className="btn-danger">
              Delete product
            </button>
          </>
        }
      >
        <p className="text-sm text-ink-700">
          <strong>{deleting?.title}</strong> will be removed from the shop. If it appears in past
          orders those records are kept, so this may be refused.
        </p>
      </Modal>
    </>
  );
}

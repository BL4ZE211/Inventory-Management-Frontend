import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  fetchProducts,
  searchProducts,
  fetchCategories,
  createProduct,
  updateProduct,
  archiveProduct,
  getErrorMessage,
} from '../api';
import { useAuth } from '../context/AuthContext';

interface Category {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  price: number | string;
  quantity: number;
  min_stock_level: number;
  is_active: boolean;
  category: { id: string; name: string };
  created_at: string;
  updated_at: string;
}

const ProductsPage: React.FC = () => {
  const { isAdmin, isManagerOrAdmin } = useAuth();
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const [showCreate, setShowCreate] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    category_id: '',
    price: '',
    quantity: 0,
    min_stock_level: 3,
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    price: '',
    quantity: 0,
    category_id: '',
  });

  const loadCategories = async () => {
    try {
      const data = await fetchCategories(0, 100);
      const list = Array.isArray(data) ? data : [];
      setCategories(list);
      if (list.length > 0 && !newProduct.category_id) {
        setNewProduct(prev => ({ ...prev, category_id: list[0].id }));
      }
    } catch {
      // Categories may still be empty if backend is down
    }
  };

  const loadProducts = async (
    q = searchQuery,
    catId = categoryFilter,
    pageNum = page,
    limit = pageSize
  ) => {
    setError('');
    const skip = pageNum * limit;
    try {
      const data =
        q.trim() || catId
          ? await searchProducts({
              q: q.trim() || undefined,
              category_id: catId || undefined,
              skip,
              limit,
            })
          : await fetchProducts({ skip, limit });
      setProducts(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to fetch products'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    setSearchQuery(urlQuery);
    setPage(0);
    loadProducts(urlQuery, categoryFilter, 0, pageSize);
  }, [urlQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadProducts(searchQuery, categoryFilter, 0, pageSize);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await createProduct({
        ...newProduct,
        price: parseFloat(newProduct.price) || 0,
      });
      setNewProduct({
        name: '',
        category_id: categories[0]?.id || '',
        price: '',
        quantity: 0,
        min_stock_level: 3,
      });
      setShowCreate(false);
      await loadProducts();
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to create product'));
    }
  };

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setEditForm({
      name: p.name,
      price: String(p.price),
      quantity: p.quantity,
      category_id: p.category?.id || '',
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setError('');
    try {
      await updateProduct(editingId, {
        name: editForm.name,
        price: parseFloat(editForm.price) || 0,
        quantity: editForm.quantity,
        category_id: editForm.category_id || undefined,
      });
      setEditingId(null);
      await loadProducts();
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to update product'));
    }
  };

  const handleArchive = async (id: string) => {
    setError('');
    try {
      await archiveProduct(id);
      await loadProducts();
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to archive product'));
    }
  };

  const getStockBadge = (p: Product) => {
    if (!p.is_active) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-periwinkle/60 text-jet">
          Archived
        </span>
      );
    }
    if (p.quantity <= 0) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
          Out of stock
        </span>
      );
    }
    if (p.quantity <= p.min_stock_level) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
          Low stock
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        In stock
      </span>
    );
  };

  const inputClass =
    'w-full rounded-xl bg-ghost border border-jet/15 px-3 py-2 text-sm text-jet placeholder-jet/40 focus:border-twilight focus:outline-none focus:ring-2 focus:ring-twilight/15 transition-all';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-jet tracking-tight">Products</h2>
          <p className="text-sm text-jet/65 mt-0.5">
            Manage your catalog, pricing, and stock thresholds.
          </p>
        </div>
        {isManagerOrAdmin && (
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="px-4 py-2 rounded-xl bg-twilight hover:bg-space text-white text-sm font-medium transition-colors shadow-[0_1px_2px_rgba(30,39,73,0.12)]"
          >
            {showCreate ? 'Cancel' : '+ Add Product'}
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {isManagerOrAdmin && showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-xl border border-jet/10 p-5 space-y-4 shadow-[0_1px_2px_rgba(30,39,73,0.04)]"
        >
          <h3 className="text-base font-semibold text-jet">New Product</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-jet mb-1">Name</label>
              <input
                className={inputClass}
                value={newProduct.name}
                onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-jet mb-1">Category</label>
              <select
                className={inputClass}
                value={newProduct.category_id}
                onChange={e => setNewProduct({ ...newProduct, category_id: e.target.value })}
                required
              >
                <option value="">Select category...</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-jet mb-1">Price</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className={inputClass}
                value={newProduct.price}
                onChange={e => setNewProduct({ ...newProduct, price: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-jet mb-1">
                Initial Quantity
              </label>
              <input
                type="number"
                min="0"
                className={inputClass}
                value={newProduct.quantity}
                onChange={e =>
                  setNewProduct({ ...newProduct, quantity: parseInt(e.target.value, 10) || 0 })
                }
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-jet mb-1">
                Min Stock Level
              </label>
              <input
                type="number"
                min="0"
                className={inputClass}
                value={newProduct.min_stock_level}
                onChange={e =>
                  setNewProduct({
                    ...newProduct,
                    min_stock_level: parseInt(e.target.value, 10) || 0,
                  })
                }
                required
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-twilight hover:bg-space text-white text-sm font-medium transition-colors"
            >
              Create Product
            </button>
          </div>
        </form>
      )}

      {isManagerOrAdmin && editingId && (
        <form
          onSubmit={handleUpdate}
          className="bg-periwinkle/30 rounded-xl border border-periwinkle p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-space">Edit Product</h3>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="text-xs font-medium text-jet/70 hover:text-space"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-jet mb-1">Name</label>
              <input
                className="w-full rounded-xl border border-jet/15 bg-white px-3 py-2 text-sm text-jet focus:border-twilight focus:outline-none"
                value={editForm.name}
                onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-jet mb-1">Category</label>
              <select
                className="w-full rounded-xl border border-jet/15 bg-white px-3 py-2 text-sm text-jet focus:border-twilight focus:outline-none"
                value={editForm.category_id}
                onChange={e => setEditForm({ ...editForm, category_id: e.target.value })}
              >
                {categories.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-jet mb-1">Price</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="w-full rounded-xl border border-jet/15 bg-white px-3 py-2 text-sm text-jet focus:border-twilight focus:outline-none"
                value={editForm.price}
                onChange={e => setEditForm({ ...editForm, price: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-jet mb-1">Quantity</label>
              <input
                type="number"
                min="0"
                className="w-full rounded-xl border border-jet/15 bg-white px-3 py-2 text-sm text-jet focus:border-twilight focus:outline-none"
                value={editForm.quantity}
                onChange={e =>
                  setEditForm({ ...editForm, quantity: parseInt(e.target.value, 10) || 0 })
                }
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="px-3.5 py-2 rounded-xl border border-jet/15 bg-white text-sm font-medium text-jet"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-twilight hover:bg-space text-white text-sm font-medium"
            >
              Save Changes
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <form
        onSubmit={handleSearch}
        className="bg-white rounded-xl border border-jet/10 p-3 flex flex-wrap gap-3 items-center shadow-[0_1px_2px_rgba(30,39,73,0.04)]"
      >
        <input
          type="text"
          placeholder="Search by name or SKU..."
          className="flex-1 min-w-[200px] rounded-xl bg-ghost border border-jet/15 px-3 py-2 text-sm text-jet placeholder-jet/40 focus:border-twilight focus:outline-none"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
        />
        <select
          className="rounded-xl bg-ghost border border-jet/15 px-3 py-2 text-sm text-jet focus:border-twilight focus:outline-none"
          value={categoryFilter}
          onChange={e => {
            const val = e.target.value;
            setCategoryFilter(val);
            setPage(0);
            loadProducts(searchQuery, val, 0, pageSize);
          }}
        >
          <option value="">All Categories</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-twilight hover:bg-space text-white text-sm font-medium transition-colors"
        >
          Search
        </button>
      </form>

      {/* Table */}
      <div className="bg-white rounded-xl border border-jet/10 overflow-hidden shadow-[0_1px_2px_rgba(30,39,73,0.04)]">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-jet/10 text-sm">
            <thead className="bg-periwinkle/30 text-left text-xs font-semibold text-space uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Stock</th>
                <th className="px-5 py-3">Status</th>
                {isManagerOrAdmin && <th className="px-5 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-jet/5">
              {loading ? (
                <tr>
                  <td
                    colSpan={isManagerOrAdmin ? 6 : 5}
                    className="px-5 py-8 text-center text-jet/60"
                  >
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td
                    colSpan={isManagerOrAdmin ? 6 : 5}
                    className="px-5 py-8 text-center text-jet/60"
                  >
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map(p => (
                  <tr key={p.id} className="hover:bg-periwinkle/15 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-jet">{p.name}</p>
                      <p className="text-xs text-jet/55 font-mono">{p.sku}</p>
                    </td>
                    <td className="px-5 py-3.5 text-jet/75">{p.category?.name || '-'}</td>
                    <td className="px-5 py-3.5 text-jet font-medium">
                      ${Number(p.price).toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5 text-jet">{p.quantity}</td>
                    <td className="px-5 py-3.5">{getStockBadge(p)}</td>
                    {isManagerOrAdmin && (
                      <td className="px-5 py-3.5 text-right space-x-3">
                        <button
                          onClick={() => startEdit(p)}
                          className="text-xs font-medium text-twilight hover:text-space"
                        >
                          Edit
                        </button>
                        {isAdmin && p.is_active && (
                          <button
                            onClick={() => handleArchive(p.id)}
                            className="text-xs font-medium text-red-600 hover:text-red-800"
                          >
                            Archive
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-jet/10 bg-ghost flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2 text-jet/70">
            <span className="text-xs">Rows per page:</span>
            <select
              className="rounded-lg border border-jet/15 bg-white px-2 py-1 text-xs text-jet focus:border-twilight focus:outline-none"
              value={pageSize}
              onChange={e => {
                const nextSize = parseInt(e.target.value, 10);
                setPageSize(nextSize);
                setPage(0);
                loadProducts(searchQuery, categoryFilter, 0, nextSize);
              }}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-jet/70">
              Page {page + 1} · Showing {products.length} item{products.length === 1 ? '' : 's'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page === 0 || loading}
                onClick={() => {
                  const prev = Math.max(0, page - 1);
                  setPage(prev);
                  loadProducts(searchQuery, categoryFilter, prev, pageSize);
                }}
                className="px-3 py-1 rounded-lg border border-jet/15 bg-white text-xs font-medium text-jet hover:bg-periwinkle/30 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={products.length < pageSize || loading}
                onClick={() => {
                  const next = page + 1;
                  setPage(next);
                  loadProducts(searchQuery, categoryFilter, next, pageSize);
                }}
                className="px-3 py-1 rounded-lg border border-jet/15 bg-white text-xs font-medium text-jet hover:bg-periwinkle/30 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;

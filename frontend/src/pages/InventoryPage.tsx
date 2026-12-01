import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  fetchProducts,
  stockIn,
  stockOut,
  stockAdjustment,
  fetchStockHistory,
  fetchStockMovements,
  getErrorMessage,
} from '../api';
import { useAuth } from '../context/AuthContext';

type MovementType = 'IN' | 'OUT' | 'ADJUSTMENT';
type HistoryTab = 'product' | 'all';

interface ProductOption {
  id: string;
  name: string;
  sku: string;
  quantity: number;
}

interface StockMovement {
  id: string;
  product_id: string;
  movement_type: MovementType;
  quantity: number;
  previous_quantity: number;
  new_quantity: number;
  reason: string | null;
  created_at: string;
  user?: {
    name: string;
    role: string;
  };
}

const InventoryPage: React.FC = () => {
  const { isManagerOrAdmin } = useAuth();
  const [searchParams] = useSearchParams();
  const initialProduct = searchParams.get('product') || '';

  const [products, setProducts] = useState<ProductOption[]>([]);
  const [selectedProductId, setSelectedProductId] = useState(initialProduct);
  const [movementType, setMovementType] = useState<MovementType>('IN');
  const [quantity, setQuantity] = useState<number>(1);
  const [reason, setReason] = useState('');

  const [activeTab, setActiveTab] = useState<HistoryTab>('product');
  const [history, setHistory] = useState<StockMovement[]>([]);
  const [allMovements, setAllMovements] = useState<StockMovement[]>([]);
  const [filterType, setFilterType] = useState<MovementType>('IN');
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProducts = async () => {
    try {
      const data = await fetchProducts({ limit: 50 });
      const list = Array.isArray(data) ? data : [];
      setProducts(list);
      if (list.length > 0 && !selectedProductId) {
        setSelectedProductId(list[0].id);
      }
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to fetch products'));
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async (productId: string) => {
    if (!productId) {
      setHistory([]);
      return;
    }
    try {
      const data = await fetchStockHistory(productId);
      setHistory(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to fetch stock history'));
    }
  };

  const loadAllMovements = async (type = filterType, pageNum = page) => {
    try {
      const data = await fetchStockMovements(type, pageNum * pageSize, pageSize);
      setAllMovements(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to fetch stock movements'));
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (selectedProductId) {
      loadHistory(selectedProductId);
    }
  }, [selectedProductId]);

  useEffect(() => {
    if (activeTab === 'all') {
      loadAllMovements(filterType, page);
    }
  }, [activeTab, filterType, page]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) return;

    setError('');
    setSuccess('');
    setSubmitting(true);

    const payload = {
      product_id: selectedProductId,
      movement_type: movementType,
      quantity,
      reason: reason.trim() || null,
    };

    try {
      if (movementType === 'IN') {
        await stockIn(payload);
      } else if (movementType === 'OUT') {
        await stockOut(payload);
      } else {
        await stockAdjustment(payload);
      }
      setSuccess('Stock movement recorded successfully.');
      setReason('');
      await Promise.all([
        loadProducts(),
        loadHistory(selectedProductId),
        activeTab === 'all' ? loadAllMovements(filterType, page) : Promise.resolve(),
      ]);
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to record stock movement'));
    } finally {
      setSubmitting(false);
    }
  };

  const getMovementBadge = (type: MovementType) => {
    if (type === 'IN') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
          IN
        </span>
      );
    }
    if (type === 'OUT') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
          OUT
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-periwinkle text-space">
        ADJUSTMENT
      </span>
    );
  };

  const productNameById = (id: string) => {
    const match = products.find(p => p.id === id);
    return match ? `${match.name} (${match.sku})` : id;
  };

  const displayedRows = activeTab === 'product' ? history : allMovements;
  const inputClass =
    'w-full rounded-xl bg-ghost border border-jet/15 px-3 py-2 text-sm text-jet placeholder-jet/40 focus:border-twilight focus:outline-none focus:ring-2 focus:ring-twilight/15';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-jet tracking-tight">Inventory Tracker</h2>
        <p className="text-sm text-jet/65 mt-0.5">
          Record stock-in, stock-out, and manual adjustments with full audit history.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-jet/10 p-5 space-y-4 h-fit shadow-[0_1px_2px_rgba(30,39,73,0.04)]"
        >
          <h3 className="text-base font-semibold text-jet">Record Movement</h3>

          <div>
            <label className="block text-xs font-medium text-jet mb-1">Product</label>
            <select
              className={inputClass}
              value={selectedProductId}
              onChange={e => setSelectedProductId(e.target.value)}
              disabled={loading}
              required
            >
              {products.length === 0 && <option value="">No products available</option>}
              {products.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku}) — Qty: {p.quantity}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-jet mb-1">
              Movement Type
            </label>
            <select
              className={inputClass}
              value={movementType}
              onChange={e => setMovementType(e.target.value as MovementType)}
            >
              <option value="IN">Stock In (+)</option>
              <option value="OUT">Stock Out (-)</option>
              <option value="ADJUSTMENT">Stock Adjustment (=)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-jet mb-1">
              {movementType === 'ADJUSTMENT' ? 'New Stock Quantity' : 'Quantity'}
            </label>
            <input
              type="number"
              min={movementType === 'ADJUSTMENT' ? 0 : 1}
              className={inputClass}
              value={quantity}
              onChange={e => setQuantity(parseInt(e.target.value, 10) || 0)}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-jet mb-1">
              Reason (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Supplier delivery, damaged goods"
              className={inputClass}
              value={reason}
              onChange={e => setReason(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !selectedProductId}
            className="w-full px-4 py-2 rounded-xl bg-twilight hover:bg-space text-white text-sm font-medium transition-colors disabled:opacity-50"
          >
            {submitting ? 'Saving...' : 'Record Movement'}
          </button>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-jet/10 overflow-hidden shadow-[0_1px_2px_rgba(30,39,73,0.04)]">
          <div className="px-5 py-3.5 border-b border-jet/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 bg-periwinkle/45 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setActiveTab('product');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activeTab === 'product'
                    ? 'bg-twilight text-white shadow-sm'
                    : 'text-jet/75 hover:text-jet'
                }`}
              >
                Product History
              </button>
              {isManagerOrAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setPage(0);
                    setActiveTab('all');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    activeTab === 'all'
                      ? 'bg-twilight text-white shadow-sm'
                      : 'text-jet/75 hover:text-jet'
                  }`}
                >
                  All Movements
                </button>
              )}
            </div>

            {activeTab === 'all' && (
              <select
                className="rounded-xl border border-jet/15 bg-ghost px-3 py-1.5 text-xs font-medium text-jet focus:border-twilight focus:outline-none"
                value={filterType}
                onChange={e => {
                  setPage(0);
                  setFilterType(e.target.value as MovementType);
                }}
              >
                <option value="IN">Type: IN</option>
                <option value="OUT">Type: OUT</option>
                <option value="ADJUSTMENT">Type: ADJUSTMENT</option>
              </select>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-jet/10 text-sm">
              <thead className="bg-periwinkle/30 text-left text-xs font-semibold text-space uppercase tracking-wider">
                <tr>
                  {activeTab === 'all' && <th className="px-5 py-3">Product</th>}
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Qty</th>
                  <th className="px-5 py-3">Before → After</th>
                  <th className="px-5 py-3">Reason</th>
                  <th className="px-5 py-3">By</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-jet/5">
                {loading ? (
                  <tr>
                    <td
                      colSpan={activeTab === 'all' ? 7 : 6}
                      className="px-5 py-8 text-center text-jet/60"
                    >
                      Loading inventory...
                    </td>
                  </tr>
                ) : displayedRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={activeTab === 'all' ? 7 : 6}
                      className="px-5 py-8 text-center text-jet/60"
                    >
                      No stock movements found.
                    </td>
                  </tr>
                ) : (
                  displayedRows.map(m => (
                    <tr key={m.id} className="hover:bg-periwinkle/15 transition-colors">
                      {activeTab === 'all' && (
                        <td className="px-5 py-3.5 font-medium text-jet">
                          {productNameById(m.product_id)}
                        </td>
                      )}
                      <td className="px-5 py-3.5">{getMovementBadge(m.movement_type)}</td>
                      <td className="px-5 py-3.5 font-medium text-jet">{m.quantity}</td>
                      <td className="px-5 py-3.5 text-jet/75">
                        {m.previous_quantity} → {m.new_quantity}
                      </td>
                      <td className="px-5 py-3.5 text-jet/75">{m.reason || '-'}</td>
                      <td className="px-5 py-3.5 text-jet/75">{m.user?.name || '-'}</td>
                      <td className="px-5 py-3.5 text-jet/55 text-xs">
                        {new Date(m.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {activeTab === 'all' && (
            <div className="px-5 py-3 border-t border-jet/10 bg-ghost flex items-center justify-between text-xs text-jet/70">
              <span>
                Page {page + 1} · Showing {allMovements.length} item
                {allMovements.length === 1 ? '' : 's'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage(p => Math.max(0, p - 1))}
                  className="px-3 py-1 rounded-lg border border-jet/15 bg-white font-medium text-jet hover:bg-periwinkle/30 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={allMovements.length < pageSize}
                  onClick={() => setPage(p => p + 1)}
                  className="px-3 py-1 rounded-lg border border-jet/15 bg-white font-medium text-jet hover:bg-periwinkle/30 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InventoryPage;

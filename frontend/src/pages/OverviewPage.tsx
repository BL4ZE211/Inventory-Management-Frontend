import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchProductSummary,
  fetchLowStockProducts,
  fetchOutOfStockProducts,
  fetchStockEval,
  fetchStockMovements,
  getErrorMessage,
} from '../api';

interface Summary {
  total_products: number;
  total_quantity: number;
  low_stock: number;
  out_of_stock: number;
}

interface StockProduct {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  min_stock_level: number;
  category?: { id: string; name: string };
}

interface MovementRow {
  id: string;
  product_id: string;
  movement_type: 'IN' | 'OUT' | 'ADJUSTMENT';
  quantity: number;
  previous_quantity: number;
  new_quantity: number;
  reason: string | null;
  created_at: string;
  user?: { name: string; role: string };
}

const OverviewPage: React.FC = () => {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [stockEval, setStockEval] = useState<number | string | null>(null);
  const [lowStock, setLowStock] = useState<StockProduct[]>([]);
  const [outOfStock, setOutOfStock] = useState<StockProduct[]>([]);
  const [recentMovements, setRecentMovements] = useState<MovementRow[]>([]);
  const [movementTab, setMovementTab] = useState<'IN' | 'OUT' | 'ADJUSTMENT'>('IN');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setError('');
      try {
        const [sumRes, evalRes, lowRes, outRes, movRes] = await Promise.all([
          fetchProductSummary(),
          fetchStockEval(),
          fetchLowStockProducts(0, 5),
          fetchOutOfStockProducts(0, 5),
          fetchStockMovements('IN', 0, 5).catch(() => []),
        ]);
        setSummary(sumRes);
        setStockEval(evalRes?.['total evaluation'] ?? 0);
        setLowStock(Array.isArray(lowRes) ? lowRes : []);
        setOutOfStock(Array.isArray(outRes) ? outRes : []);
        setRecentMovements(Array.isArray(movRes) ? movRes : []);
      } catch (err: any) {
        setError(getErrorMessage(err, 'Failed to load dashboard overview'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleMovementTab = async (type: 'IN' | 'OUT' | 'ADJUSTMENT') => {
    setMovementTab(type);
    try {
      const data = await fetchStockMovements(type, 0, 5);
      setRecentMovements(Array.isArray(data) ? data : []);
    } catch {
      setRecentMovements([]);
    }
  };

  const total = summary?.total_products ?? 0;
  const lowCount = summary?.low_stock ?? 0;
  const outCount = summary?.out_of_stock ?? 0;
  const healthyCount = Math.max(0, total - lowCount - outCount);
  const healthyPct = total > 0 ? Math.round((healthyCount / total) * 100) : 0;
  const lowPct = total > 0 ? Math.round((lowCount / total) * 100) : 0;
  const outPct = total > 0 ? Math.max(0, 100 - healthyPct - lowPct) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-jet tracking-tight">
            Inventory Overview
          </h2>
          <p className="text-sm text-jet/65 mt-0.5">
            Stock valuation, catalog health, and recent inventory activity.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link
            to="/dashboard/products"
            className="px-3.5 py-2 rounded-xl border border-jet/10 bg-white text-sm font-medium text-jet hover:bg-periwinkle/35 transition-colors shadow-[0_1px_2px_rgba(30,39,73,0.04)]"
          >
            View Products
          </Link>
          <Link
            to="/dashboard/inventory"
            className="px-4 py-2 rounded-xl bg-twilight hover:bg-space text-sm font-medium text-white transition-colors shadow-[0_1px_2px_rgba(30,39,73,0.12)]"
          >
            Record Movement
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-white border border-jet/10 animate-pulse"
            />
          ))}
        </div>
      ) : (
        summary && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white rounded-xl border border-jet/10 p-5 shadow-[0_1px_2px_rgba(30,39,73,0.04)]">
                <p className="text-xs font-medium text-jet/60 uppercase tracking-wider">
                  Total Products
                </p>
                <p className="text-2xl font-semibold text-jet mt-2">
                  {summary.total_products}
                </p>
                <p className="text-xs text-jet/50 mt-1">Active catalog SKUs</p>
              </div>

              <div className="bg-white rounded-xl border border-jet/10 p-5 shadow-[0_1px_2px_rgba(30,39,73,0.04)]">
                <p className="text-xs font-medium text-jet/60 uppercase tracking-wider">
                  Total Units
                </p>
                <p className="text-2xl font-semibold text-jet mt-2">
                  {(summary.total_quantity ?? 0).toLocaleString()}
                </p>
                <p className="text-xs text-jet/50 mt-1">On-hand quantity</p>
              </div>

              <div className="bg-white rounded-xl border border-twilight/20 p-5 shadow-[0_1px_2px_rgba(30,39,73,0.04)]">
                <p className="text-xs font-medium text-twilight uppercase tracking-wider">
                  Stock Valuation
                </p>
                <p className="text-2xl font-semibold text-space mt-2">
                  ${Number(stockEval ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="text-xs text-jet/50 mt-1">Total inventory value</p>
              </div>

              <div className="bg-white rounded-xl border border-amber-200/80 p-5 shadow-[0_1px_2px_rgba(30,39,73,0.04)]">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-amber-700 uppercase tracking-wider">
                    Low Stock
                  </p>
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                </div>
                <p className="text-2xl font-semibold text-amber-800 mt-2">
                  {summary.low_stock}
                </p>
                <p className="text-xs text-amber-700/75 mt-1">Below min threshold</p>
              </div>

              <div className="bg-white rounded-xl border border-red-200/80 p-5 shadow-[0_1px_2px_rgba(30,39,73,0.04)]">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-red-700 uppercase tracking-wider">
                    Out of Stock
                  </p>
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                </div>
                <p className="text-2xl font-semibold text-red-700 mt-2">
                  {summary.out_of_stock}
                </p>
                <p className="text-xs text-red-700/75 mt-1">Requires immediate restock</p>
              </div>
            </div>

            {/* Stock Health Chart */}
            <div className="bg-white rounded-xl border border-jet/10 p-5 shadow-[0_1px_2px_rgba(30,39,73,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-jet">
                    Stock Health Distribution
                  </h3>
                  <p className="text-xs text-jet/60">
                    Proportion of catalog items in healthy, low, and out-of-stock states
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-periwinkle/60 text-space text-xs font-medium">
                  {healthyPct}% Healthy
                </span>
              </div>

              <div className="h-3 w-full rounded-full bg-periwinkle/35 overflow-hidden flex">
                {healthyPct > 0 && (
                  <div
                    style={{ width: `${healthyPct}%` }}
                    className="bg-twilight transition-all duration-300"
                    title={`Healthy: ${healthyCount}`}
                  />
                )}
                {lowPct > 0 && (
                  <div
                    style={{ width: `${lowPct}%` }}
                    className="bg-amber-400 transition-all duration-300"
                    title={`Low Stock: ${lowCount}`}
                  />
                )}
                {outPct > 0 && (
                  <div
                    style={{ width: `${outPct}%` }}
                    className="bg-red-500 transition-all duration-300"
                    title={`Out of Stock: ${outCount}`}
                  />
                )}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-4 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-twilight shrink-0" />
                  <span className="text-jet/75">Healthy ({healthyCount})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 shrink-0" />
                  <span className="text-jet/75">Low Stock ({lowCount})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-red-500 shrink-0" />
                  <span className="text-jet/75">Out of Stock ({outCount})</span>
                </div>
              </div>
            </div>
          </>
        )
      )}

      {!loading && !error && (
        <>
          {/* Alerts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-jet/10 overflow-hidden shadow-[0_1px_2px_rgba(30,39,73,0.04)]">
              <div className="px-5 py-4 border-b border-jet/10 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-jet">Low Stock Alerts</h3>
                <span className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full font-medium">
                  {lowStock.length} shown
                </span>
              </div>
              <div className="divide-y divide-jet/5">
                {lowStock.length === 0 ? (
                  <p className="p-5 text-sm text-jet/60">
                    All products are above minimum stock.
                  </p>
                ) : (
                  lowStock.map(p => (
                    <div
                      key={p.id}
                      className="px-5 py-3.5 flex items-center justify-between text-sm hover:bg-periwinkle/15 transition-colors"
                    >
                      <div>
                        <p className="font-medium text-jet">{p.name}</p>
                        <p className="text-xs text-jet/55 font-mono">
                          {p.sku} · Min: {p.min_stock_level}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/70 text-xs font-medium">
                          {p.quantity} left
                        </span>
                        <Link
                          to={`/dashboard/inventory?product=${p.id}`}
                          className="text-xs font-medium text-twilight hover:text-space"
                        >
                          Restock
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-jet/10 overflow-hidden shadow-[0_1px_2px_rgba(30,39,73,0.04)]">
              <div className="px-5 py-4 border-b border-jet/10 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-jet">Out of Stock</h3>
                <span className="text-xs text-red-700 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full font-medium">
                  {outOfStock.length} shown
                </span>
              </div>
              <div className="divide-y divide-jet/5">
                {outOfStock.length === 0 ? (
                  <p className="p-5 text-sm text-jet/60">No products are out of stock.</p>
                ) : (
                  outOfStock.map(p => (
                    <div
                      key={p.id}
                      className="px-5 py-3.5 flex items-center justify-between text-sm hover:bg-periwinkle/15 transition-colors"
                    >
                      <div>
                        <p className="font-medium text-jet">{p.name}</p>
                        <p className="text-xs text-jet/55 font-mono">{p.sku}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200/70 text-xs font-medium">
                          0 left
                        </span>
                        <Link
                          to={`/dashboard/inventory?product=${p.id}`}
                          className="text-xs font-medium text-twilight hover:text-space"
                        >
                          Restock
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Recent Stock Movements */}
          <div className="bg-white rounded-xl border border-jet/10 overflow-hidden shadow-[0_1px_2px_rgba(30,39,73,0.04)]">
            <div className="px-5 py-4 border-b border-jet/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-jet">Recent Stock Movements</h3>
                <p className="text-xs text-jet/55">Latest 5 recorded entries by type</p>
              </div>
              <div className="flex items-center gap-1 bg-periwinkle/45 p-1 rounded-xl">
                {(['IN', 'OUT', 'ADJUSTMENT'] as const).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleMovementTab(t)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                      movementTab === t
                        ? 'bg-twilight text-white shadow-sm'
                        : 'text-jet/75 hover:text-jet'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-jet/10 text-sm">
                <thead className="bg-periwinkle/30 text-left text-xs font-semibold text-space uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Qty</th>
                    <th className="px-5 py-3">Change</th>
                    <th className="px-5 py-3">Reason</th>
                    <th className="px-5 py-3">User</th>
                    <th className="px-5 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-jet/5">
                  {recentMovements.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-6 text-center text-jet/55">
                        No recent {movementTab} movements.
                      </td>
                    </tr>
                  ) : (
                    recentMovements.map(m => (
                      <tr key={m.id} className="hover:bg-periwinkle/15 transition-colors">
                        <td className="px-5 py-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              m.movement_type === 'IN'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : m.movement_type === 'OUT'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-periwinkle text-space'
                            }`}
                          >
                            {m.movement_type}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-medium text-jet">{m.quantity}</td>
                        <td className="px-5 py-3 text-jet/75">
                          {m.previous_quantity} → {m.new_quantity}
                        </td>
                        <td className="px-5 py-3 text-jet/75">{m.reason || '-'}</td>
                        <td className="px-5 py-3 text-jet/75">{m.user?.name || '-'}</td>
                        <td className="px-5 py-3 text-jet/55 text-xs">
                          {new Date(m.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default OverviewPage;

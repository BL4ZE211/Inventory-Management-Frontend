import React, { useEffect, useState } from 'react';
import { fetchCategories, createCategory, getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';

interface Category {
  id: string;
  name: string;
  category_description: string;
  created_at: string;
}

const CategoriesPage: React.FC = () => {
  const { isManagerOrAdmin } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newCat, setNewCat] = useState({ name: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setError('');
    try {
      const data = await fetchCategories(0, 50);
      setCategories(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to fetch categories'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await createCategory({
        name: newCat.name,
        category_description: newCat.description,
      });
      setNewCat({ name: '', description: '' });
      await load();
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to create category'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-jet tracking-tight">Categories</h2>
        <p className="text-sm text-jet/65 mt-0.5">
          Organize products into clear inventory groups.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className={`grid grid-cols-1 ${isManagerOrAdmin ? 'lg:grid-cols-3' : ''} gap-6`}>
        {isManagerOrAdmin && (
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-xl border border-jet/10 p-5 space-y-4 h-fit shadow-[0_1px_2px_rgba(30,39,73,0.04)]"
          >
            <h3 className="text-base font-semibold text-jet">Add Category</h3>
            <div>
              <label className="block text-xs font-medium text-jet mb-1">Name</label>
              <input
                className="w-full rounded-xl bg-ghost border border-jet/15 px-3 py-2 text-sm text-jet placeholder-jet/40 focus:border-twilight focus:outline-none focus:ring-2 focus:ring-twilight/15"
                placeholder="e.g. Electronics"
                value={newCat.name}
                onChange={e => setNewCat({ ...newCat, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-jet mb-1">Description</label>
              <textarea
                rows={3}
                className="w-full rounded-xl bg-ghost border border-jet/15 px-3 py-2 text-sm text-jet placeholder-jet/40 focus:border-twilight focus:outline-none focus:ring-2 focus:ring-twilight/15"
                placeholder="Short description of this category..."
                value={newCat.description}
                onChange={e => setNewCat({ ...newCat, description: e.target.value })}
                required
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2 rounded-xl bg-twilight hover:bg-space text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Category'}
            </button>
          </form>
        )}

        <div
          className={`${
            isManagerOrAdmin ? 'lg:col-span-2' : ''
          } bg-white rounded-xl border border-jet/10 overflow-hidden shadow-[0_1px_2px_rgba(30,39,73,0.04)]`}
        >
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-jet/10 text-sm">
              <thead className="bg-periwinkle/30 text-left text-xs font-semibold text-space uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-jet/5">
                {loading ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-jet/60">
                      Loading categories...
                    </td>
                  </tr>
                ) : categories.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-jet/60">
                      No categories yet.
                    </td>
                  </tr>
                ) : (
                  categories.map(c => (
                    <tr key={c.id} className="hover:bg-periwinkle/15 transition-colors">
                      <td className="px-5 py-3.5 font-medium text-jet">{c.name}</td>
                      <td className="px-5 py-3.5 text-jet/75">{c.category_description}</td>
                      <td className="px-5 py-3.5 text-jet/55 text-xs">
                        {new Date(c.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoriesPage;

import React, { useEffect, useState } from 'react';
import { fetchUsers, registerUser, updateUser, getErrorMessage } from '../api';

type UserRole = 'admin' | 'manager' | 'staff';

interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<{
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }>({
    name: '',
    email: '',
    password: '',
    role: 'staff',
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '' });

  const load = async () => {
    setError('');
    try {
      const data = await fetchUsers(0, 50);
      setUsers(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to fetch users'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await registerUser(form);
      setForm({ name: '', email: '', password: '', role: 'staff' });
      await load();
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to register user'));
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (u: User) => {
    setEditingId(u.id);
    setEditForm({ name: u.name, email: u.email });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setError('');
    try {
      await updateUser(editingId, {
        name: editForm.name || null,
        email: editForm.email || null,
      });
      setEditingId(null);
      await load();
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to update user'));
    }
  };

  const getRoleBadge = (role: string) => {
    if (role === 'admin') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-space text-white capitalize">
          {role}
        </span>
      );
    }
    if (role === 'manager') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-periwinkle text-space capitalize">
          {role}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-ghost border border-jet/15 text-jet capitalize">
        {role}
      </span>
    );
  };

  const inputClass =
    'w-full rounded-xl bg-ghost border border-jet/15 px-3 py-2 text-sm text-jet placeholder-jet/40 focus:border-twilight focus:outline-none focus:ring-2 focus:ring-twilight/15';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-jet tracking-tight">Users</h2>
        <p className="text-sm text-jet/65 mt-0.5">
          Manage team accounts and role-based access (admin only).
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {editingId && (
        <form
          onSubmit={handleUpdate}
          className="bg-periwinkle/30 rounded-xl border border-periwinkle p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-space">Edit User</h3>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="text-xs font-medium text-jet/70 hover:text-space"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              <label className="block text-xs font-medium text-jet mb-1">Email</label>
              <input
                type="email"
                className="w-full rounded-xl border border-jet/15 bg-white px-3 py-2 text-sm text-jet focus:border-twilight focus:outline-none"
                value={editForm.email}
                onChange={e => setEditForm({ ...editForm, email: e.target.value })}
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleRegister}
          className="bg-white rounded-xl border border-jet/10 p-5 space-y-4 h-fit shadow-[0_1px_2px_rgba(30,39,73,0.04)]"
        >
          <h3 className="text-base font-semibold text-jet">Register User</h3>
          <div>
            <label className="block text-xs font-medium text-jet mb-1">Name</label>
            <input
              className={inputClass}
              placeholder="Jane Doe"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-jet mb-1">Email</label>
            <input
              type="email"
              className={inputClass}
              placeholder="jane@company.com"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-jet mb-1">Password</label>
            <input
              type="password"
              className={inputClass}
              placeholder="••••••••"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-jet mb-1">Role</label>
            <select
              className={inputClass}
              value={form.role}
              onChange={e => setForm({ ...form, role: e.target.value as UserRole })}
            >
              <option value="staff">Staff</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full px-4 py-2 rounded-xl bg-twilight hover:bg-space text-white text-sm font-medium transition-colors disabled:opacity-50"
          >
            {submitting ? 'Creating...' : 'Create User'}
          </button>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-jet/10 overflow-hidden shadow-[0_1px_2px_rgba(30,39,73,0.04)]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-jet/10 text-sm">
              <thead className="bg-periwinkle/30 text-left text-xs font-semibold text-space uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-jet/5">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-jet/60">
                      Loading users...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-jet/60">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map(u => (
                    <tr key={u.id} className="hover:bg-periwinkle/15 transition-colors">
                      <td className="px-5 py-3.5 font-medium text-jet">{u.name}</td>
                      <td className="px-5 py-3.5 text-jet/75">{u.email}</td>
                      <td className="px-5 py-3.5">{getRoleBadge(u.role)}</td>
                      <td className="px-5 py-3.5 text-jet/55 text-xs">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => startEdit(u)}
                          className="text-xs font-medium text-twilight hover:text-space"
                        >
                          Edit
                        </button>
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

export default UsersPage;

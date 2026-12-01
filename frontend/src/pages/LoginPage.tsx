import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { refreshAuth, setProfileInfo } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      setProfileInfo({ email });
      const data = await login(email, password);
      localStorage.setItem('token', data.token);
      await refreshAuth();
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(getErrorMessage(err, 'Invalid email or password'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ghost flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-[0_4px_24px_rgba(30,39,73,0.06)] border border-jet/10 p-8">
        <div className="mb-6">
          <div className="w-11 h-11 rounded-xl bg-space flex items-center justify-center font-bold text-periwinkle text-sm mb-4">
            IM
          </div>
          <h1 className="text-2xl font-semibold text-jet tracking-tight">Welcome back</h1>
          <p className="text-sm text-jet/65 mt-1">
            Sign in to manage products, categories, and stock levels.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-jet mb-1.5">
              Email address
            </label>
            <input
              type="email"
              className="w-full rounded-xl bg-ghost border border-jet/15 px-3.5 py-2.5 text-sm text-jet placeholder-jet/40 focus:border-twilight focus:outline-none focus:ring-2 focus:ring-twilight/15 transition-all"
              placeholder="you@company.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-jet mb-1.5">
              Password
            </label>
            <input
              type="password"
              className="w-full rounded-xl bg-ghost border border-jet/15 px-3.5 py-2.5 text-sm text-jet placeholder-jet/40 focus:border-twilight focus:outline-none focus:ring-2 focus:ring-twilight/15 transition-all"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-twilight hover:bg-space text-white font-medium text-sm py-2.5 px-4 transition-colors disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;

import { useState } from 'react';
import { Lock, Loader2, ShieldCheck, User } from 'lucide-react';
import api from '../api';

const LoginPage = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await api.post('/admin/login', { username, password });
      onLogin(response.data.access_token);
    } catch (err) {
      setError(err.message || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[80vh] px-4 animate-fade-in">
      <div className="glass-panel p-8 w-full max-w-md relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 via-cyan-500 to-emerald-500"></div>

        <div className="flex flex-col items-center mb-8">
          <div className="bg-blue-600/20 p-3 rounded-lg mb-4">
            <ShieldCheck className="text-blue-500" size={32} />
          </div>
          <h2 className="text-3xl font-bold text-center text-white">Cyber Admin</h2>
          <p className="text-slate-400 text-sm mt-1">Authorized personnel only</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg text-sm mb-6 animate-fade-in">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 ml-1">Username</label>
            <div className="relative group">
              <span className="absolute left-4 top-3.5 text-slate-500 group-focus-within:text-blue-500 transition-colors">
                <User size={18} />
              </span>
              <input
                type="text"
                className="input-field pl-12"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                disabled={loading}
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 ml-1">Password</label>
            <div className="relative group">
              <span className="absolute left-4 top-3.5 text-slate-500 group-focus-within:text-blue-500 transition-colors">
                <Lock size={18} />
              </span>
              <input
                type="password"
                className="input-field pl-12"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                disabled={loading}
                required
              />
            </div>
          </div>
          <button
            type="submit"
            className="btn-primary w-full py-3.5 mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Authenticating...
              </>
            ) : (
              'Sign In to Console'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;

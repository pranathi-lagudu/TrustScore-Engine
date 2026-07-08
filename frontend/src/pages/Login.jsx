import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { FiEye, FiEyeOff, FiLock, FiMail, FiShield } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await api.post('/auth/login', form);
      login(response.data.data);
      toast.success('Welcome back');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <motion.form
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit}
        className="glass-card w-full max-w-md p-8"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-600/15 text-indigo-300">
          <FiShield className="text-3xl" />
        </div>
        <h1 className="mt-6 text-center text-3xl font-semibold">Sign in</h1>
        <p className="mt-2 text-center text-sm text-slate-400">Access the trust-driven anonymous forum.</p>

        <label className="mt-8 block text-sm text-slate-300">Email</label>
        <div className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3">
          <FiMail className="text-slate-500" />
          <input
            type="email"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            className="w-full bg-transparent outline-none"
            placeholder="you@example.com"
          />
        </div>

        <label className="mt-5 block text-sm text-slate-300">Password</label>
        <div className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3">
          <FiLock className="text-slate-500" />
          <input
            type={showPassword ? 'text' : 'password'}
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            className="w-full bg-transparent outline-none"
            placeholder="••••••••"
          />
          <button type="button" onClick={() => setShowPassword((value) => !value)} className="text-slate-400">
            {showPassword ? <FiEyeOff /> : <FiEye />}
          </button>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-8 w-full rounded-2xl bg-indigo-600 px-4 py-3 font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? 'Signing in...' : 'Login'}
        </button>

        <p className="mt-6 text-center text-sm text-slate-400">
          No account yet?{' '}
          <Link to="/register" className="text-indigo-300 hover:text-indigo-200">
            Create one
          </Link>
        </p>
      </motion.form>
    </div>
  );
};

export default Login;

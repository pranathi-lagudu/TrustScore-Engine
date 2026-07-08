import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { FiKey, FiLock, FiMail, FiShield, FiUser } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    adminKey: '',
  });
  const [showAdminKey, setShowAdminKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const strength = useMemo(() => {
    const password = form.password;
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score;
  }, [form.password]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/register', {
        username: form.username,
        email: form.email,
        password: form.password,
        adminKey: showAdminKey ? form.adminKey : undefined,
      });
      login(response.data.data);
      toast.success('Account created');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const strengthWidth = `${(strength / 4) * 100}%`;
  const strengthLabel = ['Weak', 'Weak', 'Medium', 'Strong', 'Strong'][strength];
  const strengthClass = ['bg-red-500', 'bg-red-500', 'bg-yellow-400', 'bg-green-400', 'bg-green-500'][strength];

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <motion.form
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit}
        className="glass-card w-full max-w-lg p-8"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-600/15 text-indigo-300">
          <FiShield className="text-3xl" />
        </div>
        <h1 className="mt-6 text-center text-3xl font-semibold">Create account</h1>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="text-sm text-slate-300">Username</label>
            <div className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3">
              <FiUser className="text-slate-500" />
              <input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} className="w-full bg-transparent outline-none" />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="text-sm text-slate-300">Email</label>
            <div className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3">
              <FiMail className="text-slate-500" />
              <input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="w-full bg-transparent outline-none" />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="text-sm text-slate-300">Password</label>
            <div className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3">
              <FiLock className="text-slate-500" />
              <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="w-full bg-transparent outline-none" />
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
              <div className={`h-full ${strengthClass}`} style={{ width: strengthWidth }} />
            </div>
            <p className="mt-2 text-xs text-slate-400">Password strength: {strengthLabel}</p>
          </div>
          <div className="md:col-span-2">
            <label className="text-sm text-slate-300">Confirm Password</label>
            <div className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3">
              <FiLock className="text-slate-500" />
              <input type="password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} className="w-full bg-transparent outline-none" />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAdminKey((value) => !value)}
          className="mt-6 text-sm text-indigo-300 transition hover:text-indigo-200"
        >
          {showAdminKey ? 'Hide admin registration' : 'Register as Admin'}
        </button>

        {showAdminKey ? (
          <div className="mt-4">
            <label className="text-sm text-slate-300">Admin Key</label>
            <div className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3">
              <FiKey className="text-slate-500" />
              <input value={form.adminKey} onChange={(event) => setForm({ ...form, adminKey: event.target.value })} className="w-full bg-transparent outline-none" />
            </div>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="mt-8 w-full rounded-2xl bg-indigo-600 px-4 py-3 font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? 'Creating account...' : 'Register'}
        </button>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already registered?{' '}
          <Link to="/login" className="text-indigo-300 hover:text-indigo-200">
            Sign in
          </Link>
        </p>
      </motion.form>
    </div>
  );
};

export default Register;

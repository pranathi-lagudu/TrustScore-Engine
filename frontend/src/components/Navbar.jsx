import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FiLogOut, FiSearch, FiShield } from 'react-icons/fi';
import TrustBadge from './TrustBadge';
import { useAuth } from '../context/AuthContext';

const Navbar = ({ search, setSearch }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600/20 text-indigo-300">
              <FiShield className="text-xl" />
            </div>
            <div>
              <p className="text-sm text-slate-400">Anonymous Systems</p>
              <p className="text-lg font-semibold text-white">Trust Score Engine</p>
            </div>
          </Link>
        </div>

        <div className="flex w-full max-w-xl items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3">
          <FiSearch className="text-slate-500" />
          <input
            value={search}
            onChange={(event) => setSearch?.(event.target.value)}
            placeholder="Search topics..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user ? <TrustBadge trustScore={user.trust_score} /> : null}
          {user ? (
            <div className="rounded-xl border border-slate-800 px-3 py-2 text-sm text-slate-300">
              @{user.username}
            </div>
          ) : null}
          <NavLink to="/profile" className="rounded-xl border border-slate-800 px-3 py-2 text-sm text-slate-300">
            Profile
          </NavLink>
          {user?.role === 'admin' ? (
            <NavLink to="/admin" className="rounded-xl border border-indigo-500/40 px-3 py-2 text-sm text-indigo-300">
              Admin
            </NavLink>
          ) : null}
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-3 py-2 text-sm text-slate-200 transition hover:bg-slate-700"
          >
            <FiLogOut />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default Navbar;

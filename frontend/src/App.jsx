import { NavLink, Route, Routes } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Feed from './pages/Feed';
import CreatePost from './pages/CreatePost';
import Profile from './pages/Profile';
import ProtectedRoute from './components/ProtectedRoute';
import Dashboard from './pages/admin/Dashboard';
import UserList from './pages/admin/UserList';
import UserDetail from './pages/admin/UserDetail';
import SuspiciousList from './pages/admin/SuspiciousList';
import ClusterList from './pages/admin/ClusterList';
import ActivityLogs from './pages/admin/ActivityLogs';
import JobRunner from './pages/admin/JobRunner';
import api from './api/axios';
import { useEffect, useState } from 'react';

const AdminLayout = ({ children }) => (
  <div className="mx-auto max-w-7xl px-4 py-8">
    <div className="mb-6 flex flex-wrap gap-3">
      <NavLink to="/admin" end className="rounded-xl border border-slate-800 px-4 py-2 text-sm text-slate-300">
        Dashboard
      </NavLink>
      <NavLink to="/admin/users" className="rounded-xl border border-slate-800 px-4 py-2 text-sm text-slate-300">
        Users
      </NavLink>
      <NavLink to="/admin/suspicious" className="rounded-xl border border-slate-800 px-4 py-2 text-sm text-slate-300">
        Suspicious
      </NavLink>
      <NavLink to="/admin/clusters" className="rounded-xl border border-slate-800 px-4 py-2 text-sm text-slate-300">
        Clusters
      </NavLink>
      <NavLink to="/admin/logs" className="rounded-xl border border-slate-800 px-4 py-2 text-sm text-slate-300">
        Logs
      </NavLink>
      <NavLink to="/admin/jobs" className="rounded-xl border border-slate-800 px-4 py-2 text-sm text-slate-300">
        Jobs
      </NavLink>
    </div>
    {children}
  </div>
);

const StandaloneJobs = () => {
  const [jobState, setJobState] = useState({});

  const loadJobs = async () => {
    const response = await api.get('/admin/dashboard');
    setJobState(response.data.data.jobs || {});
  };

  useEffect(() => {
    loadJobs().catch(() => {});
  }, []);

  return (
    <AdminLayout>
      <JobRunner jobState={jobState} onRefresh={loadJobs} />
    </AdminLayout>
  );
};

const App = () => (
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />

    <Route element={<ProtectedRoute />}>
      <Route path="/" element={<Feed />} />
      <Route path="/post/create" element={<CreatePost />} />
      <Route path="/profile" element={<Profile />} />
    </Route>

    <Route element={<ProtectedRoute requiredRole="admin" />}>
      <Route path="/admin" element={<AdminLayout><Dashboard /></AdminLayout>} />
      <Route path="/admin/users" element={<AdminLayout><UserList /></AdminLayout>} />
      <Route path="/admin/users/:id" element={<AdminLayout><UserDetail /></AdminLayout>} />
      <Route path="/admin/suspicious" element={<AdminLayout><SuspiciousList /></AdminLayout>} />
      <Route path="/admin/clusters" element={<AdminLayout><ClusterList /></AdminLayout>} />
      <Route path="/admin/logs" element={<AdminLayout><ActivityLogs /></AdminLayout>} />
      <Route path="/admin/jobs" element={<StandaloneJobs />} />
    </Route>
  </Routes>
);

export default App;

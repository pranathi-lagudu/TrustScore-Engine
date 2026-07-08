import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';

const CreatePost = () => {
  const [topics, setTopics] = useState([]);
  const [form, setForm] = useState({ topic_id: '', content: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/topics').then((response) => setTopics(response.data.data)).catch(() => {});
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      await api.post('/posts', {
        topic_id: form.topic_id || undefined,
        content: form.content,
      });
      toast.success('Post fingerprint created');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to create post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl items-center px-4 py-10">
      <motion.form initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} onSubmit={handleSubmit} className="glass-card w-full p-8">
        <h1 className="text-3xl font-semibold">Create anonymous post</h1>
        <p className="mt-2 text-sm text-slate-400">Your content is hashed for privacy. Only the fingerprint is stored.</p>

        <div className="mt-6 rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-4 text-sm text-indigo-200">
          Your content is hashed for privacy. Only the fingerprint is stored.
        </div>

        <label className="mt-6 block text-sm text-slate-300">Topic</label>
        <select
          value={form.topic_id}
          onChange={(event) => setForm({ ...form, topic_id: event.target.value })}
          className="mt-2 w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 outline-none"
        >
          <option value="">General</option>
          {topics.map((topic) => (
            <option key={topic.topic_id} value={topic.topic_id}>
              {topic.topic_name}
            </option>
          ))}
        </select>

        <label className="mt-6 block text-sm text-slate-300">Content</label>
        <textarea
          value={form.content}
          onChange={(event) => setForm({ ...form, content: event.target.value })}
          rows={8}
          maxLength={5000}
          className="mt-2 w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 outline-none"
          placeholder="Write freely. The engine stores only the SHA256 fingerprint."
        />
        <p className="mt-2 text-right text-xs text-slate-500">{form.content.length}/5000</p>

        <button
          disabled={loading}
          className="mt-8 rounded-2xl bg-indigo-600 px-5 py-3 font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? 'Submitting...' : 'Submit Post'}
        </button>
      </motion.form>
    </div>
  );
};

export default CreatePost;

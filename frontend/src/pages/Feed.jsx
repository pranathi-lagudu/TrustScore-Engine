import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { FiPlus } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import PostCard from '../components/PostCard';
import LoadingSkeleton from '../components/LoadingSkeleton';

const Feed = () => {
  const [posts, setPosts] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTopic, setActiveTopic] = useState('all');
  const [busyPostId, setBusyPostId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [postsResponse, topicsResponse] = await Promise.all([api.get('/posts'), api.get('/topics')]);
        setPosts(postsResponse.data.data);
        setTopics(topicsResponse.data.data);
      } catch (_error) {
        toast.error('Unable to load feed');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const visiblePosts = useMemo(() => {
    return posts.filter((post) => {
      const topicMatch =
        activeTopic === 'all' ? true : Number(post.topic_id) === Number(activeTopic);
      const searchMatch = search
        ? (post.topic_name || 'general').toLowerCase().includes(search.toLowerCase())
        : true;
      return topicMatch && searchMatch;
    });
  }, [activeTopic, posts, search]);

  const handleInteract = async (postId, type) => {
    setBusyPostId(postId);
    const optimisticMap = {
      upvote: 'upvotes',
      downvote: 'downvotes',
      report: 'reports',
    };

    setPosts((current) =>
      current.map((post) =>
        post.post_id === postId ? { ...post, [optimisticMap[type]]: Number(post[optimisticMap[type]] || 0) + 1 } : post
      )
    );

    try {
      const response = await api.post('/interactions', {
        target_post_id: postId,
        interaction_type: type,
      });

      setPosts((current) =>
        current.map((post) =>
          post.post_id === postId
            ? { ...post, ...response.data.data.summary }
            : post
        )
      );
      toast.success(`${type} recorded`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Interaction failed');
      const postsResponse = await api.get('/posts');
      setPosts(postsResponse.data.data);
    } finally {
      setBusyPostId(null);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar search={search} setSearch={setSearch} />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-6 flex flex-wrap gap-3">
            <button
              onClick={() => setActiveTopic('all')}
              className={`rounded-full px-4 py-2 text-sm ${activeTopic === 'all' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300'}`}
            >
              All topics
            </button>
            {topics.map((topic) => (
              <button
                key={topic.topic_id}
                onClick={() => setActiveTopic(topic.topic_id)}
                className={`rounded-full px-4 py-2 text-sm ${Number(activeTopic) === topic.topic_id ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-300'}`}
              >
                {topic.topic_name}
              </button>
            ))}
          </div>

          {loading ? (
            <LoadingSkeleton rows={4} />
          ) : visiblePosts.length ? (
            <div className="space-y-5">
              {visiblePosts.map((post) => (
                <PostCard
                  key={post.post_id}
                  post={post}
                  onInteract={handleInteract}
                  disabled={busyPostId === post.post_id}
                />
              ))}
            </div>
          ) : (
            <div className="glass-card p-10 text-center">
              <p className="text-lg font-medium">No posts match this view yet.</p>
              <p className="mt-2 text-sm text-slate-400">Try another topic filter or create the first anonymous post.</p>
            </div>
          )}
        </motion.div>
      </div>

      <Link
        to="/post/create"
        className="fixed bottom-8 right-8 inline-flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-xl text-white shadow-lg transition hover:scale-105 hover:bg-indigo-500"
      >
        <FiPlus />
      </Link>
    </div>
  );
};

export default Feed;

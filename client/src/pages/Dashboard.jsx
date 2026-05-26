import React, { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { ArrowBigUp, ArrowBigDown, MessageSquare, Tag, Search, Hash, Star } from 'lucide-react';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [selectedCategory, selectedTag, page]);

  const fetchCategories = async () => {
    try {
      const res = await axios.get(`${API_URL}/categories`);
      if (res.data.success) {
        setCategories(res.data.categories);
      }
    } catch (err) {
      console.error('Error fetching categories:', err.message);
    }
  };

  const fetchPosts = async () => {
    setLoading(true);
    try {
      let url = `${API_URL}/posts?page=${page}&limit=10`;
      if (selectedCategory) url += `&category=${encodeURIComponent(selectedCategory)}`;
      if (selectedTag) url += `&tag=${encodeURIComponent(selectedTag)}`;
      if (searchQuery) url += `&q=${encodeURIComponent(searchQuery)}`;

      const res = await axios.get(url);
      if (res.data.success) {
        setPosts(res.data.posts);
        setTotalPages(res.data.pages);
      }
    } catch (err) {
      console.error('Error fetching posts:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchPosts();
  };

  const handleVote = async (postId, type) => {
    if (!user) {
      alert('Please log in to vote!');
      return;
    }
    try {
      const res = await axios.post(`${API_URL}/posts/${postId}/vote`, { type });
      if (res.data.success) {
        // Update vote and score in state
        setPosts(prevPosts =>
          prevPosts.map(post => {
            if (post._id === postId) {
              return { ...post, score: res.data.score };
            }
            return post;
          })
        );
      }
    } catch (err) {
      console.error('Voting failed:', err.message);
    }
  };

  const clearFilters = () => {
    setSelectedCategory('');
    setSelectedTag('');
    setSearchQuery('');
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
      {/* Sidebar: Categories & Filters */}
      <div className="lg:col-span-1 space-y-6">
        {/* Categories Panel */}
        <div className="glass rounded-2xl p-5 shadow-md">
          <h3 className="text-base font-semibold text-slate-200 mb-4 flex items-center gap-2">
            <Hash className="h-4 w-4 text-indigo-500" />
            Categories
          </h3>
          <div className="space-y-1.5">
            <button
              onClick={() => {
                setSelectedCategory('');
                setPage(1);
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all ${
                selectedCategory === ''
                  ? 'bg-indigo-600/10 border-l-2 border-indigo-500 text-indigo-400 font-medium'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              All Discussions
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setSelectedTag('');
                  setPage(1);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all ${
                  selectedCategory === cat.slug
                    ? 'bg-indigo-600/10 border-l-2 border-indigo-500 text-indigo-400 font-medium'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Links / Live Chat panel */}
        <div className="glass rounded-2xl p-5 shadow-md">
          <h3 className="text-base font-semibold text-slate-200 mb-4 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-purple-500" />
            Live Channels
          </h3>
          <div className="space-y-2">
            <Link
              to="/chat?room=general"
              className="flex items-center justify-between p-2.5 rounded-lg border border-slate-800/50 bg-slate-950/20 hover:bg-slate-800/30 transition-all text-sm text-slate-300 hover:text-indigo-400"
            >
              <span># general</span>
              <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">Chat</span>
            </Link>
            <Link
              to="/chat?room=programming"
              className="flex items-center justify-between p-2.5 rounded-lg border border-slate-800/50 bg-slate-950/20 hover:bg-slate-800/30 transition-all text-sm text-slate-300 hover:text-indigo-400"
            >
              <span># programming</span>
              <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">Chat</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Area: Search, Feed, Pagination */}
      <div className="lg:col-span-3 space-y-6">
        {/* Search and Action Bar */}
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <form onSubmit={handleSearchSubmit} className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-500" />
            <input
              type="text"
              placeholder="Search discussions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl pl-10 pr-4 py-2 text-sm outline-none transition-colors"
            />
          </form>

          {(selectedCategory || selectedTag || searchQuery) && (
            <button
              onClick={clearFilters}
              className="text-xs text-rose-400 hover:text-rose-300 font-medium transition-colors"
            >
              Clear Filters
            </button>
          )}

          <Link
            to="/create-post"
            className="w-full sm:w-auto text-center bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-5 py-2 rounded-xl text-sm transition-all shadow-lg shadow-indigo-600/15"
          >
            Create Discussion
          </Link>
        </div>

        {/* Discussions Feed */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
            <p className="text-slate-500 text-sm">Loading discussions...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="glass rounded-2xl p-12 text-center text-slate-500 shadow-md">
            No discussions found matching criteria. Be the first to ask!
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <div
                key={post._id}
                className="glass rounded-2xl p-5 hover:border-slate-700/60 transition-all flex items-start gap-4 shadow-md relative group"
              >
                {/* Voting Panel */}
                <div className="flex flex-col items-center justify-center p-1 bg-slate-950/20 rounded-xl border border-slate-800/40 shrink-0">
                  <button
                    onClick={() => handleVote(post._id, 'UP')}
                    className="p-1 text-slate-500 hover:text-indigo-400 transition-colors"
                  >
                    <ArrowBigUp className="h-6 w-6" />
                  </button>
                  <span className="text-sm font-bold text-slate-200 my-0.5">{post.score}</span>
                  <button
                    onClick={() => handleVote(post._id, 'DOWN')}
                    className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                  >
                    <ArrowBigDown className="h-6 w-6" />
                  </button>
                </div>

                {/* Content Panel */}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <img
                      src={post.author?.avatarUrl}
                      alt="Avatar"
                      className="h-5 w-5 rounded-full border border-slate-800"
                    />
                    <span className="font-medium text-slate-400">{post.author?.username}</span>
                    <span>•</span>
                    <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                    <span>•</span>
                    <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full text-[10px]">
                      {post.category?.name}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-200 group-hover:text-indigo-400 transition-colors">
                    <Link to={`/post/${post._id}`}>{post.title}</Link>
                  </h2>

                  <p className="text-slate-400 text-sm line-clamp-2 leading-relaxed">
                    {post.contentMd}
                  </p>

                  <div className="flex items-center justify-between pt-2">
                    {/* Tags */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {post.tags?.map((t, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            setSelectedTag(t);
                            setPage(1);
                          }}
                          className="flex items-center space-x-1 border border-slate-800 hover:border-indigo-500 bg-slate-950/20 hover:bg-indigo-600/5 px-2 py-0.5 rounded-lg text-xs text-slate-400 hover:text-indigo-400 transition-all"
                        >
                          <Tag className="h-3 w-3" />
                          <span>{t}</span>
                        </button>
                      ))}
                    </div>

                    {/* Comment Count */}
                    <Link
                      to={`/post/${post._id}`}
                      className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-indigo-400 transition-colors"
                    >
                      <MessageSquare className="h-4 w-4" />
                      <span>{post.commentsCount} replies</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center space-x-3 pt-6">
            <button
              disabled={page === 1}
              onClick={() => setPage(p => Math.max(p - 1, 1))}
              className="px-4 py-2 border border-slate-800 hover:border-indigo-500 rounded-xl text-xs text-slate-400 hover:text-slate-200 disabled:opacity-40 transition-colors"
            >
              Previous
            </button>
            <span className="text-xs text-slate-500">
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page === totalPages}
              onClick={() => setPage(p => Math.min(p + 1, totalPages))}
              className="px-4 py-2 border border-slate-800 hover:border-indigo-500 rounded-xl text-xs text-slate-400 hover:text-slate-200 disabled:opacity-40 transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

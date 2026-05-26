import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { MessageSquare, AlertCircle, PlusCircle } from 'lucide-react';

const CreatePost = () => {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [contentMd, setContentMd] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [tags, setTags] = useState('');
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    fetchCategories();
  }, []);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !contentMd || !categoryName) {
      setError('Title, content, and category are required');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await axios.post(`${API_URL}/posts`, {
        title,
        contentMd,
        categoryName,
        tags
      });

      if (res.data.success) {
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit discussion. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="glass rounded-2xl p-8 shadow-2xl relative overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl"></div>

        <div className="flex items-center space-x-3 mb-6 relative z-10">
          <div className="p-2.5 bg-indigo-600/10 rounded-xl border border-indigo-500/20">
            <PlusCircle className="h-6 w-6 text-indigo-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Start a New Discussion</h2>
            <p className="text-slate-400 text-xs mt-0.5">Share your ideas or ask a question to the community</p>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm rounded-lg flex items-start space-x-2 relative z-10">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
          <div>
            <label className="block text-slate-300 text-sm font-medium mb-1.5">Discussion Title</label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="e.g. How can I scale Socket.IO servers with Redis adapter?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-950/50 border border-slate-800 focus:border-indigo-500 rounded-lg px-4 py-2.5 text-sm outline-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-slate-300 text-sm font-medium mb-1.5">Category</label>
              <div className="flex gap-2">
                <select
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  className="w-full bg-slate-950/50 border border-slate-800 focus:border-indigo-500 rounded-lg px-4 py-2.5 text-sm outline-none transition-colors"
                >
                  <option value="">Select an existing category...</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">Or type a new category in the box below if not listed.</p>
            </div>

            <div>
              <label className="block text-slate-300 text-sm font-medium mb-1.5">Create New Category</label>
              <input
                type="text"
                placeholder="e.g. Web3 Development"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                className="w-full bg-slate-950/50 border border-slate-800 focus:border-indigo-500 rounded-lg px-4 py-2.5 text-sm outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 text-sm font-medium mb-1.5">Tags (Comma separated)</label>
            <input
              type="text"
              placeholder="react, socketio, scaling, node"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full bg-slate-950/50 border border-slate-800 focus:border-indigo-500 rounded-lg px-4 py-2.5 text-sm outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-slate-300 text-sm font-medium mb-1.5">Discussion Content</label>
            <textarea
              required
              rows={8}
              placeholder="Describe your issue or write details... Markdown styling is fully supported."
              value={contentMd}
              onChange={(e) => setContentMd(e.target.value)}
              className="w-full bg-slate-950/50 border border-slate-800 focus:border-indigo-500 rounded-lg px-4 py-2.5 text-sm outline-none font-mono transition-colors resize-y"
            ></textarea>
          </div>

          <div className="flex items-center justify-end space-x-4 pt-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-5 py-2.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Posting...' : 'Post Discussion'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePost;

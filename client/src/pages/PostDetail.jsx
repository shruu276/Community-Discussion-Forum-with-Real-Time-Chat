import React, { useEffect, useState, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { ArrowBigUp, ArrowBigDown, CornerDownRight, Trash, Flag, MessageSquare, Tag, CornerUpLeft } from 'lucide-react';

const PostDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [replyToId, setReplyToId] = useState(null); // ID of comment being replied to
  const [replyText, setReplyText] = useState('');
  const [userVote, setUserVote] = useState(null);
  const [loading, setLoading] = useState(true);

  // Moderation flag states
  const [showFlagModal, setShowFlagModal] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [flagTarget, setFlagTarget] = useState({ type: '', id: '' });

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    fetchPostAndComments();
  }, [id]);

  const fetchPostAndComments = async () => {
    setLoading(true);
    try {
      // Get post
      const postRes = await axios.get(`${API_URL}/posts/${id}`);
      if (postRes.data.success) {
        setPost(postRes.data.post);
        setUserVote(postRes.data.userVote);
      }

      // Get comments
      const commentsRes = await axios.get(`${API_URL}/comments/${id}`);
      if (commentsRes.data.success) {
        setComments(commentsRes.data.comments);
      }
    } catch (err) {
      console.error('Failed to load thread details:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (type) => {
    if (!user) {
      alert('Please log in to vote!');
      return;
    }
    try {
      const res = await axios.post(`${API_URL}/posts/${id}/vote`, { type });
      if (res.data.success) {
        setPost(prev => ({ ...prev, score: res.data.score }));
        setUserVote(res.data.userVote);
      }
    } catch (err) {
      console.error('Voting failed:', err.message);
    }
  };

  const handleDeletePost = async () => {
    if (!window.confirm('Are you sure you want to delete this discussion thread?')) return;
    try {
      const res = await axios.delete(`${API_URL}/posts/${id}`);
      if (res.data.success) {
        navigate('/');
      }
    } catch (err) {
      console.error('Delete failed:', err.message);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newCommentText.trim() || !user) return;

    try {
      const res = await axios.post(`${API_URL}/comments`, {
        postId: id,
        contentMd: newCommentText.trim()
      });

      if (res.data.success) {
        setComments(prev => [...prev, res.data.comment]);
        setNewCommentText('');
        // Increment count locally
        setPost(prev => ({ ...prev, commentsCount: prev.commentsCount + 1 }));
      }
    } catch (err) {
      console.error('Failed to post comment:', err.message);
    }
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !user || !replyToId) return;

    try {
      const res = await axios.post(`${API_URL}/comments`, {
        postId: id,
        contentMd: replyText.trim(),
        parentId: replyToId
      });

      if (res.data.success) {
        setComments(prev => [...prev, res.data.comment]);
        setReplyText('');
        setReplyToId(null);
        // Increment count locally
        setPost(prev => ({ ...prev, commentsCount: prev.commentsCount + 1 }));
      }
    } catch (err) {
      console.error('Failed to post reply:', err.message);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      const res = await axios.delete(`${API_URL}/comments/${commentId}`);
      if (res.data.success) {
        setComments(prev => prev.filter(c => c._id !== commentId));
        setPost(prev => ({ ...prev, commentsCount: prev.commentsCount - 1 }));
      }
    } catch (err) {
      console.error('Delete comment failed:', err.message);
    }
  };

  const openFlagModal = (type, targetId) => {
    setFlagTarget({ type, id: targetId });
    setFlagReason('');
    setShowFlagModal(true);
  };

  const submitFlag = async () => {
    if (!flagReason.trim()) return;
    try {
      const payload = { reason: flagReason.trim() };
      if (flagTarget.type === 'post') {
        payload.postId = flagTarget.id;
      } else {
        payload.commentId = flagTarget.id;
      }

      const res = await axios.post(`${API_URL}/moderation/flag`, payload);
      if (res.data.success) {
        alert('Content reported to moderation queue. Thank you.');
        setShowFlagModal(false);
      }
    } catch (err) {
      console.error('Flag submission failed:', err.message);
    }
  };

  // Nest comments structure: parent -> replies
  const nestComments = (flatComments) => {
    const commentMap = {};
    const roots = [];

    flatComments.forEach(comment => {
      commentMap[comment._id] = { ...comment, replies: [] };
    });

    flatComments.forEach(comment => {
      if (comment.parentId) {
        if (commentMap[comment.parentId]) {
          commentMap[comment.parentId].replies.push(commentMap[comment._id]);
        } else {
          roots.push(commentMap[comment._id]);
        }
      } else {
        roots.push(commentMap[comment._id]);
      }
    });

    return roots;
  };

  const nestedComments = nestComments(comments);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 space-y-3">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
        <p className="text-slate-500 text-sm">Loading discussion details...</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center glass rounded-2xl">
        <h2 className="text-xl font-semibold">Discussion Not Found</h2>
        <Link to="/" className="text-indigo-400 hover:underline mt-4 inline-block">
          Go back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Main Discussion Thread Card */}
      <div className="glass rounded-2xl p-6 shadow-xl border border-slate-800 flex gap-5">
        {/* Voting Panel */}
        <div className="flex flex-col items-center p-1.5 bg-slate-950/20 border border-slate-800/40 rounded-xl shrink-0 h-28 justify-center">
          <button
            onClick={() => handleVote('UP')}
            className={`p-1 transition-colors ${userVote === 'UP' ? 'text-indigo-400' : 'text-slate-500 hover:text-indigo-400'}`}
          >
            <ArrowBigUp className="h-7 w-7" />
          </button>
          <span className="text-base font-bold text-slate-200 my-0.5">{post.score}</span>
          <button
            onClick={() => handleVote('DOWN')}
            className={`p-1 transition-colors ${userVote === 'DOWN' ? 'text-rose-400' : 'text-slate-500 hover:text-rose-400'}`}
          >
            <ArrowBigDown className="h-7 w-7" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/50 pb-3">
            <div className="flex items-center space-x-2 text-xs text-slate-400">
              <img
                src={post.author?.avatarUrl}
                alt="Avatar"
                className="h-6 w-6 rounded-full border border-indigo-500/20"
              />
              <span className="font-semibold text-slate-300">{post.author?.username}</span>
              <span>•</span>
              <span>{new Date(post.createdAt).toLocaleDateString()}</span>
              <span>•</span>
              <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-[10px]">
                {post.category?.name}
              </span>
            </div>

            {/* Moderation/Delete Controls */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => openFlagModal('post', post._id)}
                className="p-1.5 text-slate-500 hover:text-amber-500 rounded-lg hover:bg-slate-800/50 transition-all"
                title="Report Post"
              >
                <Flag className="h-4 w-4" />
              </button>
              {user && (post.author?._id === user._id || user.role === 'ADMIN' || user.role === 'MOD') && (
                <button
                  onClick={handleDeletePost}
                  className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-800/50 transition-all"
                  title="Delete Post"
                >
                  <Trash className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <h1 className="text-xl md:text-2xl font-bold text-slate-100">{post.title}</h1>

          <div className="text-slate-300 leading-relaxed whitespace-pre-line font-light text-sm prose prose-invert">
            {post.contentMd}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/30">
            {post.tags?.map((t, idx) => (
              <span
                key={idx}
                className="flex items-center space-x-1 border border-slate-800 bg-slate-950/20 px-2.5 py-0.5 rounded-lg text-xs text-slate-400"
              >
                <Tag className="h-3 w-3 text-indigo-500" />
                <span>{t}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Reply Submission Box */}
      {user ? (
        <form onSubmit={handleCommentSubmit} className="glass rounded-2xl p-5 shadow-lg border border-slate-800 space-y-3">
          <div className="flex items-center space-x-2 text-sm text-slate-300">
            <MessageSquare className="h-4 w-4 text-indigo-400" />
            <span className="font-semibold">Join the discussion</span>
          </div>
          <textarea
            required
            rows={3}
            placeholder="Write your response... Markdown blocks are formatted."
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            className="w-full bg-slate-950/50 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors font-sans resize-y"
          ></textarea>
          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg px-5 py-2 text-xs font-semibold transition-colors"
            >
              Post Comment
            </button>
          </div>
        </form>
      ) : (
        <div className="glass rounded-2xl p-5 text-center text-slate-400 shadow-md border border-slate-800 text-sm">
          Please <Link to="/login" className="text-indigo-400 hover:underline">log in</Link> to post comments and join discussions.
        </div>
      )}

      {/* Comment Section Header */}
      <h2 className="text-base font-semibold text-slate-200 border-b border-slate-800 pb-2">
        Replies ({comments.length})
      </h2>

      {/* Comment Feed Tree */}
      <div className="space-y-4">
        {nestedComments.length === 0 ? (
          <div className="text-slate-500 text-center py-6 text-sm">No replies yet. Start the conversation!</div>
        ) : (
          nestedComments.map((rootComment) => (
            <div key={rootComment._id} className="space-y-3">
              {/* Root Comment Box */}
              <div className="glass rounded-2xl p-5 shadow-sm border border-slate-800/80 hover:border-slate-800 transition-colors">
                <div className="flex items-center justify-between border-b border-slate-800/40 pb-2 mb-2 text-xs">
                  <div className="flex items-center space-x-2 text-slate-400">
                    <img
                      src={rootComment.author?.avatarUrl}
                      alt="Avatar"
                      className="h-5 w-5 rounded-full border border-slate-800"
                    />
                    <span className="font-semibold text-slate-300">{rootComment.author?.username}</span>
                    <span>•</span>
                    <span>{new Date(rootComment.createdAt).toLocaleDateString()}</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => openFlagModal('comment', rootComment._id)}
                      className="p-1 text-slate-500 hover:text-amber-500 rounded"
                      title="Flag Comment"
                    >
                      <Flag className="h-3 w-3" />
                    </button>
                    {user && (
                      <button
                        onClick={() => {
                          setReplyToId(rootComment._id);
                          setReplyText('');
                        }}
                        className="p-1 text-slate-500 hover:text-indigo-400 rounded flex items-center space-x-0.5 text-[10px]"
                        title="Reply"
                      >
                        <CornerUpLeft className="h-3 w-3" />
                        <span>Reply</span>
                      </button>
                    )}
                    {user && (rootComment.author?._id === user._id || user.role === 'ADMIN' || user.role === 'MOD') && (
                      <button
                        onClick={() => handleDeleteComment(rootComment._id)}
                        className="p-1 text-slate-500 hover:text-rose-400 rounded"
                        title="Delete Comment"
                      >
                        <Trash className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-slate-300 text-sm whitespace-pre-line leading-relaxed font-light">
                  {rootComment.contentMd}
                </div>
              </div>

              {/* Reply Box Sub-Form */}
              {replyToId === rootComment._id && (
                <form
                  onSubmit={handleReplySubmit}
                  className="ml-8 glass rounded-xl p-4 border border-slate-800 space-y-2.5 relative"
                >
                  <div className="text-xs text-indigo-400 font-semibold flex items-center gap-1.5">
                    <CornerDownRight className="h-3.5 w-3.5" />
                    Replying to {rootComment.author?.username}
                  </div>
                  <textarea
                    required
                    rows={2}
                    placeholder="Write a reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="w-full bg-slate-950/50 border border-slate-800 focus:border-indigo-500 rounded-lg px-3 py-1.5 text-xs outline-none transition-colors font-sans resize-y"
                  ></textarea>
                  <div className="flex justify-end space-x-2">
                    <button
                      type="button"
                      onClick={() => setReplyToId(null)}
                      className="px-3 py-1 rounded border border-slate-800 hover:bg-slate-800 text-[10px] font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-indigo-600 hover:bg-indigo-500 text-white rounded px-3 py-1 text-[10px] font-semibold"
                    >
                      Submit
                    </button>
                  </div>
                </form>
              )}

              {/* Threaded Replies (Nested) */}
              {rootComment.replies.map((reply) => (
                <div key={reply._id} className="ml-8 border-l-2 border-slate-800/80 pl-4 space-y-2">
                  <div className="glass rounded-xl p-4 shadow-sm border border-slate-800/60 bg-slate-950/10">
                    <div className="flex items-center justify-between border-b border-slate-800/30 pb-2 mb-2 text-xs">
                      <div className="flex items-center space-x-2 text-slate-400">
                        <img
                          src={reply.author?.avatarUrl}
                          alt="Avatar"
                          className="h-4 w-4 rounded-full border border-slate-800"
                        />
                        <span className="font-semibold text-slate-300">{reply.author?.username}</span>
                        <span>•</span>
                        <span>{new Date(reply.createdAt).toLocaleDateString()}</span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => openFlagModal('comment', reply._id)}
                          className="p-1 text-slate-500 hover:text-amber-500 rounded"
                          title="Flag Reply"
                        >
                          <Flag className="h-3 w-3" />
                        </button>
                        {user && (reply.author?._id === user._id || user.role === 'ADMIN' || user.role === 'MOD') && (
                          <button
                            onClick={() => handleDeleteComment(reply._id)}
                            className="p-1 text-slate-500 hover:text-rose-400 rounded"
                            title="Delete Reply"
                          >
                            <Trash className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="text-slate-300 text-xs whitespace-pre-line leading-relaxed font-light">
                      {reply.contentMd}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))
        )}
      </div>

      {/* Moderation Flag Modal */}
      {showFlagModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass max-w-sm w-full p-6 rounded-2xl shadow-2xl space-y-4">
            <div className="flex items-center space-x-2 text-slate-200 border-b border-slate-800 pb-3">
              <Flag className="h-5 w-5 text-amber-500 animate-pulse" />
              <h3 className="font-semibold text-sm">Flag for Moderation</h3>
            </div>
            <div className="space-y-3">
              <label className="block text-slate-400 text-xs font-medium">Reason for reporting</label>
              <textarea
                rows={3}
                required
                placeholder="e.g. Spam, harassment, inappropriate content..."
                value={flagReason}
                onChange={(e) => setFlagReason(e.target.value)}
                className="w-full bg-slate-950/50 border border-slate-800 focus:border-indigo-500 rounded-lg px-3 py-2 text-xs outline-none transition-colors"
              ></textarea>
            </div>
            <div className="flex items-center justify-end space-x-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowFlagModal(false)}
                className="px-4 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitFlag}
                className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg px-4 py-1.5 text-xs font-semibold"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PostDetail;

const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const Vote = require('../models/Vote');

// @desc    Get comments for a specific post
// @route   GET /api/comments/:postId
// @access  Public
exports.getCommentsByPost = async (req, res, next) => {
  try {
    const comments = await Comment.find({ post: req.params.postId })
      .populate('author', 'username avatarUrl role')
      .sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      count: comments.length,
      comments
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Create a comment
// @route   POST /api/comments
// @access  Private
exports.createComment = async (req, res, next) => {
  try {
    const { postId, contentMd, parentId } = req.body;

    if (!postId || !contentMd) {
      return res.status(400).json({ success: false, message: 'Post ID and content are required' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Create comment
    const comment = new Comment({
      post: postId,
      author: req.user.id,
      contentMd,
      parentId: parentId || null
    });

    await comment.save();

    const populatedComment = await Comment.findById(comment._id)
      .populate('author', 'username avatarUrl role');

    // Create Notification logic
    try {
      if (parentId) {
        // Reply to existing comment
        const parentComment = await Comment.findById(parentId);
        if (parentComment && parentComment.author.toString() !== req.user.id) {
          await Notification.create({
            user: parentComment.author,
            kind: 'reply',
            sender: req.user.id,
            post: postId,
            comment: comment._id
          });
        }
      } else {
        // Comment directly on post
        if (post.author.toString() !== req.user.id) {
          await Notification.create({
            user: post.author,
            kind: 'reply',
            sender: req.user.id,
            post: postId,
            comment: comment._id
          });
        }
      }
    } catch (notifErr) {
      console.error('Notification creation failed:', notifErr.message);
    }

    res.status(201).json({
      success: true,
      comment: populatedComment
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete comment
// @route   DELETE /api/comments/:id
// @access  Private
exports.deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }

    // Check ownership or roles
    if (comment.author.toString() !== req.user.id && req.user.role === 'MEMBER') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this comment' });
    }

    // We use deleteOne to fire post hooks
    await comment.deleteOne();

    res.status(200).json({ success: true, message: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

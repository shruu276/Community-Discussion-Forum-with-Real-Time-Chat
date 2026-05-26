const Post = require('../models/Post');
const Category = require('../models/Category');
const Vote = require('../models/Vote');
const Flag = require('../models/Flag');

// @desc    Get all posts (discussions)
// @route   GET /api/posts
// @access  Public
exports.getPosts = async (req, res, next) => {
  try {
    const { category, tag, q, page = 1, limit = 10 } = req.query;

    const query = {};

    // Filter by Category slug if provided
    if (category) {
      const cat = await Category.findOne({ slug: category });
      if (cat) {
        query.category = cat._id;
      } else {
        return res.status(200).json({ success: true, count: 0, posts: [] });
      }
    }

    // Filter by tag if provided
    if (tag) {
      query.tags = tag;
    }

    // Search query
    if (q) {
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { contentMd: { $regex: q, $options: 'i' } }
      ];
    }

    const skipIndex = (page - 1) * limit;

    const posts = await Post.find(query)
      .populate('author', 'username avatarUrl role')
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skipIndex)
      .limit(Number(limit));

    const total = await Post.countDocuments(query);

    res.status(200).json({
      success: true,
      count: posts.length,
      total,
      pages: Math.ceil(total / limit),
      posts
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get single post by ID
// @route   GET /api/posts/:id
// @access  Public
exports.getPostById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username avatarUrl role')
      .populate('category', 'name slug');

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Get current user vote if user is logged in
    let userVote = null;
    if (req.headers.authorization) {
      try {
        const jwt = require('jsonwebtoken');
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkey123');
        const voteRecord = await Vote.findOne({ user: decoded.id, post: post._id });
        if (voteRecord) {
          userVote = voteRecord.type;
        }
      } catch (err) {
        // Continue without vote
      }
    }

    res.status(200).json({
      success: true,
      post,
      userVote
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Create new post
// @route   POST /api/posts
// @access  Private
exports.createPost = async (req, res, next) => {
  try {
    const { title, contentMd, categoryName, tags } = req.body;

    if (!title || !contentMd || !categoryName) {
      return res.status(400).json({ success: false, message: 'Title, content, and category are required' });
    }

    // Find or create category
    let category = await Category.findOne({ name: categoryName });
    if (!category) {
      category = await Category.create({ name: categoryName });
    }

    // Process tags (comma separated or array)
    let processedTags = [];
    if (tags) {
      processedTags = Array.isArray(tags) 
        ? tags.map(t => t.trim()) 
        : tags.split(',').map(t => t.trim()).filter(Boolean);
    }

    const post = await Post.create({
      title,
      contentMd,
      category: category._id,
      author: req.user.id,
      tags: processedTags
    });

    const populatedPost = await Post.findById(post._id)
      .populate('author', 'username avatarUrl role')
      .populate('category', 'name slug');

    res.status(201).json({
      success: true,
      post: populatedPost
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete post
// @route   DELETE /api/posts/:id
// @access  Private
exports.deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Check ownership or admin/mod roles
    if (post.author.toString() !== req.user.id && req.user.role === 'MEMBER') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this post' });
    }

    await Post.findByIdAndDelete(post._id);

    res.status(200).json({ success: true, message: 'Post deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Vote on a post
// @route   POST /api/posts/:id/vote
// @access  Private
exports.votePost = async (req, res, next) => {
  try {
    const { type } = req.body; // 'UP' or 'DOWN'
    const postId = req.params.id;

    if (!['UP', 'DOWN'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid vote type. Use UP or DOWN' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Check if vote already exists
    const existingVote = await Vote.findOne({ user: req.user.id, post: postId });

    let scoreChange = 0;

    if (existingVote) {
      if (existingVote.type === type) {
        // Clicking same vote removes it
        await Vote.deleteOne({ _id: existingVote._id });
        scoreChange = type === 'UP' ? -1 : 1;
      } else {
        // Changing vote type
        existingVote.type = type;
        await existingVote.save();
        scoreChange = type === 'UP' ? 2 : -2;
      }
    } else {
      // Creating new vote
      await Vote.create({
        user: req.user.id,
        post: postId,
        type
      });
      scoreChange = type === 'UP' ? 1 : -1;
    }

    // Update post score
    post.score += scoreChange;
    await post.save();

    res.status(200).json({
      success: true,
      score: post.score,
      userVote: existingVote && existingVote.type === type ? null : type
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

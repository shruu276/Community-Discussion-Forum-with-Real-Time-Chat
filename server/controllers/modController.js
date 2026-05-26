const Flag = require('../models/Flag');
const Post = require('../models/Post');
const Comment = require('../models/Comment');

// @desc    Flag content (Post or Comment)
// @route   POST /api/moderation/flag
// @access  Private
exports.flagContent = async (req, res, next) => {
  try {
    const { postId, commentId, reason } = req.body;

    if (!reason) {
      return res.status(400).json({ success: false, message: 'Please provide a reason' });
    }

    if (!postId && !commentId) {
      return res.status(400).json({ success: false, message: 'Either post ID or comment ID is required' });
    }

    const flagData = {
      reason,
      reporter: req.user.id
    };

    if (postId) {
      flagData.post = postId;
    } else {
      flagData.comment = commentId;
    }

    const flag = await Flag.create(flagData);

    res.status(201).json({
      success: true,
      message: 'Content flagged. Moderation team will review.',
      flag
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all flagged content (Moderators/Admins only)
// @route   GET /api/moderation/queue
// @access  Private (MOD/ADMIN)
exports.getFlagQueue = async (req, res, next) => {
  try {
    const queue = await Flag.find({ status: 'PENDING' })
      .populate({
        path: 'post',
        populate: { path: 'author', select: 'username' }
      })
      .populate({
        path: 'comment',
        populate: { path: 'author', select: 'username' }
      })
      .populate('reporter', 'username')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: queue.length,
      queue
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Resolve a moderation flag
// @route   POST /api/moderation/resolve/:id
// @access  Private (MOD/ADMIN)
exports.resolveFlag = async (req, res, next) => {
  try {
    const { action } = req.body; // 'DELETE_CONTENT' or 'DISMISS'
    const flagId = req.params.id;

    const flag = await Flag.findById(flagId);
    if (!flag) {
      return res.status(404).json({ success: false, message: 'Flag record not found' });
    }

    if (action === 'DELETE_CONTENT') {
      if (flag.post) {
        await Post.findByIdAndDelete(flag.post);
      } else if (flag.comment) {
        const comment = await Comment.findById(flag.comment);
        if (comment) {
          await comment.deleteOne();
        }
      }
      flag.status = 'RESOLVED';
    } else if (action === 'DISMISS') {
      flag.status = 'DISMISSED';
    } else {
      return res.status(400).json({ success: false, message: 'Invalid moderation action' });
    }

    await flag.save();

    res.status(200).json({
      success: true,
      message: `Flag ${flag.status.toLowerCase()} successfully`,
      flag
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

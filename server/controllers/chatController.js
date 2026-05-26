const Message = require('../models/Message');
const Category = require('../models/Category');
const Notification = require('../models/Notification');

// @desc    Get message history for a specific room
// @route   GET /api/chat/messages/:room
// @access  Private
exports.getMessages = async (req, res, next) => {
  try {
    const { room } = req.params;
    const { limit = 50 } = req.query;

    const messages = await Message.find({ room })
      .populate('author', 'username avatarUrl role')
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    // Reverse to return chronological order
    res.status(200).json({
      success: true,
      count: messages.length,
      messages: messages.reverse()
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all categories
// @route   GET /api/categories
// @access  Public
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.status(200).json({ success: true, count: categories.length, categories });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get notifications for active user
// @route   GET /api/notifications
// @access  Private
exports.getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user: req.user.id })
      .populate('sender', 'username avatarUrl')
      .populate('post', 'title')
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({ success: true, count: notifications.length, notifications });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Mark all user notifications as read
// @route   PUT /api/notifications/read
// @access  Private
exports.markNotificationsAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { user: req.user.id, seen: false },
      { $set: { seen: true } }
    );

    res.status(200).json({ success: true, message: 'Notifications marked as read' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

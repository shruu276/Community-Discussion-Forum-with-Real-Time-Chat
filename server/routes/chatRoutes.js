const express = require('express');
const router = express.Router();
const {
  getMessages,
  getCategories,
  getNotifications,
  markNotificationsAsRead
} = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

router.get('/categories', getCategories);
router.get('/chat/messages/:room', protect, getMessages);
router.get('/notifications', protect, getNotifications);
router.put('/notifications/read', protect, markNotificationsAsRead);

module.exports = router;

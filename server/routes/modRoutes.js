const express = require('express');
const router = express.Router();
const {
  flagContent,
  getFlagQueue,
  resolveFlag
} = require('../controllers/modController');
const { protect, authorize } = require('../middleware/auth');

router.post('/flag', protect, flagContent);
router.get('/queue', protect, authorize('MOD', 'ADMIN'), getFlagQueue);
router.post('/resolve/:id', protect, authorize('MOD', 'ADMIN'), resolveFlag);

module.exports = router;

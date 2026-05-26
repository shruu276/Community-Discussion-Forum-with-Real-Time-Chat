const mongoose = require('mongoose');

const VoteSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  post: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    default: null
  },
  comment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    default: null
  },
  type: {
    type: String,
    enum: ['UP', 'DOWN'],
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Enforce unique voting: one user can vote once per post or comment
VoteSchema.index({ user: 1, post: 1 }, { unique: true, partialFilterExpression: { post: { $type: "objectId" } } });
VoteSchema.index({ user: 1, comment: 1 }, { unique: true, partialFilterExpression: { comment: { $type: "objectId" } } });

module.exports = mongoose.model('Vote', VoteSchema);

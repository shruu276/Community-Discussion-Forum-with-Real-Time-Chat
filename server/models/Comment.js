const mongoose = require('mongoose');

const CommentSchema = new mongoose.Schema({
  post: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: true
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  contentMd: {
    type: String,
    required: [true, 'Please write something in your comment'],
    trim: true
  },
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the Post comments count when a comment is saved or removed
CommentSchema.post('save', async function() {
  await this.model('Post').findByIdAndUpdate(this.post, {
    $inc: { commentsCount: 1 }
  });
});

CommentSchema.post('deleteOne', { document: true, query: false }, async function() {
  await this.model('Post').findByIdAndUpdate(this.post, {
    $inc: { commentsCount: -1 }
  });
});

module.exports = mongoose.model('Comment', CommentSchema);

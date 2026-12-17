const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  entityType: {
    type: String,
    enum: ['task', 'bug', 'release'],
    required: true
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  body: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 2000
  }
}, { timestamps: true });

commentSchema.index({ entityType: 1, entityId: 1, createdAt: 1 });

module.exports = mongoose.model('Comment', commentSchema);

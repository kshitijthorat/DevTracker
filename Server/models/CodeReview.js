const mongoose = require('mongoose');

const codeReviewSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  taskId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true
  },
  requestedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reviewerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  prLink: {
    type: String,
    required: true,
    trim: true
  },
  summary: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: ''
  },
  status: {
    type: String,
    enum: ['pending', 'changes_requested', 'approved'],
    default: 'pending',
    required: true
  },
  reviewNotes: {
    type: String,
    trim: true,
    maxlength: 1500,
    default: ''
  },
  submittedAt: {
    type: Date,
    default: Date.now,
    required: true
  },
  reviewedAt: {
    type: Date,
    default: null
  },
  turnaroundHours: {
    type: Number,
    default: null,
    min: 0
  }
}, { timestamps: true });

codeReviewSchema.index({ projectId: 1, status: 1 });
codeReviewSchema.index({ reviewerId: 1, status: 1 });
codeReviewSchema.index({ taskId: 1 });

module.exports = mongoose.model('CodeReview', codeReviewSchema);

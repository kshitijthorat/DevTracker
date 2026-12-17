const mongoose = require('mongoose');

const releaseSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  version: {
    type: String,
    required: true,
    trim: true,
    maxlength: 30
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 140
  },
  releaseNotes: {
    type: String,
    trim: true,
    maxlength: 3000,
    default: ''
  },
  targetDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['draft', 'ready_for_review', 'approved', 'released', 'blocked'],
    default: 'draft',
    required: true
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  releasedAt: {
    type: Date,
    default: null
  },
  readinessSnapshot: {
    openCriticalBugs: { type: Number, default: 0 },
    openHighBugs: { type: Number, default: 0 },
    incompleteTasks: { type: Number, default: 0 },
    pendingReviews: { type: Number, default: 0 },
    isReady: { type: Boolean, default: false }
  }
}, { timestamps: true });

releaseSchema.index({ projectId: 1, version: 1 }, { unique: true });
releaseSchema.index({ projectId: 1, status: 1 });

module.exports = mongoose.model('Release', releaseSchema);

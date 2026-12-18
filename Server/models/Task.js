const mongoose = require('mongoose');

const acceptanceCriterionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 300
  },
  completed: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date,
    default: null
  },
  completedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
});

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true,
    minlength: 3,
    maxlength: 160
  },
  description: {
    type: String,
    trim: true,
    maxlength: 3000,
    default: ''
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
    required: true
  },
  status: {
    type: String,
    enum: ['todo', 'in_progress', 'in_review', 'done'],
    default: 'todo',
    required: true
  },
  estimatedHours: {
    type: Number,
    default: 4,
    min: 0.5,
    max: 200
  },
  dueDate: {
    type: Date,
    required: true
  },
  completedAt: {
    type: Date,
    default: null
  },
  startedAt: {
    type: Date,
    default: null
  },
  acceptanceCriteria: {
    type: [acceptanceCriterionSchema],
    default: [],
    validate: {
      validator: (criteria) => criteria.length <= 20,
      message: 'A task can have at most 20 acceptance criteria'
    }
  },
  ticketNumber: { type: Number },
  ticketKey: {
    type: String,
    uppercase: true,
    trim: true,
    unique: true,
    sparse: true
  },
  isBlocked: { type: Boolean, default: false },
  blockedReason: { type: String, trim: true, maxlength: 500, default: '' },
  blockedAt: { type: Date, default: null },
  blockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  statusChangedAt: { type: Date, default: Date.now }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

taskSchema.virtual('isOverdue').get(function () {
  return Boolean(
    this.status !== 'done' &&
    this.dueDate &&
    new Date(this.dueDate) < new Date()
  );
});

taskSchema.index({ projectId: 1, status: 1 });
taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ projectId: 1, dueDate: 1, status: 1 });

module.exports = mongoose.model('Task', taskSchema);

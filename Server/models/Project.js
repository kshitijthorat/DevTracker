const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Project name is required'],
    trim: true,
    minlength: 3,
    maxlength: 120
  },
  key: {
    type: String,
    required: [true, 'Project key is required'],
    unique: true,
    uppercase: true,
    trim: true,
    match: [/^[A-Z0-9]{2,8}$/, 'Project key must be 2-8 uppercase alphanumeric characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: 2000
  },
  managerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  clientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  teamMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  startDate: {
    type: Date,
    required: true
  },
  deadline: {
    type: Date,
    required: true,
    validate: {
      validator: function (value) {
        return !this.startDate || value >= this.startDate;
      },
      message: 'Deadline must be on or after start date'
    }
  },
  status: {
    type: String,
    enum: ['planning', 'active', 'on_hold', 'completed', 'cancelled'],
    default: 'planning',
    required: true
  },
  ticketCounter: { type: Number, default: 0, min: 0 }
}, { timestamps: true });

projectSchema.index({ managerId: 1, status: 1 });
projectSchema.index({ clientId: 1 });
projectSchema.index({ teamMembers: 1 });

module.exports = mongoose.model('Project', projectSchema);

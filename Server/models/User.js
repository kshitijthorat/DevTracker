const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const onboardingSchema = new mongoose.Schema({
  toursCompleted: { type: [String], default: [] },
  toursDismissed: { type: [String], default: [] },
  checklistDismissed: { type: Boolean, default: false },
  helpHintsEnabled: { type: Boolean, default: true }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: 2,
    maxlength: 80
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  passwordHash: {
    type: String,
    required: [true, 'Password is required'],
    select: false
  },
  role: {
    type: String,
    enum: ['admin', 'manager', 'developer', 'client'],
    default: 'developer',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true,
    required: true
  },
  profile: {
    designation: { type: String, trim: true, maxlength: 60, default: '' },
    department: { type: String, trim: true, maxlength: 60, default: '' },
    avatarInitials: { type: String, trim: true, maxlength: 3, default: '' }
  },
  onboarding: {
    type: onboardingSchema,
    default: () => ({})
  }
}, { timestamps: true });

userSchema.index({ role: 1, isActive: 1 });

userSchema.pre('save', async function () {
  if (!this.profile) {
    this.profile = {};
  }

  if (!this.profile.avatarInitials && this.name) {
    const nameParts = this.name.trim().split(/\s+/).filter(Boolean);
    const initials = nameParts.length > 1
      ? nameParts.slice(0, 3).map((part) => part[0]).join('')
      : (nameParts[0] || '').slice(0, 3);
    this.profile.avatarInitials = initials.toUpperCase();
  }

  if (this.isModified('passwordHash')) {
    this.passwordHash = await bcrypt.hash(this.passwordHash, 10);
  }
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);

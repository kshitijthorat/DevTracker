const User = require('../models/User');
const roles = ['admin', 'manager', 'developer', 'client'];

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function sanitizeUser(user) {
  const sanitizedUser = user.toObject();
  delete sanitizedUser.passwordHash;
  return sanitizedUser;
}

function parseBoolean(value) {
  if (value === true || value === 'true') {
    return true;
  }
  if (value === false || value === 'false') {
    return false;
  }
  return null;
}

async function getAllUsers({ role, isActive, search } = {}) {
  const filter = {};

  if (role !== undefined && role !== null && role !== '') {
    if (typeof role !== 'string' || !roles.includes(role)) {
      throw httpError(400, 'role is invalid');
    }
    filter.role = role;
  }

  if (isActive !== undefined && isActive !== null && isActive !== '') {
    const parsedIsActive = parseBoolean(isActive);
    if (parsedIsActive === null) {
      throw httpError(400, 'isActive must be a boolean');
    }
    filter.isActive = parsedIsActive;
  }

  if (typeof search === 'string' && search.trim()) {
    const escapedSearch = search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: new RegExp(escapedSearch, 'i') },
      { email: new RegExp(escapedSearch, 'i') }
    ];
  }

  const users = await User.find(filter)
    .select('-passwordHash')
    .sort({ createdAt: -1 });
  return users.map(sanitizeUser);
}

async function getUserById(id) {
  const user = await User.findById(id).select('-passwordHash');
  if (!user) {
    throw httpError(404, 'User not found');
  }
  return sanitizeUser(user);
}

async function createUser({ name, email, password, role, profile }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw httpError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash: password,
    role,
    profile
  });
  return sanitizeUser(user);
}

async function updateUser(id, updates) {
  const user = await User.findById(id);
  if (!user) {
    throw httpError(404, 'User not found');
  }

  if (Object.prototype.hasOwnProperty.call(updates, 'name')) {
    user.name = updates.name;
  }
  if (Object.prototype.hasOwnProperty.call(updates, 'role')) {
    user.role = updates.role;
  }
  if (Object.prototype.hasOwnProperty.call(updates, 'profile')) {
    user.profile = updates.profile;
  }

  await user.save();
  return sanitizeUser(user);
}

async function updateUserStatus(id, isActive, currentAdminId) {
  const parsedIsActive = parseBoolean(isActive);
  if (parsedIsActive === null) {
    throw httpError(400, 'isActive must be a boolean');
  }

  const user = await User.findById(id);
  if (!user) {
    throw httpError(404, 'User not found');
  }

  if (!parsedIsActive && String(user._id) === String(currentAdminId)) {
    throw httpError(400, 'You cannot deactivate your own account');
  }

  user.isActive = parsedIsActive;
  await user.save();
  return sanitizeUser(user);
}

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus
};

const User = require('../models/User');

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function registerUser({ name, email, password, profile, role }) {
  const registrationRoles = ['manager', 'developer', 'client'];
  const accountRole = role || 'developer';
  if (!registrationRoles.includes(accountRole)) {
    throw httpError(400, 'Selected registration role is invalid');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    throw httpError(409, 'An account with this email already exists');
  }

  return User.create({
    name,
    email: normalizedEmail,
    passwordHash: password,
    profile,
    role: accountRole
  });
}

async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw httpError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw httpError(403, 'Account is inactive');
  }

  return user;
}

module.exports = { registerUser, loginUser };

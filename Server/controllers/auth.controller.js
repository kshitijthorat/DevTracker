const { registerUser, loginUser } = require('../services/auth.service');
const { sendTokenResponse } = require('../utils/jwt');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const register = forwardAsyncErrors(async (req, res) => {
  const user = await registerUser(req.body);
  return sendTokenResponse(user, 201, res);
});

const login = forwardAsyncErrors(async (req, res) => {
  const user = await loginUser(req.body);
  return sendTokenResponse(user, 200, res);
});

function logout(req, res) {
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/'
  });
  return res.status(200).json({ success: true, message: 'Logged out successfully' });
}

function getMe(req, res) {
  return res.status(200).json({ success: true, user: req.user });
}

module.exports = { register, login, logout, getMe };

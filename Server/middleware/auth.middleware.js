const jwt = require('jsonwebtoken');
const User = require('../models/User');

function unauthorized(res) {
  return res.status(401).json({
    success: false,
    message: 'Not authorized'
  });
}

async function protect(req, res, next) {
  const authorization = req.get('authorization');
  const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const token = req.cookies?.token || bearerToken;

  if (!token) {
    return unauthorized(res);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return unauthorized(res);
  }

  if (!decoded || typeof decoded !== 'object' || !decoded.id) {
    return unauthorized(res);
  }

  try {
    const user = await User.findById(decoded.id);
    if (!user) {
      return unauthorized(res);
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive'
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { protect };

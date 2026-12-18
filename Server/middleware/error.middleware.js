const mongoose = require('mongoose');

exports.notFound = (req, res, next) => {
  const error = new Error('Not Found');
  res.status(404);
  res.json({
    success: false,
    message: error.message
  });
};

exports.errorHandler = (err, req, res, next) => {
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID',
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'Duplicate field value',
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }

  const statusCode = err.statusCode || 500;
  const payload = {
    success: false,
    message: err.message || 'Server Error',
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  };
  if (Array.isArray(err.blockers)) {
    payload.blockers = err.blockers;
  }
  res.status(statusCode).json(payload);
};
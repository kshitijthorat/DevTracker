const passwordFields = new Set(['password', 'passwordhash']);

function sanitizeString(value) {
  return value
    .replace(/\0/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
    .replace(
      /(^|\s)on[a-z][\w:-]*\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
      '$1'
    );
}

function sanitizeValue(value) {
  if (typeof value === 'string') {
    return sanitizeString(value);
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (!value || typeof value !== 'object') {
    return value;
  }

  const sanitized = {};
  for (const [key, nestedValue] of Object.entries(value)) {
    const safeValue = passwordFields.has(key.toLowerCase())
      ? nestedValue
      : sanitizeValue(nestedValue);
    Object.defineProperty(sanitized, key, {
      value: safeValue,
      enumerable: true,
      writable: true,
      configurable: true
    });
  }
  return sanitized;
}

function sanitizeBody(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  return next();
}

module.exports = { sanitizeBody };

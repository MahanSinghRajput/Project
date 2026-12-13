const jwt = require('jsonwebtoken');

exports.auth = (req, res, next) => {
  // Expected header -> Authorization: Bearer <token>
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, message: 'Token missing', data: null });
  }
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (err) {
    // An expired token must give the message 'Token expired'; any other failure 'Invalid token'.
    const message = err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
    return res.status(401).json({ success: false, message, data: null });
  }
};

exports.requireRole = (...roles) => (req, res, next) => {
  // Allow only the listed roles -> else 403
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Access denied', data: null });
  }
  next();
};

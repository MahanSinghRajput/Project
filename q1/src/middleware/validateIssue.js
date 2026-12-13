const mongoose = require('mongoose');

// Checks the body of POST /api/issues before it reaches the controller
function validateIssue(req, res, next) {
  const body = req.body || {};
  const required = ['book', 'memberId', 'memberName', 'dueDate'];
  const missing = required.filter((field) => !body[field]);

  if (missing.length > 0) {
    return res.status(400).json({
      success: false,
      message: `Missing fields: ${missing.join(', ')}`,
      data: { missing },
    });
  }

  if (!mongoose.isValidObjectId(body.book)) {
    return res.status(400).json({ success: false, message: 'Invalid book id', data: null });
  }

  next();
}

module.exports = validateIssue;

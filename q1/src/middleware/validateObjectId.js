// A MongoDB id is exactly 24 characters (0-9, a-f)
function validateObjectId(req, res, next) {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid id', data: null });
  }
  next();
}

module.exports = validateObjectId;

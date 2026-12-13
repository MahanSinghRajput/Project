// Central place for errors. Express knows it is an error handler because it has 4 arguments.
function errorHandler(err, req, res, next) {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: err.message, data: null });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON in request body', data: null });
  }
  console.error(err);
  res.status(500).json({ success: false, message: 'Something went wrong', data: null });
}

module.exports = errorHandler;

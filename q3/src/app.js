const express = require('express');
const authRoutes = require('./routes/authRoutes');
const articleRoutes = require('./routes/articleRoutes');

const app = express();
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/articles', articleRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found', data: null });
});

// Central error handler
app.use((err, req, res, next) => {
  let status = err.status || 500;
  let message = status === 500 ? 'Something went wrong' : err.message;
  if (err.name === 'ValidationError') [status, message] = [400, err.message];
  if (err.name === 'CastError') [status, message] = [400, 'Invalid id'];
  if (err.code === 11000) [status, message] = [409, 'Email already registered'];
  if (status === 500) console.error(err);
  res.status(status).json({ success: false, message, data: null });
});

module.exports = app;

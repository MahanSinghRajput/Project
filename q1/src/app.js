const express = require('express');
const logger = require('./middleware/logger');
const errorHandler = require('./middleware/errorHandler');
const bookRoutes = require('./routes/bookRoutes');
const issueRoutes = require('./routes/issueRoutes');

const app = express();

app.use(logger); // print every request
app.use(express.json()); // read JSON body into req.body

app.use('/api', bookRoutes);
app.use('/api', issueRoutes);

// Any other URL -> 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found', data: null });
});

// Must be last: handles all errors
app.use(errorHandler);

module.exports = app;

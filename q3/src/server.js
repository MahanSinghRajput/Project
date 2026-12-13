require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

connectDB()
  .then(() => app.listen(8000, () => console.log('Server running on http://localhost:8000')))
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });

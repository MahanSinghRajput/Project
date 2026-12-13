require('dotenv').config(); // load .env first
const app = require('./app');
const connectDB = require('./config/db');

const PORT = 8000;

// Connect to the database first, then start the server
connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });

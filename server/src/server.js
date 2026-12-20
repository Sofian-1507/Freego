// Load .env into process.env before anything reads it
require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5001;

const startServer = async () => {
  // Fail at startup rather than on the first login
  if (!process.env.JWT_SECRET || !process.env.JWT_EXPIRES_IN) {
    console.error('JWT_SECRET and JWT_EXPIRES_IN must be set in .env');
    process.exit(1);
  }
  await connectDB(); // connect first, so no request arrives without a database
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();

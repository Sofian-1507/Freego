const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const authRoutes = require('./routes/authRoutes');
const decisionRoutes = require('./routes/decisionRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Middleware: runs on every request, in this order
app.use(cors()); // lets the React app (a different port) call this API
// logs method, URL, status and time (not during tests, where it would bury the results)
app.use(morgan('dev', { skip: () => process.env.NODE_ENV === 'test' }));
app.use(express.json()); // turns a JSON request body into req.body

// Used to check that the server is running
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'OK' });
});

app.use('/api/auth', authRoutes);
app.use('/api/decisions', decisionRoutes);

// These two must come after the routes: unknown URLs first, then all errors
app.use(notFound);
app.use(errorHandler);

// Export without listening, so tests can use the app without opening a port
module.exports = app;

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const app = express();

// Middleware: runs on every request, in this order
app.use(cors()); // lets the React app (a different port) call this API
app.use(express.json()); // turns a JSON request body into req.body
app.use(morgan('dev')); // logs method, URL, status and time

// Used to check that the server is running
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'OK' });
});

// Export without listening, so tests can use the app without opening a port
module.exports = app;

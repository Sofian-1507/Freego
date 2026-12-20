// Every error ends up here. Express knows it is an error handler because it has 4 arguments.
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message;
  let errors = err.errors || [];

  if (err.name === 'ValidationError') {
    // A Mongoose schema rule failed
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.code === 11000) {
    // MongoDB unique index, e.g. two requests registering the same email at the same moment
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    message = field === 'email' ? 'Email is already registered' : `Duplicate ${field}`;
  } else if (err.name === 'CastError') {
    // e.g. findById('abc'): the text is not a valid ObjectId
    statusCode = 400;
    message = `Invalid ${err.path}`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Not authorised, invalid or expired token';
  } else if (err.type === 'entity.parse.failed') {
    // express.json() could not read the body
    statusCode = 400;
    message = 'Request body is not valid JSON';
  }

  // Unexpected errors: log them, but don't show internal details to the client
  if (statusCode >= 500) {
    console.error(err);
    message = 'Something went wrong';
    errors = [];
  }

  res.status(statusCode).json({ success: false, message, errors });
};

module.exports = errorHandler;

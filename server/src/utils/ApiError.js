// An error that carries an HTTP status code. errorHandler turns it into a response.
class ApiError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors; // list of { field, message }, used for validation failures
  }
}

module.exports = ApiError;

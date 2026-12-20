const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

// Put this after a list of rules. It stops the request if any rule failed.
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  // path is the field name, msg is the text given to withMessage()
  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  throw new ApiError(400, 'Validation failed', errors);
};

module.exports = validate;

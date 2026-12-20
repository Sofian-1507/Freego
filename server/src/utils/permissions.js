const ApiError = require('./ApiError');

// authorize() only looks at the role. This also needs the decision, to know who wrote it.
const assertAuthorOrAdmin = (decision, user) => {
  const isAuthor = decision.author.equals(user._id);
  if (!isAuthor && user.role !== 'admin') {
    throw new ApiError(403, 'Only the author or an admin can do this');
  }
};

module.exports = { assertAuthorOrAdmin };

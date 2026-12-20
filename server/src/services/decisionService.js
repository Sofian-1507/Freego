const Decision = require('../models/Decision');
const ApiError = require('../utils/ApiError');

const findDecision = async (id) => {
  const decision = await Decision.findById(id);
  if (!decision) {
    throw new ApiError(404, 'Decision not found');
  }
  return decision;
};

const deleteDecision = async (decision) => {
  // Deleting part of a supersede chain would leave the other end pointing at nothing
  if (decision.supersedes || decision.supersededBy) {
    throw new ApiError(409, 'Cannot delete a decision that is part of a supersede chain');
  }

  // Remove it from every "related" list first
  await Decision.updateMany({ related: decision._id }, { $pull: { related: decision._id } });
  await decision.deleteOne();
};

module.exports = { findDecision, deleteDecision };

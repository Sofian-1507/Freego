const Decision = require('../models/Decision');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

const findDecision = async (id) => {
  const decision = await Decision.findById(id);
  if (!decision) {
    throw new ApiError(404, 'Decision not found');
  }
  return decision;
};

const deleteDecision = async (decision) => {
  // Once accepted, a decision is part of the record. It is retired by superseding it, not deleted.
  if (['accepted', 'superseded'].includes(decision.status)) {
    throw new ApiError(409, `An ${decision.status} decision cannot be deleted. Supersede it instead.`);
  }
  // Deleting part of a supersede chain would leave the other end pointing at nothing
  if (decision.supersedes || decision.supersededBy) {
    throw new ApiError(409, 'Cannot delete a decision that is part of a supersede chain');
  }

  // Remove it from every "related" list first
  await Decision.updateMany({ related: decision._id }, { $pull: { related: decision._id } });
  await decision.deleteOne();
};

// Nobody reviews their own work. An admin may not accept a decision they wrote while another
// admin exists. A team with a single admin could otherwise never accept anything.
const assertNotOwnApproval = async (decision, user) => {
  if (!decision.author.equals(user._id)) return;
  const otherAdmins = await User.countDocuments({ role: 'admin', _id: { $ne: user._id } });
  if (otherAdmins > 0) {
    throw new ApiError(403, 'You cannot accept your own decision. Ask another admin.');
  }
};

// Throws if linking "oldDecision is replaced by newDecision" would close a loop.
// Follow supersededBy from the new decision to the end of its chain. If we meet the old
// one, the new decision is already older than it (directly or through others).
const assertNoCycle = async (oldDecision, newDecision) => {
  const visited = new Set(); // stops the walk if bad data already contains a loop
  let current = newDecision;

  while (current && current.supersededBy) {
    const nextId = current.supersededBy;
    if (nextId.equals(oldDecision._id)) {
      throw new ApiError(400, 'This would create a circular supersede chain');
    }
    if (visited.has(String(nextId))) break;
    visited.add(String(nextId));
    current = await Decision.findById(nextId);
  }
};

const supersedeDecision = async (oldDecision, newDecisionId) => {
  if (oldDecision._id.equals(newDecisionId)) {
    throw new ApiError(400, 'A decision cannot supersede itself');
  }
  if (oldDecision.status === 'superseded') {
    throw new ApiError(400, 'This decision is already superseded');
  }
  if (oldDecision.status !== 'accepted') {
    throw new ApiError(400, 'Only an accepted decision can be superseded');
  }

  const newDecision = await findDecision(newDecisionId);
  // Checked before the status, so that a loop is reported as a loop
  await assertNoCycle(oldDecision, newDecision);

  if (newDecision.status !== 'accepted') {
    throw new ApiError(400, 'The replacement decision must be accepted');
  }
  // "supersedes" holds one id, so a second one would overwrite the first and break the chain
  if (newDecision.supersedes) {
    throw new ApiError(409, 'The replacement already supersedes another decision');
  }

  oldDecision.status = 'superseded';
  oldDecision.supersededBy = newDecision._id;
  newDecision.supersedes = oldDecision._id;
  // Two separate writes. A transaction would need a MongoDB replica set.
  await oldDecision.save();
  await newDecision.save();
};

const relateDecisions = async (decision, otherDecisionId) => {
  if (decision._id.equals(otherDecisionId)) {
    throw new ApiError(400, 'A decision cannot be related to itself');
  }
  const other = await findDecision(otherDecisionId);
  if (decision.related.some((id) => id.equals(other._id))) {
    throw new ApiError(409, 'These decisions are already related');
  }

  // $addToSet only adds an id that isn't there, so there are never duplicates
  await Decision.updateOne({ _id: decision._id }, { $addToSet: { related: other._id } });
  await Decision.updateOne({ _id: other._id }, { $addToSet: { related: decision._id } });
};

const unrelateDecisions = async (decision, otherDecisionId) => {
  if (!decision.related.some((id) => id.equals(otherDecisionId))) {
    throw new ApiError(404, 'These decisions are not related');
  }
  // Both sides, so the link is gone from both decisions
  await Decision.updateOne({ _id: decision._id }, { $pull: { related: otherDecisionId } });
  await Decision.updateOne({ _id: otherDecisionId }, { $pull: { related: decision._id } });
};

module.exports = { findDecision, assertNotOwnApproval, deleteDecision, supersedeDecision, relateDecisions, unrelateDecisions };

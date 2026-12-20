// The life cycle of a decision, kept in one place. No Express or database code here,
// so the rules can be read at a glance and tested on their own.
const ApiError = require('./ApiError');
const { assertAuthorOrAdmin } = require('./permissions');

const STATUSES = ['proposed', 'accepted', 'rejected', 'superseded'];

// For each status: the statuses it may move to. An empty list means it is final.
const TRANSITIONS = {
  proposed: ['accepted', 'rejected'],
  accepted: ['superseded'],
  rejected: [],
  superseded: [],
};

// Throws if this user may not move this decision to newStatus
const assertStatusChange = (decision, newStatus, user) => {
  // Who may do it: only an admin can accept, the other moves are for the author or an admin
  if (newStatus !== 'accepted') {
    assertAuthorOrAdmin(decision, user);
  } else if (user.role !== 'admin') {
    throw new ApiError(403, 'Only an admin can accept a decision');
  }

  // Is the move itself allowed
  const allowed = TRANSITIONS[decision.status];
  if (!allowed.includes(newStatus)) {
    const hint = allowed.length ? `Allowed: ${allowed.join(', ')}` : 'This status is final';
    throw new ApiError(400, `Cannot change status from ${decision.status} to ${newStatus}. ${hint}`);
  }
};

module.exports = { STATUSES, assertStatusChange };

// Mirrors the server's rules, only to decide which buttons to show.
// The server checks every request again, so this is convenience, not security.

// author is an object ({ _id, name }) when the server filled it in, otherwise an id
export const canModify = (decision, user) =>
  user.role === 'admin' || (decision.author?._id ?? decision.author) === user._id;

export const canAccept = (decision, user) =>
  decision.status === 'proposed' && user.role === 'admin';

export const canReject = (decision, user) =>
  decision.status === 'proposed' && canModify(decision, user);

// Used for both "Supersede" and "Mark superseded"
export const canSupersede = (decision, user) =>
  decision.status === 'accepted' && canModify(decision, user);

// The server refuses to delete an accepted or superseded decision, or one in a supersede chain
export const canDelete = (decision, user) =>
  canModify(decision, user) &&
  !['accepted', 'superseded'].includes(decision.status) &&
  !decision.supersedes &&
  !decision.supersededBy;

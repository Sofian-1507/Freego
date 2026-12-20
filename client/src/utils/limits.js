// How much a decision may hold. The same numbers as server/src/utils/limits.js, which is the
// one that counts: this copy only lets the form say so before anything is sent.
export const LIMITS = {
  TITLE_MIN: 3,
  TITLE_MAX: 120,
  CONTEXT_MAX: 5000,
  DECISION_MAX: 200,
  RATIONALE_MAX: 2000,
  OPTIONS_MIN: 2,
  OPTIONS_MAX: 10,
  OPTION_NAME_MAX: 100,
  POINTS_MAX: 20, // pros, and cons, per option
  POINT_MAX: 300, // one pro or one con
  TAGS_MAX: 10,
  TAG_MAX: 30,
  SEARCH_MAX: 100,
};

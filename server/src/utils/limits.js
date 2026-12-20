// How much text a decision may hold. The server enforces these, and the form in the client
// uses the same numbers so a mistake shows before anything is sent (client/src/utils/limits.js).
module.exports = {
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
};

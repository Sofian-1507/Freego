const { body, param, query } = require('express-validator');
const { STATUSES } = require('../utils/statusRules');
const L = require('../utils/limits');

const idRule = param('id').isMongoId().withMessage('Invalid decision id');

// Create and update share these rules. On update every field may be left out.
const decisionFields = (isUpdate) => {
  const field = (name) => (isUpdate ? body(name).optional() : body(name));
  // isString comes first, so numbers, arrays and objects are rejected
  const requiredText = (chain, message) =>
    chain.isString().withMessage(message).bail().trim().notEmpty().withMessage(message);

  return [
    requiredText(field('title'), 'Title is required')
      .isLength({ min: L.TITLE_MIN, max: L.TITLE_MAX })
      .withMessage(`Title must be ${L.TITLE_MIN} to ${L.TITLE_MAX} characters`),
    requiredText(field('context'), 'Context is required')
      .isLength({ max: L.CONTEXT_MAX })
      .withMessage(`Context must be at most ${L.CONTEXT_MAX} characters`),
    field('options')
      .isArray({ min: L.OPTIONS_MIN }).withMessage(`At least ${L.OPTIONS_MIN} options are required`).bail()
      .isArray({ max: L.OPTIONS_MAX }).withMessage(`At most ${L.OPTIONS_MAX} options are allowed`),
    // "*" means every item in the array
    requiredText(body('options.*.name'), 'Option name is required')
      .isLength({ max: L.OPTION_NAME_MAX })
      .withMessage(`Option name must be at most ${L.OPTION_NAME_MAX} characters`),
    ...['pros', 'cons'].flatMap((list) => [
      body(`options.*.${list}`)
        .optional()
        .isArray({ max: L.POINTS_MAX })
        .withMessage(`${list} must be a list of at most ${L.POINTS_MAX} items`),
      body(`options.*.${list}.*`)
        .isString().withMessage(`Each ${list.slice(0, 3)} must be text`).bail()
        .isLength({ max: L.POINT_MAX })
        .withMessage(`Each ${list.slice(0, 3)} must be at most ${L.POINT_MAX} characters`),
    ]),
    body('decision')
      .optional()
      .isString().withMessage('decision must be text').bail()
      .isLength({ max: L.DECISION_MAX }).withMessage(`decision must be at most ${L.DECISION_MAX} characters`),
    body('rationale')
      .optional()
      .isString().withMessage('rationale must be text').bail()
      .isLength({ max: L.RATIONALE_MAX }).withMessage(`rationale must be at most ${L.RATIONALE_MAX} characters`),
    body('tags')
      .optional()
      .isArray({ max: L.TAGS_MAX })
      .withMessage(`tags must be a list of at most ${L.TAGS_MAX}`),
    requiredText(body('tags.*'), 'Each tag must be non-empty text')
      .isLength({ max: L.TAG_MAX })
      .withMessage(`Each tag must be at most ${L.TAG_MAX} characters`),
  ];
};

// An empty value such as ?status= is treated as not sent
const optionalQuery = (name) =>
  query(name)
    .optional({ values: 'falsy' })
    .isString().withMessage(`${name} must be a single value`).bail();

const listRules = [
  optionalQuery('q').isLength({ max: 100 }).withMessage('q must be at most 100 characters'),
  optionalQuery('tag'),
  optionalQuery('status').isIn(STATUSES).withMessage(`status must be one of: ${STATUSES.join(', ')}`),
  optionalQuery('author').isMongoId().withMessage('author must be a user id'),
  optionalQuery('sort').isIn(['newest', 'oldest', 'title']).withMessage('sort must be newest, oldest or title'),
  optionalQuery('page').isInt({ min: 1, max: 100000 }).withMessage('page must be a number from 1'),
  optionalQuery('limit').isInt({ min: 1, max: 50 }).withMessage('limit must be from 1 to 50'),
];

// A required id sent in the request body
const bodyId = (name) =>
  body(name)
    .isString().withMessage(`${name} is required`).bail()
    .isMongoId().withMessage(`${name} must be a valid id`);

const statusRules = [
  idRule,
  body('status')
    .isString().withMessage('status is required').bail()
    .isIn(STATUSES).withMessage(`status must be one of: ${STATUSES.join(', ')}`),
];

const unrelateRules = [
  idRule,
  param('otherDecisionId').isMongoId().withMessage('otherDecisionId must be a valid id'),
];

module.exports = {
  unrelateRules,
  statusRules,
  supersedeRules: [idRule, bodyId('newDecisionId')],
  relateRules: [idRule, bodyId('otherDecisionId')],
  idRule,
  listRules,
  createRules: decisionFields(false),
  updateRules: [idRule, ...decisionFields(true)],
};

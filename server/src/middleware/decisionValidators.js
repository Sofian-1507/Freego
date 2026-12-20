const { body, param, query } = require('express-validator');
const { STATUSES } = require('../utils/statusRules');

const idRule = param('id').isMongoId().withMessage('Invalid decision id');

// Create and update share these rules. On update every field may be left out.
const decisionFields = (isUpdate) => {
  const field = (name) => (isUpdate ? body(name).optional() : body(name));
  // isString comes first, so numbers, arrays and objects are rejected
  const requiredText = (chain, message) =>
    chain.isString().withMessage(message).bail().trim().notEmpty().withMessage(message);

  return [
    requiredText(field('title'), 'Title is required')
      .isLength({ min: 3, max: 120 })
      .withMessage('Title must be 3 to 120 characters'),
    requiredText(field('context'), 'Context is required'),
    field('options').isArray({ min: 2 }).withMessage('At least 2 options are required'),
    // "*" means every item in the array
    requiredText(body('options.*.name'), 'Option name is required'),
    body('options.*.pros').optional().isArray().withMessage('pros must be a list'),
    body('options.*.pros.*').isString().withMessage('Each pro must be text'),
    body('options.*.cons').optional().isArray().withMessage('cons must be a list'),
    body('options.*.cons.*').isString().withMessage('Each con must be text'),
    body('decision').optional().isString().withMessage('decision must be text'),
    body('rationale').optional().isString().withMessage('rationale must be text'),
    body('tags').optional().isArray().withMessage('tags must be a list'),
    requiredText(body('tags.*'), 'Each tag must be non-empty text'),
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

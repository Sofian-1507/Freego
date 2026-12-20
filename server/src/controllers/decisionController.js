const Decision = require('../models/Decision');
const ApiError = require('../utils/ApiError');
const { assertAuthorOrAdmin } = require('../utils/permissions');
const { assertStatusChange } = require('../utils/statusRules');
const {
  findDecision,
  deleteDecision,
  supersedeDecision,
  relateDecisions,
} = require('../services/decisionService');

const MAIN_FIELDS = ['title', 'context', 'options', 'decision', 'rationale']; // frozen once superseded
const EDITABLE_FIELDS = [...MAIN_FIELDS, 'tags'];

const SORTS = {
  newest: { createdAt: -1, _id: -1 }, // _id breaks ties, so pages never overlap
  oldest: { createdAt: 1, _id: 1 },
  title: { title: 1, _id: 1 },
};

// Copies only the fields a client may set, so status, author and links can't be forced
const pickEditable = (data = {}) =>
  Object.fromEntries(EDITABLE_FIELDS.filter((f) => data[f] !== undefined).map((f) => [f, data[f]]));

const createDecision = async (req, res) => {
  const decision = await Decision.create({ ...pickEditable(req.body), author: req.user._id });
  res.status(201).json({ success: true, data: decision });
};

const getDecision = async (req, res) => {
  const decision = await findDecision(req.params.id);
  await decision.populate('author', 'name'); // swaps the author id for { _id, name }
  res.json({ success: true, data: decision });
};

const updateDecision = async (req, res) => {
  const decision = await findDecision(req.params.id);
  assertAuthorOrAdmin(decision, req.user);

  const updates = pickEditable(req.body);
  const locked = MAIN_FIELDS.filter((f) => f in updates);
  if (decision.status === 'superseded' && locked.length > 0) {
    throw new ApiError(400, `A superseded decision cannot change: ${locked.join(', ')}`);
  }

  decision.set(updates);
  await decision.save(); // save() runs the schema validators
  res.json({ success: true, data: decision });
};

const removeDecision = async (req, res) => {
  const decision = await findDecision(req.params.id);
  assertAuthorOrAdmin(decision, req.user);
  await deleteDecision(decision);
  res.json({ success: true, message: 'Decision deleted' });
};

const listDecisions = async (req, res) => {
  const { q, status, tag, author, sort = 'newest' } = req.query;
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;

  const filter = {};
  if (q) filter.$text = { $search: q }; // matches whole words, using the text index
  if (status) filter.status = status;
  if (tag) filter.tags = tag.trim().toLowerCase();
  if (author) filter.author = author;

  const find = Decision.find(filter)
    .sort(SORTS[sort] || SORTS.newest)
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('author', 'name');
  // Without this, "Zebra" would sort before "apple"
  if (sort === 'title') find.collation({ locale: 'en' });

  // Run both queries at the same time: one page of results, and the count of all matches
  const [data, total] = await Promise.all([find, Decision.countDocuments(filter)]);

  res.json({ success: true, data, page, limit, total, totalPages: Math.ceil(total / limit) });
};

const changeStatus = async (req, res) => {
  const decision = await findDecision(req.params.id);
  assertStatusChange(decision, req.body.status, req.user);

  decision.status = req.body.status;
  await decision.save();
  res.json({ success: true, data: decision });
};

const supersede = async (req, res) => {
  const decision = await findDecision(req.params.id);
  assertAuthorOrAdmin(decision, req.user);
  await supersedeDecision(decision, req.body.newDecisionId);
  res.json({ success: true, data: decision });
};

const relate = async (req, res) => {
  const decision = await findDecision(req.params.id);
  assertAuthorOrAdmin(decision, req.user);
  await relateDecisions(decision, req.body.otherDecisionId);
  res.json({ success: true, data: await findDecision(req.params.id) }); // re-read the new links
};

module.exports = {
  changeStatus,
  supersede,
  relate,
  createDecision,
  getDecision,
  updateDecision,
  removeDecision,
  listDecisions,
};

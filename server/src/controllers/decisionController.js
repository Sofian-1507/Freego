const Counter = require('../models/Counter');
const Decision = require('../models/Decision');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { assertAuthorOrAdmin } = require('../utils/permissions');
const { STATUSES, assertStatusChange } = require('../utils/statusRules');
const {
  findDecision,
  assertNotOwnApproval,
  deleteDecision,
  supersedeDecision,
  relateDecisions,
  unrelateDecisions,
} = require('../services/decisionService');

const MAIN_FIELDS = ['title', 'context', 'options', 'decision', 'rationale']; // frozen once accepted or superseded
const FROZEN_STATUSES = ['accepted', 'superseded']; // only the tags can change after these
const EDITABLE_FIELDS = [...MAIN_FIELDS, 'tags'];

// Turns what a user typed into plain text for a regular expression
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORTS = {
  newest: { createdAt: -1, _id: -1 }, // _id breaks ties, so pages never overlap
  oldest: { createdAt: 1, _id: 1 },
  title: { title: 1, _id: 1 },
};

// Copies only the fields a client may set, so status, author and links can't be forced
const pickEditable = (data = {}) =>
  Object.fromEntries(EDITABLE_FIELDS.filter((f) => data[f] !== undefined).map((f) => [f, data[f]]));

const createDecision = async (req, res) => {
  const adrNumber = await Counter.next('decision');
  const decision = await Decision.create({ ...pickEditable(req.body), author: req.user._id, adrNumber });
  res.status(201).json({ success: true, data: decision });
};

const getDecision = async (req, res) => {
  const decision = await findDecision(req.params.id);
  await decision.populate([
    { path: 'author', select: 'name' }, // swaps the author id for { _id, name }
    { path: 'reviewer', select: 'name' },
    // Linked decisions come with what a link needs to show, so the client needs no extra requests
    { path: 'supersedes', select: 'title status adrNumber' },
    { path: 'supersededBy', select: 'title status adrNumber' },
    { path: 'related', select: 'title status adrNumber' },
  ]);
  res.json({ success: true, data: decision });
};

const updateDecision = async (req, res) => {
  const decision = await findDecision(req.params.id);
  assertAuthorOrAdmin(decision, req.user);

  const updates = pickEditable(req.body);
  const locked = MAIN_FIELDS.filter((f) => f in updates);
  // An accepted decision is what the team agreed to. To change it, supersede it with a new one.
  if (FROZEN_STATUSES.includes(decision.status) && locked.length > 0) {
    throw new ApiError(400, `An ${decision.status} decision cannot change: ${locked.join(', ')}`);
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
  if (q?.trim()) {
    // Part of a word is enough: "mongo" finds "MongoDB". Matches the title, context, tags,
    // an ADR number ("ADR-7", "007" or "7") or the author's name.
    const text = q.trim();
    const pattern = new RegExp(escapeRegex(text), 'i');
    const or = [{ title: pattern }, { context: pattern }, { tags: pattern }];
    const adr = text.match(/^(?:adr-?)?(\d{1,9})$/i);
    if (adr) or.push({ adrNumber: Number(adr[1]) });
    const authors = await User.find({ name: pattern }).distinct('_id');
    if (authors.length > 0) or.push({ author: { $in: authors } });
    filter.$or = or;
  }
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
  if (req.body.status === 'accepted') await assertNotOwnApproval(decision, req.user);

  decision.status = req.body.status;
  // Accepting or rejecting is a review. Superseding is not, so it keeps the earlier reviewer.
  if (['accepted', 'rejected'].includes(decision.status)) {
    decision.reviewer = req.user._id;
    decision.reviewedAt = new Date();
  }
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

// Counts for the page footer, and the number the next decision will get
const stats = async (req, res) => {
  const [groups, counter] = await Promise.all([
    Decision.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Counter.findById('decision'),
  ]);
  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const { _id, count } of groups) byStatus[_id] = count;
  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
  res.json({ success: true, data: { total, byStatus, nextAdrNumber: (counter?.seq ?? 0) + 1 } });
};

const unrelate = async (req, res) => {
  const decision = await findDecision(req.params.id);
  assertAuthorOrAdmin(decision, req.user);
  await unrelateDecisions(decision, req.params.otherDecisionId);
  res.json({ success: true, data: await findDecision(req.params.id) });
};

module.exports = {
  stats,
  unrelate,
  changeStatus,
  supersede,
  relate,
  createDecision,
  getDecision,
  updateDecision,
  removeDecision,
  listDecisions,
};

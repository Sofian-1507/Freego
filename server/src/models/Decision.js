const mongoose = require('mongoose');
const { STATUSES } = require('../utils/statusRules');
const L = require('../utils/limits');

const { ObjectId } = mongoose.Schema.Types;

const optionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Option name is required'],
      trim: true,
      maxlength: [L.OPTION_NAME_MAX, `Option name must be at most ${L.OPTION_NAME_MAX} characters`],
    },
    pros: [{ type: String, trim: true }],
    cons: [{ type: String, trim: true }],
  },
  { _id: false } // options are never looked up on their own
);

const decisionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title must be at most 120 characters'],
    },
    context: {
      type: String,
      required: [true, 'Context is required'],
      trim: true,
      maxlength: [L.CONTEXT_MAX, `Context must be at most ${L.CONTEXT_MAX} characters`],
    },
    options: {
      type: [optionSchema],
      validate: [(options) => options.length >= 2, 'At least 2 options are required'],
    },
    decision: { type: String, trim: true, default: '', maxlength: [L.DECISION_MAX, `Decision must be at most ${L.DECISION_MAX} characters`] },
    rationale: { type: String, trim: true, default: '', maxlength: [L.RATIONALE_MAX, `Rationale must be at most ${L.RATIONALE_MAX} characters`] },
    status: { type: String, enum: STATUSES, default: 'proposed' },
    tags: [{ type: String, trim: true, lowercase: true }],
    // The number in "ADR-042". Set once when the decision is created, never changed.
    adrNumber: { type: Number, unique: true, sparse: true },
    author: { type: ObjectId, ref: 'User', required: true },
    // Who accepted or rejected it, and when
    reviewer: { type: ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    supersedes: { type: ObjectId, ref: 'Decision', default: null }, // the one this replaces
    supersededBy: { type: ObjectId, ref: 'Decision', default: null }, // the one replacing this
    related: [{ type: ObjectId, ref: 'Decision' }],
  },
  { timestamps: true }
);

decisionSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Decision', decisionSchema);

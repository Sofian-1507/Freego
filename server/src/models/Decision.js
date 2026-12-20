const mongoose = require('mongoose');
const { STATUSES } = require('../utils/statusRules');

const { ObjectId } = mongoose.Schema.Types;

const optionSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Option name is required'], trim: true },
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
    context: { type: String, required: [true, 'Context is required'], trim: true },
    options: {
      type: [optionSchema],
      validate: [(options) => options.length >= 2, 'At least 2 options are required'],
    },
    decision: { type: String, trim: true, default: '' },
    rationale: { type: String, trim: true, default: '' },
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

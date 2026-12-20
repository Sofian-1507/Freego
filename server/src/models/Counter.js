const mongoose = require('mongoose');

// One document per named sequence. The ADR numbers come from the "decision" one.
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

// Atomic, so two requests at the same moment never get the same number.
// Numbers are never reused: deleting a decision leaves a gap instead of renumbering.
counterSchema.statics.next = async function (name) {
  const counter = await this.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return counter.seq;
};

module.exports = mongoose.model('Counter', counterSchema);

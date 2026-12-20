// One-time script: gives ADR numbers to decisions created before numbering existed.
// Oldest first, so the numbers match the order people already see. Safe to run twice:
// decisions that have a number are skipped. It only ADDS adrNumber, it never deletes.
//
//   MONGO_URI=... node scripts/backfill-adr.js          (reads server/.env if MONGO_URI is not set)
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Counter = require('../src/models/Counter');
const Decision = require('../src/models/Decision');

(async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set');
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`Database: ${mongoose.connection.name}`);

  const [highest] = await Decision.find({ adrNumber: { $ne: null } }).sort({ adrNumber: -1 }).limit(1);
  const counter = await Counter.findById('decision');
  let next = Math.max(highest?.adrNumber ?? 0, counter?.seq ?? 0);

  const todo = await Decision.find({ adrNumber: null }).sort({ createdAt: 1, _id: 1 });
  for (const decision of todo) {
    next += 1;
    await Decision.updateOne({ _id: decision._id }, { adrNumber: next });
    console.log(`ADR-${String(next).padStart(3, '0')}  ${decision.title}`);
  }
  await Counter.updateOne({ _id: 'decision' }, { $max: { seq: next } }, { upsert: true });
  console.log(`Numbered ${todo.length} decision(s). Next number: ${next + 1}`);
  await mongoose.disconnect();
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

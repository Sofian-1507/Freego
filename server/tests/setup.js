// Jest runs this before every test file
require('dotenv').config({ quiet: true });

// Tests don't need your real secret
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';
// Most tests register users, and they make many requests, so sign-up is open and the limits
// are high. The tests for those two features change these values themselves.
process.env.ALLOW_SIGNUP = 'true';
process.env.AUTH_RATE_LIMIT_MAX = '100000';
process.env.API_RATE_LIMIT_MAX = '100000';

const mongoose = require('mongoose');
const User = require('../src/models/User');
const Decision = require('../src/models/Decision');
const Counter = require('../src/models/Counter');
const { outbox } = require('../src/utils/mailer');

// The tests delete data, so they only ever touch a database whose name ends in "_test"
const isTestDatabase = () =>
  mongoose.connection.readyState === 1 && mongoose.connection.name.endsWith('_test');

const emptyDatabase = () => Promise.all([User.deleteMany({}), Decision.deleteMany({}), Counter.deleteMany({})]);

beforeAll(async () => {
  if (!process.env.MONGO_URI_TEST) {
    throw new Error('Set MONGO_URI_TEST in server/.env (see .env.example)');
  }
  await mongoose.connect(process.env.MONGO_URI_TEST, {
    serverSelectionTimeoutMS: 5000,
    // The MongoDB driver loads "os" with import(), which fails inside Jest. Hand it over instead.
    runtimeAdapters: { os: require('os') },
  });

  if (!isTestDatabase()) {
    await mongoose.disconnect();
    throw new Error('MONGO_URI_TEST must point to a database whose name ends in "_test"');
  }

  await emptyDatabase(); // in case an earlier run was interrupted
  // Wait for the unique email index and the text index, which some tests rely on
  await Promise.all([User.init(), Decision.init()]);
});

// Each test starts with an empty database, so tests can't affect each other
afterEach(async () => {
  outbox.length = 0; // emails "sent" by the test that just ran
  if (isTestDatabase()) await emptyDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
});

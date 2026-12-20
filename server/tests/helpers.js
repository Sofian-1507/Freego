// Small shortcuts shared by the test files
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Decision = require('../src/models/Decision');

// Registers a user through the API. There is no API to make an admin, so set it directly.
const createUser = async (name, role = 'member') => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email: `${name}@example.com`, password: 'secret123' })
    .expect(201);
  if (role === 'admin') await User.updateOne({ _id: res.body.user._id }, { role });
  return { id: res.body.user._id, token: res.body.token };
};

// Use as .set(auth(user))
const auth = (user) => ({ Authorization: `Bearer ${user.token}` });

const decisionBody = (overrides = {}) => ({
  title: 'Use MongoDB',
  context: 'We need a database',
  options: [{ name: 'MongoDB', pros: ['flexible'], cons: ['weak joins'] }, { name: 'Postgres' }],
  tags: ['database'],
  ...overrides,
});

const createDecision = async (user, overrides) => {
  const res = await request(app)
    .post('/api/decisions')
    .set(auth(user))
    .send(decisionBody(overrides))
    .expect(201);
  return res.body.data;
};

// Puts a decision into a starting status without going through the rules being tested
const forceStatus = (decision, status) => Decision.updateOne({ _id: decision._id }, { status });

module.exports = { request, app, createUser, auth, decisionBody, createDecision, forceStatus };

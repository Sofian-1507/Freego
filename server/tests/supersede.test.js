const Decision = require('../src/models/Decision');
const { request, app, createUser, auth, createDecision, forceStatus } = require('./helpers');

let author;
let a;
let b;
let c;

// Three accepted decisions by the same author
beforeEach(async () => {
  author = await createUser('author');
  [a, b, c] = [await createDecision(author), await createDecision(author), await createDecision(author)];
  await Promise.all([a, b, c].map((d) => forceStatus(d, 'accepted')));
});

// "old is replaced by newId"
const supersede = (old, newId, user = author) =>
  request(app).post(`/api/decisions/${old._id}/supersede`).set(auth(user)).send({ newDecisionId: newId });

const expectError = (res, status, message) => {
  expect(res.status).toBe(status);
  expect(res.body.message).toBe(message);
};

const CIRCULAR = 'This would create a circular supersede chain';

describe('POST /api/decisions/:id/supersede', () => {
  test('marks the old decision superseded and links both', async () => {
    await supersede(a, b._id).expect(200);

    const oldOne = await Decision.findById(a._id);
    const newOne = await Decision.findById(b._id);
    expect(oldOne.status).toBe('superseded');
    expect(String(oldOne.supersededBy)).toBe(b._id);
    expect(String(newOne.supersedes)).toBe(a._id);
  });

  test('returns 400 when a decision supersedes itself', async () => {
    expectError(await supersede(a, a._id), 400, 'A decision cannot supersede itself');
  });

  test('returns 400 for a direct circle (A by B, then B by A)', async () => {
    await supersede(a, b._id).expect(200);

    expectError(await supersede(b, a._id), 400, CIRCULAR);
  });

  test('returns 400 for a longer circle (A by B by C, then C by A)', async () => {
    await supersede(a, b._id).expect(200);
    await supersede(b, c._id).expect(200);

    expectError(await supersede(c, a._id), 400, CIRCULAR);
  });

  test('returns 400 when the decision is already superseded', async () => {
    await supersede(a, b._id).expect(200);

    expectError(await supersede(a, c._id), 400, 'This decision is already superseded');
  });

  test.each(['proposed', 'rejected'])('returns 400 when the old decision is %s', async (status) => {
    await forceStatus(a, status);

    expectError(await supersede(a, b._id), 400, 'Only an accepted decision can be superseded');
  });

  test.each(['proposed', 'rejected'])('returns 400 when the replacement is %s', async (status) => {
    await forceStatus(b, status);

    expectError(await supersede(a, b._id), 400, 'The replacement decision must be accepted');
  });

  test('returns 409 when the replacement already supersedes another decision', async () => {
    await supersede(a, c._id).expect(200);

    expectError(await supersede(b, c._id), 409, 'The replacement already supersedes another decision');
  });

  test.each([
    ['newDecisionId is missing', undefined, 400],
    ['newDecisionId is not an id', 'abc', 400],
    ['newDecisionId does not exist', '000000000000000000000000', 404],
  ])('when %s it is rejected', async (_, newId, status) => {
    await supersede(a, newId).expect(status);
  });

  test('returns 403 for a member who is not the author', async () => {
    const other = await createUser('other');

    await supersede(a, b._id, other).expect(403);
  });
});

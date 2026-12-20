const Decision = require('../src/models/Decision');
const { request, app, createUser, auth, decisionBody, createDecision, forceStatus } = require('./helpers');

let author;
let other;
let admin;

beforeEach(async () => {
  author = await createUser('author');
  other = await createUser('other');
  admin = await createUser('admin', 'admin');
});

const create = (body) => request(app).post('/api/decisions').set(auth(author)).send(body);
const getOne = (id) => request(app).get(`/api/decisions/${id}`).set(auth(author));
const update = (id, user, body) => request(app).put(`/api/decisions/${id}`).set(auth(user)).send(body);
const remove = (id, user) => request(app).delete(`/api/decisions/${id}`).set(auth(user));
const accept = (id, user) =>
  request(app).patch(`/api/decisions/${id}/status`).set(auth(user)).send({ status: 'accepted' });

describe('creating a decision', () => {
  test('returns 201 with a proposed decision owned by the caller', async () => {
    const res = await create(decisionBody({ status: 'accepted', author: other.id }));

    expect(res.status).toBe(201);
    // status and author sent by the client are ignored
    expect(res.body.data).toMatchObject({ status: 'proposed', author: author.id });
  });

  test.each([
    ['the title is missing', { title: undefined }, 'title'],
    ['the title has 2 characters', { title: 'ab' }, 'title'],
    ['the title has 121 characters', { title: 'a'.repeat(121) }, 'title'],
    ['the context is missing', { context: undefined }, 'context'],
    ['there is only one option', { options: [{ name: 'MongoDB' }] }, 'options'],
    ['an option has no name', { options: [{ name: 'A' }, { pros: [] }] }, 'options[1].name'],
    ['tags is not a list', { tags: 'database' }, 'tags'],
  ])('returns 400 when %s', async (_, overrides, field) => {
    const res = await create(decisionBody(overrides));

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain(field);
    expect(await Decision.countDocuments()).toBe(0);
  });

  test.each([3, 120])('accepts a title of %i characters', async (length) => {
    await create(decisionBody({ title: 'a'.repeat(length) })).expect(201);
  });

  test('returns 401 without a token', async () => {
    await request(app).post('/api/decisions').send(decisionBody()).expect(401);
  });
});

describe('reading a decision', () => {
  test("includes the author's name", async () => {
    const decision = await createDecision(author);

    const res = await getOne(decision._id);

    expect(res.body.data.author.name).toBe('author');
  });

  test.each([
    [400, 'abc'],
    [404, '000000000000000000000000'],
  ])('returns %i for the id %s', async (status, id) => {
    await getOne(id).expect(status);
  });
});

describe('permissions', () => {
  let decision;

  beforeEach(async () => {
    decision = await createDecision(author);
  });

  test("returns 403 when a member deletes someone else's decision", async () => {
    await remove(decision._id, other).expect(403);
    expect(await Decision.countDocuments()).toBe(1);
  });

  test("returns 403 when a member edits someone else's decision", async () => {
    await update(decision._id, other, { title: 'Changed' }).expect(403);
  });

  test.each([
    ['the author', () => author],
    ['an admin', () => admin],
  ])('lets %s edit and delete', async (_, user) => {
    await update(decision._id, user(), { title: 'Changed' }).expect(200);
    await remove(decision._id, user()).expect(200);
    expect(await Decision.countDocuments()).toBe(0);
  });

  test('returns 403 when the author, who is not an admin, accepts', async () => {
    const res = await accept(decision._id, author);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Only an admin can accept a decision');
  });

  test('lets an admin accept', async () => {
    await accept(decision._id, admin).expect(200);
  });
});

describe('a superseded decision', () => {
  let decision;

  beforeEach(async () => {
    decision = await createDecision(author);
    await forceStatus(decision, 'superseded');
  });

  test.each([
    ['title', 'New title'],
    ['context', 'New context'],
    ['options', [{ name: 'A' }, { name: 'B' }]],
    ['decision', 'New decision'],
    ['rationale', 'New rationale'],
  ])('returns 400 when changing its %s', async (field, value) => {
    await update(decision._id, author, { [field]: value }).expect(400);
  });

  test('can still have its tags changed', async () => {
    await update(decision._id, author, { tags: ['old'] }).expect(200);
  });
});

describe('an accepted decision', () => {
  let decision;

  beforeEach(async () => {
    decision = await createDecision(author);
    await forceStatus(decision, 'accepted');
  });

  test.each([
    ['title', 'New title'],
    ['context', 'New context'],
    ['options', [{ name: 'A' }, { name: 'B' }]],
    ['decision', 'New decision'],
    ['rationale', 'New rationale'],
  ])('returns 400 when its author changes its %s', async (field, value) => {
    const res = await update(decision._id, author, { [field]: value });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe(`An accepted decision cannot change: ${field}`);
    expect((await Decision.findById(decision._id))[field]).not.toEqual(value);
  });

  test('returns 400 when an admin changes it too', async () => {
    await update(decision._id, admin, { title: 'New title' }).expect(400);
  });

  test('can still have its tags changed', async () => {
    await update(decision._id, author, { tags: ['reviewed'] }).expect(200);
  });

  test.each([
    ['its author', () => author],
    ['an admin', () => admin],
  ])('returns 409 when %s deletes it', async (_, user) => {
    const res = await remove(decision._id, user());

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('An accepted decision cannot be deleted. Supersede it instead.');
    expect(await Decision.countDocuments()).toBe(1);
  });

  test('can no longer be deleted once superseded without a replacement', async () => {
    await forceStatus(decision, 'superseded');

    await remove(decision._id, author).expect(409);
  });

  test.each(['proposed', 'rejected'])('can still be deleted while %s', async (status) => {
    await forceStatus(decision, status);

    await remove(decision._id, author).expect(200);
  });
});


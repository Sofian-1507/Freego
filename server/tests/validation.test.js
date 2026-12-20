const Decision = require('../src/models/Decision');
const L = require('../src/utils/limits');
const { request, app, createUser, auth, decisionBody } = require('./helpers');

let user;
beforeEach(async () => {
  user = await createUser('asha');
});

const create = (overrides) => request(app).post('/api/decisions').set(auth(user)).send(decisionBody(overrides));
const text = (n) => 'x'.repeat(n);
const opts = (n) => Array.from({ length: n }, (_, i) => ({ name: `Option ${i + 1}` }));

// [field the error is reported for, a body that is one step over the limit, a body exactly at it]
const limits = [
  ['title', { title: text(L.TITLE_MAX + 1) }, { title: text(L.TITLE_MAX) }],
  ['title', { title: 'ab' }, { title: 'abc' }],
  ['context', { context: text(L.CONTEXT_MAX + 1) }, { context: text(L.CONTEXT_MAX) }],
  ['decision', { decision: text(L.DECISION_MAX + 1) }, { decision: text(L.DECISION_MAX) }],
  ['rationale', { rationale: text(L.RATIONALE_MAX + 1) }, { rationale: text(L.RATIONALE_MAX) }],
  ['options', { options: opts(L.OPTIONS_MAX + 1) }, { options: opts(L.OPTIONS_MAX) }],
  ['options', { options: opts(1) }, { options: opts(L.OPTIONS_MIN) }],
  ['options[0].name', { options: [{ name: text(L.OPTION_NAME_MAX + 1) }, { name: 'b' }] }, { options: [{ name: text(L.OPTION_NAME_MAX) }, { name: 'b' }] }],
  ['options[0].pros', { options: [{ name: 'a', pros: Array(L.POINTS_MAX + 1).fill('p') }, { name: 'b' }] }, { options: [{ name: 'a', pros: Array(L.POINTS_MAX).fill('p') }, { name: 'b' }] }],
  ['options[0].cons', { options: [{ name: 'a', cons: Array(L.POINTS_MAX + 1).fill('c') }, { name: 'b' }] }, { options: [{ name: 'a', cons: Array(L.POINTS_MAX).fill('c') }, { name: 'b' }] }],
  ['options[0].pros[0]', { options: [{ name: 'a', pros: [text(L.POINT_MAX + 1)] }, { name: 'b' }] }, { options: [{ name: 'a', pros: [text(L.POINT_MAX)] }, { name: 'b' }] }],
  ['options[0].cons[0]', { options: [{ name: 'a', cons: [text(L.POINT_MAX + 1)] }, { name: 'b' }] }, { options: [{ name: 'a', cons: [text(L.POINT_MAX)] }, { name: 'b' }] }],
  ['tags', { tags: Array.from({ length: L.TAGS_MAX + 1 }, (_, i) => `t${i}`) }, { tags: Array.from({ length: L.TAGS_MAX }, (_, i) => `t${i}`) }],
  ['tags[0]', { tags: [text(L.TAG_MAX + 1)] }, { tags: [text(L.TAG_MAX)] }],
];

describe('decision limits', () => {
  test.each(limits)('%s: one step over the limit is refused with 400', async (field, over) => {
    const res = await create(over);

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain(field);
    expect(await Decision.countDocuments()).toBe(0);
  });

  test.each(limits)('%s: exactly at the limit is accepted', async (_, __, atLimit) => {
    await create(atLimit).expect(201);
  });

  test('the same limits apply when editing', async () => {
    const made = (await create({}).expect(201)).body.data;

    const res = await request(app).put(`/api/decisions/${made._id}`).set(auth(user)).send({ context: text(L.CONTEXT_MAX + 1) });

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain('context');
  });
});

describe('decision types', () => {
  test.each([
    ['title', 123],
    ['title', ['a title']],
    ['context', { $ne: null }],
    ['decision', 5],
    ['rationale', ['x']],
    ['tags', 'not-a-list'],
    ['tags', [5]],
    ['options', 'not-a-list'],
    ['options', [{ name: 5 }, { name: 'b' }]],
    ['options', [{ name: 'a', pros: 'not a list' }, { name: 'b' }]],
    ['options', [{ name: 'a', cons: [1] }, { name: 'b' }]],
  ])('returns 400 when %s is %j', async (field, value) => {
    const res = await create({ [field]: value });

    expect(res.status).toBe(400);
  });

  test('refuses blank text: spaces only are the same as nothing', async () => {
    for (const field of ['title', 'context']) {
      await create({ [field]: '     ' }).expect(400);
    }
    await create({ options: [{ name: '   ' }, { name: 'b' }] }).expect(400);
    await create({ tags: ['  '] }).expect(400);
  });

  test('ignores fields that are not editable instead of saving them', async () => {
    const res = await create({ status: 'accepted', author: 'someone-else', adrNumber: 999, reviewer: 'x' }).expect(201);

    expect(res.body.data.status).toBe('proposed');
    expect(res.body.data.adrNumber).not.toBe(999);
  });
});

describe('list filters', () => {
  test.each([
    ['q', text(101)],
    ['status', 'done'],
    ['sort', 'random'],
    ['page', '0'],
    ['page', '-1'],
    ['page', 'abc'],
    ['limit', '51'],
    ['limit', '0'],
    ['author', 'not-an-id'],
  ])('returns 400 when %s is %p', async (key, value) => {
    const res = await request(app).get('/api/decisions').query({ [key]: value }).set(auth(user));

    expect(res.status).toBe(400);
  });

  test('refuses a filter sent twice instead of treating it as a list', async () => {
    await request(app).get('/api/decisions?status=proposed&status=accepted').set(auth(user)).expect(400);
  });
});

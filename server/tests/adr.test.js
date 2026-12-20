const Decision = require('../src/models/Decision');
const { request, app, createUser, auth, createDecision } = require('./helpers');

describe('ADR numbers', () => {
  test('are 1, 2, 3 in the order decisions are created', async () => {
    const user = await createUser('maya');
    const numbers = [];
    for (let i = 0; i < 3; i++) numbers.push((await createDecision(user)).adrNumber);

    expect(numbers).toEqual([1, 2, 3]);
  });

  test('are never reused after a delete', async () => {
    const user = await createUser('maya');
    await createDecision(user);
    const second = await createDecision(user);
    await request(app).delete(`/api/decisions/${second._id}`).set(auth(user)).expect(200);

    expect((await createDecision(user)).adrNumber).toBe(3);
  });

  test('are different when decisions are created at the same moment', async () => {
    const user = await createUser('maya');
    const created = await Promise.all([1, 2, 3, 4, 5].map(() => createDecision(user)));

    expect(new Set(created.map((d) => d.adrNumber)).size).toBe(5);
  });

  test('cannot be set or changed by the client', async () => {
    const user = await createUser('maya');
    const decision = await createDecision(user, { adrNumber: 99 });
    expect(decision.adrNumber).toBe(1);

    await request(app).put(`/api/decisions/${decision._id}`).set(auth(user)).send({ adrNumber: 50 }).expect(200);
    expect((await Decision.findById(decision._id)).adrNumber).toBe(1);
  });
});

describe('reviewer', () => {
  const setStatus = (admin, decision, status) =>
    request(app).patch(`/api/decisions/${decision._id}/status`).set(auth(admin)).send({ status });
  const detail = async (user, decision) =>
    (await request(app).get(`/api/decisions/${decision._id}`).set(auth(user)).expect(200)).body.data;

  test('is empty for a new decision', async () => {
    const author = await createUser('maya');
    const decision = await detail(author, await createDecision(author));

    expect(decision.reviewer).toBeNull();
    expect(decision.reviewedAt).toBeNull();
  });

  test('is the admin who accepts a decision, with the time', async () => {
    const author = await createUser('maya');
    const admin = await createUser('devon', 'admin');
    const decision = await createDecision(author);
    await setStatus(admin, decision, 'accepted').expect(200);

    const saved = await detail(author, decision);
    expect(saved.reviewer).toEqual({ _id: admin.id, name: 'devon' });
    expect(new Date(saved.reviewedAt).getTime()).toBeGreaterThan(Date.now() - 10000);
  });

  test('is the person who rejects a decision', async () => {
    const author = await createUser('maya');
    const decision = await createDecision(author);
    await setStatus(author, decision, 'rejected').expect(200); // authors may reject their own

    expect((await detail(author, decision)).reviewer.name).toBe('maya');
  });

  test('stays the same when the decision is later superseded', async () => {
    const author = await createUser('maya');
    const admin = await createUser('devon', 'admin');
    const old = await createDecision(author);
    await setStatus(admin, old, 'accepted').expect(200);
    await setStatus(author, old, 'superseded').expect(200);

    expect((await detail(author, old)).reviewer.name).toBe('devon');
  });

  test('is not changed by a refused status change', async () => {
    const author = await createUser('maya');
    const decision = await createDecision(author);
    await setStatus(author, decision, 'accepted').expect(403); // only admins accept

    expect((await detail(author, decision)).reviewer).toBeNull();
  });
});

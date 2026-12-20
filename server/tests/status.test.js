const Decision = require('../src/models/Decision');
const { request, app, createUser, auth, createDecision, forceStatus } = require('./helpers');

const STATUSES = ['proposed', 'accepted', 'rejected', 'superseded'];
const ALLOWED = ['proposed>accepted', 'proposed>rejected', 'accepted>superseded'];

// Every possible [from, to] pair: 4 x 4 = 16
const pairs = STATUSES.flatMap((from) => STATUSES.map((to) => [from, to]));
const allowed = pairs.filter(([from, to]) => ALLOWED.includes(`${from}>${to}`));
const blocked = pairs.filter(([from, to]) => !ALLOWED.includes(`${from}>${to}`));

// An admin does the change, so that permissions don't get in the way
const changeStatus = async (from, to) => {
  const admin = await createUser('admin', 'admin');
  const decision = await createDecision(admin);
  await forceStatus(decision, from);

  const res = await request(app)
    .patch(`/api/decisions/${decision._id}/status`)
    .set(auth(admin))
    .send({ status: to });

  const saved = await Decision.findById(decision._id);
  return { res, savedStatus: saved.status };
};

describe('PATCH /api/decisions/:id/status', () => {
  test.each(allowed)('returns 200 when moving from %s to %s', async (from, to) => {
    const { res, savedStatus } = await changeStatus(from, to);

    expect(res.status).toBe(200);
    expect(savedStatus).toBe(to);
  });

  test.each(blocked)('returns 400 when moving from %s to %s', async (from, to) => {
    const { res, savedStatus } = await changeStatus(from, to);

    expect(res.status).toBe(400);
    expect(res.body.message).toContain(`Cannot change status from ${from} to ${to}`);
    expect(savedStatus).toBe(from); // nothing was changed
  });

  test('returns 400 for a status that does not exist', async () => {
    const { res } = await changeStatus('proposed', 'done');

    expect(res.status).toBe(400);
  });
});

describe('approving your own decision', () => {
  const accept = (decision, user) =>
    request(app).patch(`/api/decisions/${decision._id}/status`).set(auth(user)).send({ status: 'accepted' });

  test('is refused with 403 when another admin exists', async () => {
    const admin = await createUser('admin', 'admin');
    await createUser('second', 'admin');
    const decision = await createDecision(admin);

    const res = await accept(decision, admin);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe('You cannot accept your own decision. Ask another admin.');
    expect((await Decision.findById(decision._id)).status).toBe('proposed');
  });

  test('lets the other admin accept it, and records them as the reviewer', async () => {
    const admin = await createUser('admin', 'admin');
    const second = await createUser('second', 'admin');
    const decision = await createDecision(admin);

    await accept(decision, second).expect(200);

    const saved = await Decision.findById(decision._id);
    expect(saved.status).toBe('accepted');
    expect(String(saved.reviewer)).toBe(second.id);
  });

  test('is allowed for the only admin, or a team could never accept anything', async () => {
    const admin = await createUser('admin', 'admin');
    const decision = await createDecision(admin);

    await accept(decision, admin).expect(200);
  });

  test('does not stop an admin rejecting their own decision', async () => {
    const admin = await createUser('admin', 'admin');
    await createUser('second', 'admin');
    const decision = await createDecision(admin);

    await request(app)
      .patch(`/api/decisions/${decision._id}/status`)
      .set(auth(admin))
      .send({ status: 'rejected' })
      .expect(200);
  });

  test('still gives a member the admin-only message first', async () => {
    const member = await createUser('member');
    await createUser('admin', 'admin');
    const decision = await createDecision(member);

    const res = await accept(decision, member);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Only an admin can accept a decision');
  });
});


const { request, app, createUser, auth, createDecision, forceStatus } = require('./helpers');

let asha;
let ben;
let first;
let second;

beforeEach(async () => {
  asha = await createUser('asha');
  ben = await createUser('ben');
  first = await createDecision(asha, { title: 'First' });
  second = await createDecision(ben, { title: 'Second' });
  await request(app)
    .post(`/api/decisions/${first._id}/relate`)
    .set(auth(asha))
    .send({ otherDecisionId: second._id })
    .expect(200);
});

const unrelate = (user, id, otherId) =>
  request(app).delete(`/api/decisions/${id}/relate/${otherId}`).set(auth(user));
const detail = async (id) =>
  (await request(app).get(`/api/decisions/${id}`).set(auth(asha)).expect(200)).body.data;

describe('DELETE /api/decisions/:id/relate/:otherDecisionId', () => {
  test('removes the link from both decisions', async () => {
    const res = await unrelate(asha, first._id, second._id);

    expect(res.status).toBe(200);
    expect((await detail(first._id)).related).toEqual([]);
    expect((await detail(second._id)).related).toEqual([]);
  });

  test('lets the author of either decision remove it', async () => {
    await unrelate(ben, second._id, first._id).expect(200);
    expect((await detail(first._id)).related).toEqual([]);
  });

  test('returns 403 for a user who wrote neither decision', async () => {
    const other = await createUser('cara');
    await unrelate(other, first._id, second._id).expect(403);
    expect((await detail(first._id)).related).toHaveLength(1);
  });

  test('lets an admin remove it', async () => {
    const admin = await createUser('devon', 'admin');
    await unrelate(admin, first._id, second._id).expect(200);
  });

  test('returns 404 when the decisions are not related', async () => {
    const third = await createDecision(asha, { title: 'Third' });
    const res = await unrelate(asha, first._id, third._id);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('These decisions are not related');
  });

  test('returns 400 for an invalid id', async () => {
    await unrelate(asha, first._id, 'nope').expect(400);
  });

  test('can be linked again afterwards', async () => {
    await unrelate(asha, first._id, second._id).expect(200);
    await request(app)
      .post(`/api/decisions/${first._id}/relate`)
      .set(auth(asha))
      .send({ otherDecisionId: second._id })
      .expect(200);
    expect((await detail(first._id)).related).toHaveLength(1);
  });
});

describe('linked decisions in GET /api/decisions/:id', () => {
  test('come with their title, status and ADR number', async () => {
    await forceStatus(second, 'accepted');
    const { related } = await detail(first._id);

    expect(related).toEqual([
      { _id: second._id, title: 'Second', status: 'accepted', adrNumber: second.adrNumber },
    ]);
  });
});

describe('GET /api/decisions/stats', () => {
  test('counts decisions by status and gives the next ADR number', async () => {
    await forceStatus(second, 'rejected');
    const res = await request(app).get('/api/decisions/stats').set(auth(asha)).expect(200);

    expect(res.body.data).toEqual({
      total: 2,
      byStatus: { proposed: 1, accepted: 0, rejected: 1, superseded: 0 },
      nextAdrNumber: 3,
    });
  });

  test('needs a login', async () => {
    await request(app).get('/api/decisions/stats').expect(401);
  });
});

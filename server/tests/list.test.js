const { request, app, createUser, auth, createDecision, forceStatus } = require('./helpers');

let asha;
let ben;

// Created in this order, so "Cherry" is the newest
beforeEach(async () => {
  asha = await createUser('asha');
  ben = await createUser('ben');
  await createDecision(asha, { title: 'banana', context: 'caching layer', tags: ['redis'] });
  const apple = await createDecision(asha, { title: 'Apple', tags: ['frontend'] });
  await createDecision(ben, { title: 'Cherry', tags: ['frontend'] });
  await forceStatus(apple, 'accepted');
});

const list = (query = {}) => request(app).get('/api/decisions').query(query).set(auth(asha));
const titles = (res) => res.body.data.map((d) => d.title);

describe('search and filters', () => {
  test.each([
    ['a word in the context', () => ({ q: 'caching' }), ['banana']],
    ['a tag, whatever its case', () => ({ tag: 'FrontEnd' }), ['Cherry', 'Apple']],
    ['a status', () => ({ status: 'accepted' }), ['Apple']],
    ['an author', () => ({ author: ben.id }), ['Cherry']],
    ['two filters together', () => ({ tag: 'frontend', author: asha.id }), ['Apple']],
    ['part of a word', () => ({ q: 'cher' }), ['Cherry']],
    ['a word in a tag', () => ({ q: 'redis' }), ['banana']],
    ['the author name', () => ({ q: 'BEN' }), ['Cherry']],
    ['an ADR number with a prefix', () => ({ q: 'ADR-2' }), ['Apple']],
    ['an ADR number with zeros', () => ({ q: '003' }), ['Cherry']],
    ['regular expression characters, as plain text', () => ({ q: 'a.*' }), []],
    ['a word that matches nothing', () => ({ q: 'kubernetes' }), []],
  ])('filters by %s', async (_, query, expected) => {
    const res = await list(query());

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(expected);
    expect(res.body.total).toBe(expected.length);
  });
});

describe('sorting', () => {
  test.each([
    ['newest', ['Cherry', 'Apple', 'banana']],
    ['oldest', ['banana', 'Apple', 'Cherry']],
    ['title', ['Apple', 'banana', 'Cherry']], // capital letters don't sort first
  ])('sorts by %s', async (sort, expected) => {
    expect(titles(await list({ sort }))).toEqual(expected);
  });
});

describe('pagination', () => {
  test('returns page 1 with 10 per page by default', async () => {
    const res = await list();

    expect(res.body).toMatchObject({ success: true, page: 1, limit: 10, total: 3, totalPages: 1 });
  });

  test('returns the requested page and the totals', async () => {
    const res = await list({ limit: 2, page: 2 });

    expect(titles(res)).toEqual(['banana']);
    expect(res.body).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  test('returns an empty list past the last page', async () => {
    const res = await list({ page: 5 });

    expect(res.body.data).toEqual([]);
    expect(res.body.total).toBe(3);
  });

  test('accepts the maximum limit of 50', async () => {
    await list({ limit: 50 }).expect(200);
  });

  test.each([{ limit: 51 }, { limit: 0 }, { page: 0 }, { sort: 'random' }, { status: 'done' }, { q: 'x'.repeat(101) }])(
    'returns 400 for %o',
    async (query) => {
      await list(query).expect(400);
    }
  );
});

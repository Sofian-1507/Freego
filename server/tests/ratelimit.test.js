// Jest gives each test file its own copy of the app, so the counts here start from zero.
// The tests run in order and share those counts.
const { request, app } = require('./helpers');

const signUp = (n = 1) =>
  request(app).post('/api/auth/register').send({ name: 'Asha', email: `asha${n}@example.com`, password: 'secret123' });
const login = (password) =>
  request(app).post('/api/auth/login').send({ email: 'asha1@example.com', password });

beforeAll(() => {
  process.env.AUTH_RATE_LIMIT_MAX = '3'; // the limit for these tests
});

afterAll(() => {
  process.env.AUTH_RATE_LIMIT_MAX = '100000'; // the value the other test files expect
});

describe('rate limits on login and sign-up', () => {
  test('do not count correct logins, so normal use is never blocked', async () => {
    await signUp().expect(201);

    for (let i = 0; i < 6; i++) await login('secret123').expect(200); // twice the limit
  });

  test('block logins with 429 after the limit of wrong passwords', async () => {
    await signUp().expect(201);

    for (let i = 0; i < 3; i++) await login('wrong-password').expect(401);

    // The next one is refused, even with the right password
    const res = await login('secret123');
    expect(res.status).toBe(429);
    expect(res.body).toEqual({
      success: false,
      message: 'Too many failed login attempts. Try again in 15 minutes.',
      errors: [],
    });
    expect(res.headers).toHaveProperty('ratelimit');
  });

  test('block sign-ups with 429 once the limit is reached, whether or not they worked', async () => {
    // Two sign-ups were used by the tests above, so one more is allowed and the next is refused
    await signUp().expect(201);

    const res = await signUp(2);
    expect(res.status).toBe(429);
    expect(res.body.message).toBe('Too many sign-up attempts. Try again in 15 minutes.');
  });
});
